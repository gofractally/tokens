//! Select images from a batch of public wallet rows. No second query for
//! the balance, token, or issuer. Only missing icons need any drawing.
use crate::api::{CoinImage, CoinSource};
use psibase_client_plugin::{Error, Remote, Result};

mod accounts {
    use psio::{JsonText, PsszPack, PsszUnpack, ToPsszSchema};

    #[derive(Debug, Clone, PartialEq, Eq, PsszPack, PsszUnpack, ToPsszSchema, JsonText)]
    pub struct CoinKey {
        pub issuer: String,
        pub name: String,
    }

    psibase_client_plugin::interface! {
        pub trait Api = "accounts" {
            fn coins(tokens: Vec<CoinKey>, size: u32) -> Vec<String>;
        }
    }
}

#[derive(Default)]
struct Plan {
    images: Vec<CoinImage>,
    missing: Vec<accounts::CoinKey>,
    positions: Vec<usize>,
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
            image.icon = token.icon;
        }
        plan.images.push(image);
    }
    Ok(plan)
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
    fn only_unregistered_faces_go_to_accounts() {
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
}
