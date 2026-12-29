//! Fronts use only the visible rows. For the reverse, ask the service for
//! just the rim words and issuer marks in a single prepared query.
use crate::api::{CoinBack, CoinBackSource, CoinImage, CoinSource};
use psibase_client_plugin::{host, Error, Remote, Result};
use std::collections::BTreeMap;

mod accounts {
    use psio::{JsonText, PsszPack, PsszUnpack, ToPsszSchema};

    #[derive(Debug, Clone, PartialEq, Eq, PsszPack, PsszUnpack, ToPsszSchema, JsonText)]
    pub struct CoinKey {
        pub issuer: String,
        pub name: String,
    }

    #[derive(Debug, Clone, PartialEq, Eq, PsszPack, PsszUnpack, ToPsszSchema, JsonText)]
    pub struct Ring {
        pub svg: String,
        pub inside: u32,
    }

    #[derive(Debug, Clone, PartialEq, Eq, PsszPack, PsszUnpack, ToPsszSchema, JsonText)]
    pub struct CoinBack {
        pub issuer: String,
        pub rim: String,
        pub marked: bool,
    }

    psibase_client_plugin::interface! {
        pub trait Api = "accounts" {
            fn backs(tokens: Vec<CoinBack>, size: u32) -> Vec<Ring>;
            fn coins(tokens: Vec<CoinKey>, size: u32) -> Vec<String>;
            fn rings(accounts: Vec<String>, size: u32) -> Vec<Ring>;
        }
    }
}

#[derive(Default)]
struct Plan {
    images: Vec<CoinImage>,
    missing: Vec<accounts::CoinKey>,
    positions: Vec<usize>,
    issuers: BTreeMap<String, Vec<usize>>,
}

fn select(tokens: Vec<CoinSource>) -> Result<Plan> {
    if tokens.len() > 64 {
        return Err(Error::new("Ask for at most 64 token images at once"));
    }
    let mut plan = Plan::default();
    for token in tokens {
        let mut image = CoinImage::default();
        if token.icon.is_empty() {
            plan.positions.push(plan.images.len());
            plan.missing.push(accounts::CoinKey {
                issuer: token.issuer,
                name: token.name,
            });
        } else if token.accepted {
            // Distinct issuers can register the same file. Match by issuer, never by CID.
            plan.issuers
                .entry(token.issuer)
                .or_default()
                .push(plan.images.len());
            image.icon = token.icon;
        }
        plan.images.push(image);
    }
    Ok(plan)
}

fn apply_rings(
    images: &mut [CoinImage],
    issuers: BTreeMap<String, Vec<usize>>,
    rings: Vec<accounts::Ring>,
) {
    if rings.len() != issuers.len() {
        return;
    }
    for (indices, ring) in issuers.into_values().zip(rings) {
        if ring.svg.is_empty() || !(1..=10_000).contains(&ring.inside) {
            continue;
        }
        for index in indices {
            images[index].svg.clone_from(&ring.svg);
            images[index].inside = ring.inside;
        }
    }
}

pub async fn resolve(tokens: Vec<CoinSource>, size: u32) -> Result<Vec<CoinImage>> {
    let mut plan = select(tokens)?;
    if !plan.missing.is_empty() {
        // A temporarily unavailable generator must not hide registered icons.
        if let Ok(faces) = accounts::api::Proxy(Remote::new("accounts"))
            .coins(plan.missing, size)
            .await
        {
            if faces.len() == plan.positions.len() {
                for (index, svg) in plan.positions.into_iter().zip(faces) {
                    plan.images[index].svg = svg;
                }
            }
        }
    }
    if !plan.issuers.is_empty() {
        let issuers = plan.issuers.keys().cloned().collect();
        if let Ok(rings) = accounts::api::Proxy(Remote::new("accounts"))
            .rings(issuers, size)
            .await
        {
            apply_rings(&mut plan.images, plan.issuers, rings);
        }
    }
    Ok(plan.images)
}

/// Positions in the caller's batch, and, separately, the two public keys
/// needed for the display fields. Neither list contains an unaccepted row.
struct BackPlan {
    backs: Vec<CoinBack>,
    tokens: BTreeMap<u32, Vec<usize>>,
    issuers: BTreeMap<u64, Vec<usize>>,
}

impl BackPlan {
    fn new(tokens: &[CoinBackSource]) -> Result<Self> {
        if tokens.len() > 64 {
            return Err(Error::new("Ask for at most 64 token images at once"));
        }
        let mut plan = Self {
            backs: vec![CoinBack::default(); tokens.len()],
            tokens: BTreeMap::new(),
            issuers: BTreeMap::new(),
        };
        for (i, token) in tokens.iter().enumerate() {
            if !token.accepted || token.id == 0 {
                continue;
            }
            let Ok(issuer) = crate::logic::account(&token.issuer) else {
                continue;
            };
            plan.tokens.entry(token.id).or_default().push(i);
            plan.issuers.entry(issuer.value).or_default().push(i);
        }
        Ok(plan)
    }

    /// The service answers in key order. Ignore a short answer rather
    /// than attach one account's mark to the wrong issuer.
    fn populate(&mut self, data: coin_display::Data) {
        if let Some(words) = data.tokens_display.filter(|v| v.len() == self.tokens.len()) {
            for (indices, row) in self.tokens.values().zip(words) {
                let Some(row) = row else { continue };
                if row.rim.len() <= tokens_core::MAX_RIM && tokens_core::one_line(&row.rim) {
                    for &i in indices {
                        self.backs[i].rim.clone_from(&row.rim);
                    }
                }
            }
        }
        if let Some(marks) = data.marks.filter(|v| v.len() == self.issuers.len()) {
            for (indices, mark) in self.issuers.values().zip(marks) {
                let Some(cid) =
                    mark.and_then(|bytes| psibase::files_format::Cid::from_bytes(&bytes))
                else {
                    continue;
                };
                let name = cid.to_string();
                for &i in indices {
                    self.backs[i].mark.clone_from(&name);
                }
            }
        }
    }

    async fn read(&mut self) {
        let query = coin_display::Variables {
            ids: self.tokens.keys().copied().collect(),
            issuers: self.issuers.keys().copied().collect(),
        };
        let Ok(body) = query.request() else { return };
        let Ok(reply) = host::query_as(host::PQL, body).await else {
            return;
        };
        if let Ok(coin_display::Answer::Data {
            data: Some(data), ..
        }) = coin_display::read(&reply)
        {
            self.populate(data);
        }
    }
}

pub async fn backs(tokens: Vec<CoinBackSource>, size: u32) -> Result<Vec<CoinBack>> {
    let mut plan = BackPlan::new(&tokens)?;
    if plan.tokens.is_empty() {
        return Ok(plan.backs);
    }
    // A missing or offline query leaves the local issuer face available.
    plan.read().await;
    let positions: Vec<usize> = plan.tokens.into_values().flatten().collect();
    let requests = positions
        .iter()
        .map(|&i| accounts::CoinBack {
            issuer: tokens[i].issuer.clone(),
            rim: plan.backs[i].rim.clone(),
            marked: !plan.backs[i].mark.is_empty(),
        })
        .collect();
    if let Ok(rings) = accounts::api::Proxy(Remote::new("accounts"))
        .backs(requests, size)
        .await
    {
        if rings.len() == positions.len() {
            for (i, ring) in positions.into_iter().zip(rings) {
                let back = &mut plan.backs[i];
                if ring.inside <= 10_000 && (ring.inside == 0) == back.mark.is_empty() {
                    back.svg = ring.svg;
                    back.inside = ring.inside;
                }
            }
        }
    }
    Ok(plan.backs)
}

/// A prepared query (docs/pql.md), generated by `psio::graphql::codegen`:
///
/// ```graphql
/// query($ids:[TokenId!]!, $issuers:[AccountNumber!]!){ tokensDisplay(ids:$ids){rim} marks(issuers:$issuers) }
/// ```
#[allow(dead_code, clippy::all)]
mod coin_display {
    /// The query: constant for the schema it was prepared against.
    pub const PQL: &[u8] = &[
        112, 1, 0, 2, 6, 0, 0, 0, 22, 48, 1, 0, 0, 131, 3, 0, 23, 32, 1, 131, 1, 0, 0, 0, 1, 0, 0,
        0,
    ];
    /// What the query expects of the fields it uses: a service whose
    /// definitions differ answers `OtherDefinitions`.
    pub const SIGNATURE: u64 = 0x2a3d718efb3264fe;
    /// The text it was prepared from.
    pub const TEXT: &str = "query($ids:[TokenId!]!, $issuers:[AccountNumber!]!){ tokensDisplay(ids:$ids){rim} marks(issuers:$issuers) }";
    /// The unit index and the response key of each field: what the path
    /// of a field error names.
    pub const FIELDS: &[(u32, &str)] = &[(0, "tokensDisplay"), (3, "rim"), (4, "marks")];
    /// How many parameters a request gives values for.
    pub const PARAMETERS: usize = 2;

    /// The variables of one request.
    #[derive(Clone, Debug, PartialEq)]
    pub struct Variables {
        /// `$ids: [TokenId!]!`
        pub ids: ::std::vec::Vec<u32>,
        /// `$issuers: [AccountNumber!]!`
        pub issuers: ::std::vec::Vec<u64>,
    }

    impl Variables {
        /// The values, as the bytes that follow the query in a request.
        pub fn values(&self) -> ::core::result::Result<::std::vec::Vec<u8>, &'static str> {
            #[allow(unused_mut)]
            let mut values = ::psio::graphql::prepared::Values::new(PARAMETERS);
            values.value(&self.ids);
            values.value(&self.issuers);
            values.finish()
        }
        /// The request body: the signature, the query and the values.
        pub fn request(&self) -> ::core::result::Result<::std::vec::Vec<u8>, &'static str> {
            ::core::result::Result::Ok(::psio::graphql::prepared::request(
                SIGNATURE,
                PQL,
                &self.values()?,
            ))
        }
    }

    /// What is selected on `TokenDisplay`.
    #[derive(Clone, Debug, PartialEq, ::psio::PsszPack, ::psio::PsszUnpack)]
    pub struct DataTokensDisplay {
        /// `rim`
        pub rim: ::std::string::String,
    }

    /// What is selected on `Query`.
    #[derive(Clone, Debug, PartialEq, ::psio::PsszPack, ::psio::PsszUnpack)]
    pub struct Data {
        /// `tokensDisplay`
        pub tokens_display:
            ::core::option::Option<::std::vec::Vec<::core::option::Option<DataTokensDisplay>>>,
        /// `marks`
        pub marks: ::core::option::Option<::std::vec::Vec<::core::option::Option<[u8; 36]>>>,
    }

    /// What a service answered.
    pub type Answer = ::psio::graphql::prepared::Answer<Data>;

    /// Reads a service's answer to this query.
    pub fn read(answer: &[u8]) -> ::core::result::Result<Answer, &'static str> {
        ::psio::graphql::prepared::read::<Data>(answer)
    }

    /// Where a field error is, in response keys: `page.edges[2].node`.
    pub fn path(error: &::psio::graphql::FieldError) -> ::std::string::String {
        ::psio::graphql::prepared::path(FIELDS, error)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn row(name: &str, icon: &str, accepted: bool) -> CoinSource {
        CoinSource {
            issuer: "alice".into(),
            name: name.into(),
            icon: icon.into(),
            accepted,
        }
    }

    #[test]
    fn only_unregistered_faces_need_coins() {
        let items = vec![
            row("first", "", true),
            row("psi", "registered", true),
            row("blocked", "private", false),
            row("#4", "", false),
        ];
        let plan = select(items).unwrap();
        assert_eq!(plan.positions, [0, 3]);
        assert_eq!(plan.missing[0].issuer, "alice");
        assert_eq!(plan.missing[0].name, "first");
        assert_eq!(plan.missing[1].name, "#4");
        assert_eq!(plan.images[1].icon, "registered");
        assert_eq!(plan.images[2], CoinImage::default());
        assert!(select(vec![row("psi", "registered", true)])
            .unwrap()
            .missing
            .is_empty());
        assert!(select(vec![row("psi", "", true); 65]).is_err());
    }

    #[test]
    fn rings_follow_accepted_issuers_once_and_keep_the_original_order() {
        let mut bob = row("first", "same", true);
        bob.issuer = "bob".into();
        let mut plan = select(vec![
            bob,
            row("other", "same", true),
            row("blocked", "same", false),
            row("third", "different", true),
            row("generated", "", true),
        ])
        .unwrap();
        assert_eq!(plan.issuers.len(), 2);
        assert_eq!(plan.issuers["alice"], [1, 3]);
        assert_eq!(plan.issuers["bob"], [0]);
        let ring = |name: &str, inside| accounts::Ring {
            svg: name.into(),
            inside,
        };
        // An incomplete answer must never assign the wrong issuer or lose a CID.
        let before = plan.images.clone();
        apply_rings(
            &mut plan.images,
            plan.issuers.clone(),
            vec![ring("alice", 7250)],
        );
        assert_eq!(plan.images, before);
        apply_rings(
            &mut plan.images,
            plan.issuers,
            vec![ring("alice", 7250), ring("bob", 8100)],
        );
        assert_eq!(plan.images[0].svg, "bob");
        assert_eq!(plan.images[0].inside, 8100);
        assert_eq!(plan.images[1].svg, "alice");
        assert_eq!(plan.images[3].svg, "alice");
        assert_eq!(plan.images[3].inside, 7250);
        assert_eq!(plan.images[3].icon, "different");
        assert_eq!(plan.images[2], CoinImage::default());
        assert_eq!(plan.images[4], CoinImage::default());
        assert!(select(vec![row("blocked", "file", false)])
            .unwrap()
            .issuers
            .is_empty());
    }
    #[test]
    fn reverse_reads_public_fields_once_for_accepted_rows_only() {
        let row = |issuer: &str, id, accepted| CoinBackSource {
            id,
            issuer: issuer.into(),
            accepted,
        };
        let a = row("alice", 3, true);
        let hidden = row("carol", 2, false);
        let mut plan =
            BackPlan::new(&[a.clone(), hidden.clone(), row("alice", 1, true), a.clone()]).unwrap();
        assert_eq!(plan.tokens.keys().copied().collect::<Vec<_>>(), [1, 3]);
        assert_eq!(plan.issuers.len(), 1);
        assert!(BackPlan::new(&[hidden]).unwrap().tokens.is_empty());
        assert!(BackPlan::new(&vec![a; 65]).is_err());
        let cid = psibase::package_handle(b"issuer mark");
        let data = coin_display::Data {
            tokens_display: Some(vec![
                None,
                Some(coin_display::DataTokensDisplay { rim: "2032".into() }),
            ]),
            marks: Some(vec![Some(cid.to_bytes())]),
        };
        let packed = psio::to_pssz(&data);
        let mut body = vec![0];
        body.extend((packed.len() as u32).to_le_bytes());
        body.extend(packed);
        if let coin_display::Answer::Data {
            data: Some(decoded),
            ..
        } = coin_display::read(&body).unwrap()
        {
            plan.populate(decoded);
        } else {
            panic!("missing reverse data")
        }
        assert_eq!(plan.backs[0].rim, "2032");
        assert_eq!(plan.backs[2].rim, "");
        assert_eq!(plan.backs[0].mark, cid.to_string());
        assert_eq!(plan.backs[0].mark, plan.backs[2].mark);
        assert_eq!(plan.backs[0], plan.backs[3]);
        assert_eq!(plan.backs[1], CoinBack::default());
    }

    #[test]
    fn invalid_display_data_does_not_override_the_generated_issuer_face() {
        let token = CoinBackSource {
            id: 1,
            issuer: "alice".into(),
            accepted: true,
        };
        let mut plan = BackPlan::new(&[token]).unwrap();
        let words = |rim: &str| Some(coin_display::DataTokensDisplay { rim: rim.into() });
        plan.populate(coin_display::Data {
            tokens_display: Some(vec![words("line\nfeed")]),
            marks: Some(vec![Some([0; 36])]),
        });
        assert_eq!(plan.backs, [CoinBack::default()]);
        plan.populate(coin_display::Data {
            tokens_display: Some(vec![words("words"), None]),
            marks: Some(vec![
                None,
                Some(psibase::package_handle(b"other").to_bytes()),
            ]),
        });
        assert_eq!(plan.backs, [CoinBack::default()]);
    }
}
