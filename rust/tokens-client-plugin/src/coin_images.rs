//! Select images from a batch of public wallet rows. No second query for
//! the balance, token, or issuer. Only issuer names are needed to draw rings.
use crate::api::{CoinImage, CoinSource};
use psibase_client_plugin::{Error, Remote, Result};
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

    psibase_client_plugin::interface! {
        pub trait Api = "accounts" {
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
}
