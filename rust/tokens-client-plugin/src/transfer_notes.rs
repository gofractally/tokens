//! Personal annotations belong to the user, never to a transfer action.
//! Supervisor syncs these independent PSSZ rows over the user's device link.
//! Vault binds each note to this chain, account, wallet and transfer.
use super::*;
use psibase_client_plugin::table;

#[derive(Clone, psio::PsszPack, psio::PsszUnpack, psio::PsszView, psio::ToPsszSchema)]
pub struct Note {
    owner: u64,
    token: u32,
    seq: u64,
    sealed: Vec<u8>,
}

table!(Note as "shared/v1/TransferNotes", persistent, (u64,u32,u64), |r| (r.owner,r.token,r.seq));

fn scope(token: u32, seq: u64) -> Result<((u64, u32, u64), String)> {
    own_view_only()?;
    let owner = signed_in()?.value;
    if token == 0 || seq == 0 {
        return Err(Error::new("Choose a transfer to annotate."));
    }
    Ok(((owner, token, seq), format!("transfer-note.{token}.{seq}")))
}

fn check(text: &str) -> Result<()> {
    if text.len() > 1024 || text.contains('\0') {
        return Err(Error::new("Use a note of at most 1024 bytes."));
    }
    Ok(())
}

pub async fn read(token: u32, seq: u64) -> Result<String> {
    let (key, label) = scope(token, seq)?;
    let Some(row) = Table::<Note>::new().get(&key).await? else {
        return Ok(String::new());
    };
    if (row.owner, row.token, row.seq) != key || row.sealed.is_empty() || row.sealed.len() > 2304 {
        return Err(Error::new("Cannot read this transfer note."));
    }
    let raw = host::app_open(&label, row.sealed).await?;
    let note = String::from_utf8(raw).map_err(|_| Error::new("Invalid transfer note."))?;
    check(&note)?;
    if signed_in()?.value != key.0 {
        return Err(Error::new("Account changed."));
    }
    Ok(note)
}

pub async fn save(token: u32, seq: u64, text: String) -> Result<bool> {
    let (key, label) = scope(token, seq)?;
    check(&text)?;
    let notes = Table::<Note>::new();
    if text.trim().is_empty() {
        notes.erase(&key).await?;
    } else {
        let sealed = host::app_seal(&label, text.into_bytes()).await?;
        if sealed.is_empty() || sealed.len() > 2304 || signed_in()?.value != key.0 {
            return Err(Error::new("Could not save this transfer note."));
        }
        notes
            .put(&Note {
                owner: key.0,
                token,
                seq,
                sealed,
            })
            .await?;
    }
    Ok(true)
}
