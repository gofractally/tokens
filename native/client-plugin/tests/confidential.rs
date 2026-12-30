#![cfg(feature = "confidential")]

mod live_host;

use live_host::*;
use psibase_client_plugin::{
    envelope::OK,
    host::{self, api::args},
    stamp::{Stamp, Stamped},
};
use tokens_core::events::Event;
use tokens_ct_ledger::{Balance, Snapshot};

fn respond(snapshot: Snapshot, height: u32) {
    let asked = take("read_at");
    assert_eq!(asked.len(), 1);
    let read = psio::from_pssz::<args::read_at>(&asked[0].body).unwrap();
    assert_eq!(read.request.content_type, host::PQL);
    assert_eq!(read.at_least, height);
    let data = psio::to_pssz(&(Some(psio::to_pssz(&snapshot)),));
    let mut body = vec![0];
    body.extend_from_slice(&(data.len() as u32).to_le_bytes());
    body.extend_from_slice(&data);
    body.extend_from_slice(&psio::to_pssz(&Vec::<psio::graphql::FieldError>::new()));
    let response = Stamped {
        block: Some(Stamp {
            number: height,
            id: String::new(),
        }),
        body,
    };
    reply(asked[0].request, OK, psio::to_pssz(&response));
}

fn changed(who: &str) -> Event {
    Event::PrivateChanged {
        token: 1,
        from: account(who),
        to: account("bob"),
    }
}

#[test]
fn a_private_watch_follows_relevant_events_until_hidden() {
    host_stamps();
    let subscription = start();
    answer(subscription, 40);
    assert!(take("read_at").is_empty());
    let query = Prepared::new(include_str!("../../ui/src/queries/confidential.graphql"));
    let page = open(7, query.request(r#"{"token":1}"#));
    respond(Snapshot::default(), 40);
    let first = query.read(&item(page).answer);
    assert_eq!(first["data"]["confidential"]["enabled"], false, "{first}");
    block(subscription, 41, vec![changed("carol")]);
    assert!(take("read_at").is_empty());
    block(subscription, 42, vec![changed("alice")]);
    let mut row = Balance::register(account("alice"), 1, vec![2; 33]).unwrap();
    row.vault = vec![7; 61];
    respond(
        Snapshot {
            balance: Some(row),
            ..Snapshot::default()
        },
        42,
    );
    let unlock = take("sealed_run_shared");
    assert_eq!(unlock.len(), 1);
    let call = psio::from_pssz::<args::sealed_run_shared>(&unlock[0].body).unwrap();
    assert_eq!(call.package, "tokens");
    assert_eq!(call.hash, call.module);
    assert_eq!(call.hash.len(), 64);
    assert_eq!(call.method, "read");
    assert_eq!(call.records, vec![vec![7u8; 61]]);
    let answer = host::SealedAnswer {
        declined: 0,
        result: psio::to_pssz(&(0u64, Vec::<(u64, u64)>::new())),
        sealed: vec![],
    };
    reply(unlock[0].request, OK, psio::to_pssz(&answer));
    let updated = query.read(&item(page).answer);
    assert_eq!(
        updated["data"]["confidential"]["enabled"], true,
        "{updated}"
    );
    assert_eq!(updated["data"]["confidential"]["amount"], "0.0000");
    withdraw(page);
    block(subscription, 43, vec![changed("alice")]);
    assert!(take("read_at").is_empty());
    assert!(take("sealed_run_shared").is_empty());
}

#[test]
fn balances_of_another_account_are_not_opened() {
    host_stamps();
    let subscription = start();
    answer(subscription, 40);
    let query = Prepared::new(include_str!("../../ui/src/queries/confidential.graphql"));
    let page = open(7, query.request(r#"{"token":1}"#));
    respond(
        Snapshot {
            balance: Some(Balance::register(account("bob"), 1, vec![2; 33]).unwrap()),
            ..Snapshot::default()
        },
        40,
    );
    let said = query.read(&item(page).answer);
    assert!(said["data"]["confidential"].is_null(), "{said}");
    assert!(said["errors"].is_array(), "{said}");
    assert!(take("sealed_run_shared").is_empty());
    assert!(take("app_decap").is_empty());
}

#[test]
fn pending_amounts_require_fresh_vault_access_and_an_exact_envelope() {
    host_stamps();
    let subscription = start();
    answer(subscription, 40);
    let query = Prepared::new(include_str!("../../ui/src/queries/confidential.graphql"));
    let mut row = Balance::register(account("alice"), 1, vec![2; 33]).unwrap();
    row.vault = vec![7; 61];
    let mut payment = tokens_ct_ledger::Payment {
        id: 92,
        token: 1,
        trustee: account("bob"),
        beneficiary: account("alice"),
        receiver_note: vec![4; 80],
        ..Default::default()
    };
    // The fourth check simulates a failed marker verification. The fifth
    // must start over even though the same payment is still pending.
    for (i, cached) in [false, true, false, false, false].into_iter().enumerate() {
        if i == 2 {
            payment.receiver_note[0] += 1;
        }
        let page = open(7 + i as u64, query.request(r#"{"token":1}"#));
        respond(
            Snapshot {
                balance: Some(row.clone()),
                incoming: vec![payment.clone()],
                ..Default::default()
            },
            40,
        );
        let seal = i == 0 || i == 4;
        let check = take(if seal { "app_seal" } else { "app_open" });
        assert_eq!(check.len(), 1);
        let value = if seal {
            b"opaque".to_vec()
        } else if i == 3 {
            vec![]
        } else {
            b"tokens".to_vec()
        };
        reply(check[0].request, OK, psio::to_pssz(&value));
        let reads = take("sealed_run_shared");
        assert_eq!(reads.len(), 1);
        let call = psio::from_pssz::<args::sealed_run_shared>(&reads[0].body).unwrap();
        let request = psio::from_pssz::<tokens_ct_wire::Request>(&call.args).unwrap();
        assert_eq!(request.snapshot.incoming.is_empty(), cached);
        let notes = if cached {
            vec![]
        } else {
            vec![(92u64, 17500u64)]
        };
        let response = host::SealedAnswer {
            declined: 0,
            result: psio::to_pssz(&(0u64, notes)),
            sealed: vec![],
        };
        reply(reads[0].request, OK, psio::to_pssz(&response));
        let result = query.read(&item(page).answer);
        assert_eq!(
            result["data"]["confidential"]["incoming"][0]["amount"], "1.7500",
            "{result}"
        );
        withdraw(page);
    }
}
