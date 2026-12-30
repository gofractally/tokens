use crate::state;
use psibase::{services::tokens::TokenId, AccountNumber};
use psibase_client_plugin::{host, Error, Result};
use tokens_ct_ledger::{Snapshot, ACCEPT, CANCEL, PAGE, RECLAIM};

psio_pql_macros::pql_query! {
    mod funds,
    schema = "../r-tokens/confidential-schema.bin",
    scalars(AccountNumber = psibase::AccountNumber, TokenId = psibase::services::tokens::TokenId),
    query = "query($user: AccountNumber!, $token: TokenId!) {
        confidential(user: $user, token: $token)
    }",
}

psio_pql_macros::pql_query! {
    mod receive,
    schema = "../r-tokens/confidential-schema.bin",
    scalars(AccountNumber = psibase::AccountNumber, TokenId = psibase::services::tokens::TokenId),
    query = "query($owner: AccountNumber!, $token: TokenId!) {
        confidentialKey(owner: $owner, token: $token)
    }",
}

fn invalid() -> Error {
    Error::new("Could not read the confidential token record.")
}

async fn read(request: Vec<u8>) -> Result<Vec<u8>> {
    let query = host::Query::pql(request);
    let floor = state::read_floor();
    if floor == 0 {
        return host::proxy().query(query).await;
    }
    let response = host::proxy().read_at(query, floor).await?;
    if response
        .block
        .is_some_and(|at| at.number != 0 && at.number < floor)
    {
        return Err(Error::new("The node is behind the wallet. Try again."));
    }
    Ok(response.body)
}

pub async fn snapshot(user: AccountNumber, token: u32) -> Result<Snapshot> {
    let query = funds::Variables {
        user,
        token: TokenId(token),
    };
    let answer = read(query.request().map_err(|_| invalid())?).await?;
    let bytes = match funds::read(&answer).map_err(|_| invalid())? {
        funds::Answer::Data {
            data: Some(funds::Data {
                confidential: Some(bytes),
            }),
            errors,
        } if errors.is_empty() => bytes,
        _ => return Err(invalid()),
    };
    let snapshot: Snapshot = psio::from_pssz(&bytes).map_err(|_| invalid())?;
    if snapshot
        .balance
        .as_ref()
        .is_some_and(|b| b.owner != user.value || b.token != token)
    {
        return Err(invalid());
    }
    for (queue, how) in [
        (&snapshot.incoming, ACCEPT),
        (&snapshot.outgoing, CANCEL),
        (&snapshot.returns, RECLAIM),
    ] {
        if queue.len() > PAGE
            || queue
                .iter()
                .any(|p| p.token != token || !p.can_settle(user.value, how))
        {
            return Err(invalid());
        }
    }
    Ok(snapshot)
}

pub async fn key(owner: AccountNumber, token: u32) -> Result<Vec<u8>> {
    let query = receive::Variables {
        owner,
        token: TokenId(token),
    };
    let answer = read(query.request().map_err(|_| invalid())?).await?;
    match receive::read(&answer).map_err(|_| invalid())? {
        receive::Answer::Data {
            data: Some(data),
            errors,
        } if errors.is_empty() => Ok(data.confidential_key),
        _ => Err(invalid()),
    }
}

psio_pql_macros::pql_query! {
    mod history,
    schema = "../r-tokens/confidential-schema.bin",
    scalars(AccountNumber = psibase::AccountNumber, TokenId = psibase::services::tokens::TokenId, Seq = psibase::services::tokens::Seq),
    query = "query($user: AccountNumber!, $token: TokenId, $before: Seq, $first: Int) {
        confidentialHistory(user: $user, token: $token, before: $before, first: $first)
    }",
}

psio_pql_macros::pql_query! {
    mod message,
    schema = "../r-tokens/confidential-schema.bin",
    scalars(AccountNumber = psibase::AccountNumber, TokenId = psibase::services::tokens::TokenId, Seq = psibase::services::tokens::Seq),
    query = "query($user: AccountNumber!, $token: TokenId!, $from: AccountNumber!, $tag: Seq!) {
        transferMemo(user: $user, token: $token, from: $from, tag: $tag)
    }",
}

pub async fn past(
    user: AccountNumber,
    token: u32,
    before: u64,
    first: u32,
) -> Result<tokens_ct_ledger::HistoryPage> {
    let args = history::Variables {
        user,
        token: (token != 0).then_some(TokenId(token)),
        before: (before != 0).then_some(psibase::services::tokens::Seq(before)),
        first: Some(first as i32),
    };
    let raw = read(args.request().map_err(|_| invalid())?).await?;
    let bytes = match history::read(&raw).map_err(|_| invalid())? {
        history::Answer::Data {
            data:
                Some(history::Data {
                    confidential_history: Some(bytes),
                }),
            errors,
        } if errors.is_empty() => bytes,
        _ => return Err(invalid()),
    };
    let page: tokens_ct_ledger::HistoryPage = psio::from_pssz(&bytes).map_err(|_| invalid())?;
    if page.rows.len() > first as usize
        || page.rows.len() > PAGE
        || (page.rows.is_empty() && page.more)
        || page.rows.windows(2).any(|w| w[0].seq <= w[1].seq)
        || page.rows.iter().any(|entry| {
            let p = &entry.payment;
            (p.trustee != user.value && p.beneficiary != user.value)
                || (token != 0 && token != p.token)
                || entry.seq == 0
                || (before != 0 && entry.seq >= before)
                || p.beneficiary == p.trustee
                || p.returned
                || entry.timestamp != (entry.seq >> 32) as u32
        })
    {
        return Err(invalid());
    }
    Ok(page)
}

pub async fn memo(
    user: AccountNumber,
    token: u32,
    from: AccountNumber,
    tag: u64,
) -> Result<Vec<u8>> {
    let args = message::Variables {
        user,
        token: TokenId(token),
        from,
        tag: psibase::services::tokens::Seq(tag),
    };
    let raw = read(args.request().map_err(|_| invalid())?).await?;
    match message::read(&raw).map_err(|_| invalid())? {
        message::Answer::Data {
            data: Some(message::Data {
                transfer_memo: Some(bytes),
            }),
            errors,
        } if errors.is_empty() && bytes.len() <= tokens_ct_ledger::MAX_SEALED_MEMO => Ok(bytes),
        _ => Err(invalid()),
    }
}
