//! Merge by the chain-wide transfer sequence. Neither plaintext amounts nor
//! decrypted memos are written to the wallet's persistent tables.
use super::*;
use tokens_ct_ledger::{
    HistoryEntry, HistoryPage, ACCEPT, CANCEL, DECLINED, PAGE, PENDING, RECLAIM,
};

type Row = psibase_client_plugin::Edge<api::Activity>;

fn classify(row: &mut api::Activity, who: u64) {
    let ledger = tokens_ct_service::SERVICE.to_string();
    let staging = tokens_ct_ledger::STAGING;
    let mine = |name: &str| logic::account_value(name).ok() == Some(who);
    if row.to_holder == ledger && row.to_kind == staging && mine(&row.to_owner) {
        if row.from_holder == ledger && row.from_owner == ledger {
            row.kind = "private-internal".into();
        } else if mine(&row.from_holder) && mine(&row.from_owner) && row.from_kind == 0 {
            row.kind = "private-deposit".into();
        }
    } else if row.from_holder == ledger && row.from_kind == staging && mine(&row.from_owner) {
        if row.to_holder == ledger && row.to_owner == ledger {
            row.kind = "private-internal".into();
        } else if mine(&row.to_holder) && mine(&row.to_owner) && row.to_kind == 0 {
            row.kind = "private-withdrawal".into();
        }
    }
}

fn activity(entry: &HistoryEntry, user: u64, info: &api::TokenInfo) -> Result<Row> {
    let p = &entry.payment;
    let from = logic::account_name(p.trustee);
    let to = logic::account_name(p.beneficiary);
    let kind = match entry.status {
        PENDING => "private-pending",
        ACCEPT => "private-accepted",
        DECLINED => "private-declined",
        CANCEL => "private-canceled",
        RECLAIM => "private-reclaimed",
        _ => return Err(Error::new("Unrecognized confidential payment status.")),
    };
    let effect = if p.trustee == user && matches!(entry.status, PENDING | DECLINED | ACCEPT) {
        "outgoing"
    } else if p.beneficiary == user && entry.status == ACCEPT {
        "incoming"
    } else {
        "neither"
    };
    Ok(Row {
        cursor: entry.seq.to_string(),
        node: api::Activity {
            token_id: p.token,
            token: info.label.clone(),
            kind: kind.into(),
            from_holder: from.clone(),
            from_owner: from.clone(),
            to_holder: to.clone(),
            to_owner: to,
            effect: effect.into(),
            memo: if entry.sealed_memo.is_empty() {
                entry.public_memo.clone()
            } else {
                memos::HIDDEN.into()
            },
            time: psibase::TimePointSec32::from_ticks(entry.timestamp).to_string(),
            waiting_tag: p.id,
            by: from,
            seq: entry.seq,
            ..Default::default()
        },
    })
}

// Both sources have an exclusive "before" cursor. If a source has another
// page, never advance beyond its last scanned sequence, even when the public
// history omitted non-transfer events from the visible rows.
fn merge(
    mut page: Connection<api::Activity>,
    private: Vec<Row>,
    more: bool,
    first: usize,
) -> Connection<api::Activity> {
    let mut floor = if page.page_info.has_next_page {
        page.page_info.end_cursor.parse::<u64>().unwrap_or_default()
    } else {
        0
    };
    if more {
        floor = floor.max(private.last().map(|e| e.node.seq).unwrap_or_default());
    }
    page.edges.extend(private);
    page.edges.retain(|e| e.node.seq >= floor);
    page.edges
        .sort_unstable_by_key(|e| std::cmp::Reverse(e.node.seq));
    if page.edges.len() > first {
        page.edges.truncate(first);
        floor = page.edges.last().map(|e| e.node.seq).unwrap_or_default();
    }
    page.page_info.has_next_page = floor != 0;
    page.page_info.start_cursor = page
        .edges
        .first()
        .map(|e| e.cursor.clone())
        .unwrap_or_default();
    page.page_info.end_cursor = if floor != 0 {
        floor.to_string()
    } else {
        page.edges
            .last()
            .map(|e| e.cursor.clone())
            .unwrap_or_default()
    };
    page
}

pub(super) async fn combine(
    user: AccountNumber,
    token: u32,
    before: u64,
    first: u32,
    reveal: bool,
    mut public: Connection<api::Activity>,
) -> Result<Connection<api::Activity>> {
    let HistoryPage { rows, more } =
        ct_query::past(user, token, before, first.min(PAGE as u32)).await?;
    let tokens = tokens_of(rows.iter().map(|r| r.payment.token)).await?;
    let mut entries = Vec::with_capacity(rows.len());
    for entry in &rows {
        let info = tokens
            .get(&entry.payment.token)
            .ok_or_else(|| Error::new("Unknown token in payment history."))?;
        entries.push(activity(entry, user.value, info)?);
    }
    for edge in &mut public.edges {
        classify(&mut edge.node, user.value);
    }
    let mut page = merge(public, entries, more, first as usize);
    let mut by_token = BTreeMap::<u32, Vec<(usize, &HistoryEntry)>>::new();
    let mut boxes = Vec::new();
    for (index, edge) in page.edges.iter_mut().enumerate() {
        let row = &mut edge.node;
        if let Some(e) = rows.iter().find(|e| e.seq == row.seq) {
            if !reveal {
                continue;
            }
            let p = &e.payment;
            by_token.entry(p.token).or_default().push((index, e));
            if !e.sealed_memo.is_empty() {
                row.memo = memos::UNAVAILABLE.into();
                boxes.push(memos::ToOpen {
                    index: index * 2,
                    token: p.token,
                    own: user.value == p.trustee,
                    context: memos::context(p.token, p.trustee, p.beneficiary, &p.point),
                    sealed: e.sealed_memo.clone(),
                });
            }
            continue;
        }
        // A waiting public transfer also carries the original memo on its settlement.
        for sent in [false, true] {
            let field = if sent {
                &mut row.sent_memo
            } else {
                &mut row.memo
            };
            let Some(tag) = memos::reference(field) else {
                continue;
            };
            *field = if reveal {
                memos::UNAVAILABLE
            } else {
                memos::HIDDEN
            }
            .into();
            if !reveal {
                continue;
            }
            let (from, to) =
                if matches!(row.kind.as_str(), "private-deposit" | "private-withdrawal") {
                    (user.value, user.value)
                } else if sent {
                    (
                        logic::account_value(&row.from_holder)?,
                        logic::account_value(&row.from_owner)?,
                    )
                } else {
                    (
                        logic::account_value(&row.from_owner)?,
                        logic::account_value(&row.to_owner)?,
                    )
                };
            if from != user.value && to != user.value {
                continue;
            }
            let Ok(sealed) =
                ct_query::memo(user, row.token_id, AccountNumber::new(from), tag).await
            else {
                continue;
            };
            boxes.push(memos::ToOpen {
                index: index * 2 + usize::from(sent),
                token: row.token_id,
                own: from == user.value,
                context: memos::context(row.token_id, from, to, &tag.to_le_bytes()),
                sealed,
            });
        }
    }
    if by_token.is_empty() && boxes.is_empty() {
        memos::unchanged(user)?;
        return Ok(page);
    }
    let mut details = private_details::Details::acquire(user).await?;
    for (token, mut group) in by_token {
        let format = |n| tokens_core::decimal::format(n, tokens[&token].precision);
        group.retain(|(index, e)| {
            if let Some(units) = details.amount(&e.payment) {
                page.edges[*index].node.amount = format(units);
                false
            } else {
                true
            }
        });
        if group.is_empty() {
            continue;
        }
        let Ok(values) =
            confidential::historical(user, token, group.iter().map(|(_, e)| &e.payment)).await
        else {
            continue;
        };
        for (index, e) in group {
            if let Some(units) = values.get(&e.payment.id) {
                details.remember(&e.payment, *units);
                page.edges[index].node.amount = format(*units);
            }
        }
    }
    for (key, value) in details.messages(boxes).await {
        let row = &mut page.edges[key / 2].node;
        if key % 2 == 0 {
            row.memo = value
        } else {
            row.sent_memo = value
        }
    }
    memos::unchanged(user)?;
    Ok(page)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn rows(seqs: &[u64]) -> Vec<Row> {
        seqs.iter()
            .map(|&seq| Row {
                cursor: seq.to_string(),
                node: api::Activity {
                    seq,
                    ..Default::default()
                },
            })
            .collect()
    }
    #[test]
    fn pagination_stops_at_the_first_unscanned_record() {
        let mut public = Connection::default();
        public.edges = rows(&[101, 79, 75]);
        public.page_info.has_next_page = true;
        public.page_info.end_cursor = "70".into();
        let merged = merge(public, rows(&[100, 94, 80]), true, 5);
        assert_eq!(
            merged.edges.iter().map(|e| e.node.seq).collect::<Vec<_>>(),
            vec![101, 100, 94, 80]
        );
        assert_eq!(merged.page_info.end_cursor, "80");
        let mut public = Connection::default();
        public.edges = rows(&[79, 75]);
        let merged = merge(public, rows(&[77]), false, 2);
        assert_eq!(merged.page_info.end_cursor, "77");
        assert!(merged.page_info.has_next_page);
    }
}
