//! Test the real public and private services together in psitest. The
//! encrypted bytes are opaque to the ledger. The two-wallet integration
//! test separately exercises their authentication and recovery.
#![cfg(target_family = "wasm")]
use crate::staging;
use ::tokens::Wrapper as Ledger;
use commitment_proof::{blind, commit, explicit, sub_blinds, ZERO};
use psibase::{
    services::{
        token_types::Precision,
        tokens::{self, Address, Terms, TokenSettings, TransferFlags},
    },
    *,
};
use tokens_ct_ledger::{
    Balance, Debit, HistoryPage, TransferMemo, ACCEPT, CANCEL, DECLINED, PENDING, RECLAIM,
};

psio_pql_macros::pql_query! {
    mod funds,
    schema = "../../query-service/confidential-schema.bin",
    scalars(AccountNumber = psibase::AccountNumber, TokenId = psibase::services::tokens::TokenId),
    query = "query($user: AccountNumber!, $token: TokenId!) {
        confidential(user: $user, token: $token)
    }",
}

psio_pql_macros::pql_query! {
    mod receive,
    schema = "../../query-service/confidential-schema.bin",
    scalars(AccountNumber = psibase::AccountNumber, TokenId = psibase::services::tokens::TokenId),
    query = "query($owner: AccountNumber!, $token: TokenId!) {
        confidentialKey(owner: $owner, token: $token)
    }",
}

psio_pql_macros::pql_query! {
    mod history,
    schema = "../../query-service/confidential-schema.bin",
    scalars(AccountNumber = psibase::AccountNumber, TokenId = psibase::services::tokens::TokenId, Seq = psibase::services::tokens::Seq),
    query = "query($user: AccountNumber!, $token: TokenId, $before: Seq, $first: Int) {
        confidentialHistory(user: $user, token: $token, before: $before, first: $first)
    }",
}

psio_pql_macros::pql_query! {
    mod memo,
    schema = "../../query-service/confidential-schema.bin",
    scalars(AccountNumber = psibase::AccountNumber, TokenId = psibase::services::tokens::TokenId, Seq = psibase::services::tokens::Seq),
    query = "query($user: AccountNumber!, $token: TokenId!, $from: AccountNumber!, $tag: Seq!) {
        transferMemo(user: $user, token: $token, from: $from, tag: $tag)
    }",
}

fn history_page(
    chain: &Chain,
    session: AccountNumber,
    user: AccountNumber,
    token: Option<u32>,
    before: Option<u64>,
    first: i32,
) -> Option<HistoryPage> {
    let request = history::Variables {
        user,
        token: token.map(tokens::TokenId),
        before: before.map(tokens::Seq),
        first: Some(first),
    }
    .request()
    .unwrap();
    match history::read(&query(chain, session, request)).unwrap() {
        history::Answer::Data {
            data: Some(data),
            errors,
        } if errors.is_empty() => Some(psio::from_pssz(&data.confidential_history?).unwrap()),
        _ => None,
    }
}

fn query_memo(
    chain: &Chain,
    session: AccountNumber,
    user: AccountNumber,
    token: u32,
    from: AccountNumber,
    tag: u64,
) -> Option<Vec<u8>> {
    let request = memo::Variables {
        user,
        from,
        token: tokens::TokenId(token),
        tag: tokens::Seq(tag),
    }
    .request()
    .unwrap();
    match memo::read(&query(chain, session, request)).unwrap() {
        memo::Answer::Data {
            data: Some(data),
            errors,
        } if errors.is_empty() => data.transfer_memo,
        _ => None,
    }
}

fn query(chain: &Chain, session: AccountNumber, request: Vec<u8>) -> Vec<u8> {
    let login = chain.login(session, tokens::SERVICE).unwrap();
    let response = chain
        .post_auth(
            tokens::SERVICE,
            "/pql",
            HttpBody {
                contentType: "application/octet-stream".into(),
                body: request.into(),
            },
            &login,
        )
        .unwrap();
    assert_eq!(
        response.status,
        200,
        "{}",
        String::from_utf8_lossy(&response.body)
    );
    response.body.to_vec()
}

fn receive_key(chain: &Chain, session: AccountNumber, owner: AccountNumber, token: u32) -> Vec<u8> {
    let request = receive::Variables {
        owner,
        token: tokens::TokenId(token),
    }
    .request()
    .unwrap();
    match receive::read(&query(chain, session, request)).unwrap() {
        receive::Answer::Data {
            data: Some(data),
            errors,
        } if errors.is_empty() => data.confidential_key,
        _ => panic!("missing receive key response"),
    }
}

fn picture(
    chain: &Chain,
    session: AccountNumber,
    user: AccountNumber,
    token: u32,
) -> Option<tokens_ct_ledger::Snapshot> {
    let request = funds::Variables {
        user,
        token: tokens::TokenId(token),
    }
    .request()
    .unwrap();
    match funds::read(&query(chain, session, request)).unwrap() {
        funds::Answer::Data {
            data: Some(funds::Data {
                confidential: Some(bytes),
            }),
            errors,
        } if errors.is_empty() => Some(psio::from_pssz(&bytes).unwrap()),
        _ => None,
    }
}

fn post(
    chain: &Chain,
    actions: Vec<Action>,
    evidence: Option<(commitment_proof::Claim, Vec<u8>)>,
) -> TransactionTrace {
    let mut t = Transaction {
        tapos: Default::default(),
        actions,
        claims: vec![],
    };
    chain.fill_tapos(&mut t, 2);
    let mut proofs = vec![];
    if let Some((claim, proof)) = evidence {
        let verifier = chain.code_hash_of(account!("verify-range")).unwrap();
        t.claims.push(Claim {
            verifier,
            rawData: claim.digest().to_vec().into(),
        });
        proofs.push(claim.evidence(&proof).into());
        let pair = chain.signing_head().unwrap().pair();
        t.tapos.claimBudget =
            claim_gas::budget(pair, &[700_000_000 + 8 * claim_gas::page(pair.setup)]).unwrap();
    }
    let trace = chain.push(&SignedTransaction {
        transaction: psio::pssz::Nested::new(&t).unwrap(),
        proofs,
        subjectiveData: None,
    });
    chain.start_block();
    trace
}

#[psibase::test_case(packages("TokensConfidential"))]
fn reserve_and_pending_payments(chain: Chain) -> Result<(), psibase::Error> {
    let schema = chain.get(tokens::SERVICE, "/pql-schema")?;
    assert_eq!(schema.status, 200);
    assert!(
        schema.body.as_slice() == include_bytes!("../../../query-service/confidential-schema.bin")
    );
    let alice = account!("alice");
    let bob = account!("bob");
    let eve = account!("eve");
    for who in [alice, bob, eve] {
        chain.new_account(who)?;
    }
    let a = tokens::Wrapper::push_from(&chain, alice);
    let b = tokens::Wrapper::push_from(&chain, bob);
    let token = a.create(Precision::new(0).unwrap(), 1000.into()).get()?;
    let _ = a.accept(token).trace.error_text();
    b.accept(token).get()?;
    a.mint(token, 1000.into(), "".into()).get()?;
    let ca = Ledger::push_from(&chain, alice);
    let cb = Ledger::push_from(&chain, bob);
    let ce = Ledger::push_from(&chain, eve);
    let key = vec![2; 33];
    assert!(ca
        .ctEnable(token, key.clone(), vec![9; 61])
        .trace
        .ok()
        .is_err());
    a.setTokenConf(token, TokenSettings(7)).get()?;
    // Even a signed direct call cannot specify another wallet as the actor.
    let direct = crate::Wrapper::push_from(&chain, eve);
    for trace in [
        direct.enable(alice, token, key.clone(), vec![9; 61]).trace,
        direct.deposit(alice, token, 0, 1, vec![2; 89]).trace,
        direct.debit(alice, Debit::default()).trace,
        direct
            .send(alice, Debit::default(), TransferMemo::default())
            .trace,
        direct
            .memo(alice, token, bob, 900, vec![1; 96], vec![2; 96])
            .trace,
        direct.decline(bob, token, 1).trace,
        direct.settle(bob, token, 1, ACCEPT, 0, vec![3; 89]).trace,
    ] {
        trace.match_error("only Tokens may supply the actor")?;
    }
    for len in [0, 60, 62] {
        assert!(ca
            .ctEnable(token, key.clone(), vec![9; len])
            .trace
            .ok()
            .is_err());
    }
    assert!(receive_key(&chain, eve, alice, token).is_empty());
    ca.ctEnable(token, key.clone(), vec![9; 61]).get()?;
    assert_eq!(receive_key(&chain, eve, alice, token), key);
    direct
        .read_wallet(alice, token)
        .trace
        .match_error("only the Tokens query service may read wallets")?;
    direct
        .read_history(alice, None, None, 25)
        .trace
        .match_error("only the Tokens query service may read history")?;
    direct
        .read_memo(bob, token, alice, 900)
        .trace
        .match_error("only the Tokens query service may read memos")?;
    assert_eq!(direct.receive_key(alice, token).get()?, key);
    assert!(ca
        .ctEnable(token, key.clone(), vec![8; 61])
        .trace
        .ok()
        .is_err());
    assert!(crate::refresh::Wrapper::push_from(&chain, eve)
        .privateChanged(token, alice, bob)
        .trace
        .ok()
        .is_err());
    let balance = picture(&chain, alice, alice, token)
        .unwrap()
        .balance
        .unwrap();
    assert_eq!(balance.revision, 0);
    assert!(balance.sealed.is_empty());
    assert_eq!(balance.vault, vec![9; 61]);
    assert!(picture(&chain, eve, alice, token).is_none());
    cb.ctEnable(token, key.clone(), vec![9; 61]).get()?;
    let own = Address::own(alice);
    let stage = staging(alice);
    let leg = || {
        tokens::Wrapper::pack_from(alice).transfer(
            token,
            own,
            stage,
            900.into(),
            "🔒 memo #900".into(),
            vec![],
            TransferFlags::NONE,
            Terms(3),
        )
    };
    let lock = |rev| Ledger::pack_from(alice).ctDeposit(token, rev, 900, vec![1; 89]);
    let sidecar = || Ledger::pack_from(alice).ctMemo(token, alice, 900, vec![1; 96], vec![]);
    let memo = |session, user, tag| query_memo(&chain, session, user, token, alice, tag);
    // An invalid deposit rolls back all three actions including the sidecar.
    assert!(post(&chain, vec![sidecar(), leg(), lock(1)], None)
        .ok()
        .is_err());
    assert_eq!(memo(alice, alice, 900), Some(vec![]));
    assert_eq!(a.getEscrow(token, own).get()?.amount.value, 1000);
    post(&chain, vec![sidecar(), leg(), lock(0)], None).ok()?;
    assert_eq!(memo(alice, alice, 900), Some(vec![1; 96]));
    assert_eq!(memo(bob, bob, 900), Some(vec![]));
    ca.ctMemo(token, bob, 900, vec![2; 96], vec![3; 96])
        .trace
        .match_error("tag already used")?;
    ca.ctMemo(token, alice, 777, vec![2; 96], vec![3; 96])
        .trace
        .match_error("only one memo capsule")?;
    ca.ctMemo(token, bob, 0, vec![2; 96], vec![3; 96])
        .trace
        .match_error("invalid transfer memo reference")?;
    ca.ctMemo(token, bob, 901, vec![2; 96], vec![])
        .trace
        .match_error("invalid encrypted memo size")?;
    ca.ctMemo(token, bob, 901, vec![2; 96], vec![3; 96]).get()?;
    assert_eq!(memo(alice, alice, 901), Some(vec![2; 96]));
    assert_eq!(memo(bob, bob, 901), Some(vec![3; 96]));
    assert_eq!(memo(eve, eve, 901), Some(vec![]));
    assert_eq!(memo(eve, alice, 901), None);
    assert_eq!(memo(eve, bob, 901), None);
    assert_eq!(memo(alice, alice, 900), Some(vec![1; 96]));
    assert_eq!(
        query_memo(&chain, alice, alice, token + 1, alice, 901),
        Some(vec![])
    );
    assert_eq!(a.getEscrow(token, own).get()?.amount.value, 100);
    assert_eq!(a.getEscrow(token, stage).get()?.amount.value, 0);
    assert!(ca.ctDeposit(token, 1, 900, vec![1; 89]).trace.ok().is_err());
    let mut balance = Balance::register(alice.value, token, key.clone())
        .unwrap()
        .deposit(0, 900, vec![1; 89])
        .unwrap();
    let r = blind([9; 64]);
    let d = Debit {
        token,
        revision: 1,
        to: bob.value,
        receive_key: key,
        withdrawal: 0,
        payment: commit(300, r).unwrap(),
        new: commit(600, sub_blinds(ZERO, r).unwrap()).unwrap(),
        sealed: vec![2; 89],
        sender_note: vec![3; 89],
        receiver_note: vec![4; 89],
    };
    let claim = balance.claim(&d).unwrap();
    let proof = claim.prove(900, ZERO, 300, r, [5; 32]).unwrap();
    let action = || Ledger::pack_from(alice).ctDebit(d.clone());
    assert!(post(&chain, vec![action()], None).ok().is_err());
    let mut bad = proof.clone();
    bad[300] ^= 1;
    assert!(post(&chain, vec![action()], Some((claim.clone(), bad)))
        .ok()
        .is_err());
    let timeline = |user| {
        history_page(&chain, user, user, Some(token), None, 25)
            .unwrap()
            .rows
    };
    assert!(timeline(alice).is_empty());
    // Older ctDebit sends use the same timeline with empty memo fields.
    post(&chain, vec![action()], Some((claim.clone(), proof.clone()))).ok()?;
    let entry = &timeline(bob)[0];
    assert_eq!(entry.status, PENDING);
    assert_eq!(entry.timestamp, (entry.seq >> 32) as u32);
    assert_eq!(entry.updated, entry.seq);
    assert!(entry.payment.sender_note.is_empty());
    assert_eq!(entry.payment.receiver_note, d.receiver_note);
    assert!(entry.public_memo.is_empty() && entry.sealed_memo.is_empty());
    assert!(history_page(&chain, eve, alice, None, None, 25).is_none());
    assert!(history_page(&chain, alice, alice, None, None, 26).is_none());
    assert!(history_page(&chain, alice, alice, None, None, 0).is_none());
    assert!(timeline(eve).is_empty());
    assert!(post(&chain, vec![action()], Some((claim, proof)))
        .ok()
        .is_err());
    let incoming = picture(&chain, bob, bob, token).unwrap().incoming;
    assert_eq!(incoming.len(), 1);
    assert_eq!(incoming[0].id, 1);
    assert!(incoming[0].sender_note.is_empty());
    assert!(!incoming[0].receiver_note.is_empty());
    assert!(picture(&chain, eve, bob, token).is_none());
    let outgoing = picture(&chain, alice, alice, token).unwrap().outgoing;
    assert_eq!(outgoing.len(), 1);
    assert!(outgoing[0].receiver_note.is_empty());
    assert!(ce.ctDecline(token, 1).trace.ok().is_err());
    cb.ctDecline(token, 1).get()?;
    assert_eq!(timeline(alice)[0].status, DECLINED);
    assert_eq!(timeline(bob)[0].payment.receiver_note, d.receiver_note);
    assert!(cb
        .ctSettle(token, 1, ACCEPT, 0, vec![6; 89])
        .trace
        .ok()
        .is_err());
    assert!(ca
        .ctSettle(token, 1, CANCEL, 2, vec![6; 89])
        .trace
        .ok()
        .is_err());
    let returned = picture(&chain, alice, alice, token).unwrap();
    assert_eq!(returned.balance.unwrap().vault, vec![9; 61]);
    assert!(returned.outgoing.is_empty());
    assert_eq!(returned.returns.len(), 1);
    ca.ctSettle(token, 1, RECLAIM, 2, vec![7; 89]).get()?;
    let reclaimed = &timeline(bob)[0];
    assert_eq!(reclaimed.status, RECLAIM);
    assert_eq!(reclaimed.seq, entry.seq);
    assert!(reclaimed.updated > entry.seq);
    assert!(reclaimed.payment.sender_note.is_empty());
    assert_eq!(reclaimed.payment.receiver_note, d.receiver_note);
    assert!(ca
        .ctSettle(token, 1, RECLAIM, 3, vec![8; 89])
        .trace
        .ok()
        .is_err());

    // A cancellation while the payment is still pending restores its
    // exact commitment. The receiver can no longer accept that row.
    for (revision, entropy) in [(3, 10), (5, 12)] {
        balance.revision = revision;
        let again = Debit {
            revision,
            ..d.clone()
        };
        let claim = balance.claim(&again).unwrap();
        let proof = claim.prove(900, ZERO, 300, r, [entropy; 32]).unwrap();
        let memo = if revision == 3 {
            let mixed = TransferMemo {
                public: "secret".into(),
                sender: vec![2; 96],
                receiver: vec![3; 96],
            };
            post(
                &chain,
                vec![Ledger::pack_from(alice).ctSend(again.clone(), mixed)],
                Some((claim.clone(), proof.clone())),
            )
            .match_error("a memo cannot be both public and encrypted")?;
            assert_eq!(timeline(bob).len(), 1);
            TransferMemo {
                public: String::new(),
                sender: vec![2; 96],
                receiver: vec![3; 96],
            }
        } else {
            TransferMemo {
                public: "public receipt".into(),
                ..TransferMemo::default()
            }
        };
        post(
            &chain,
            vec![Ledger::pack_from(alice).ctSend(again, memo)],
            Some((claim, proof)),
        )
        .ok()?;
        if revision == 3 {
            ca.ctSettle(token, 2, CANCEL, 4, vec![10; 89]).get()?;
            assert!(cb
                .ctSettle(token, 2, ACCEPT, 0, vec![11; 89])
                .trace
                .ok()
                .is_err());
            let restored = picture(&chain, alice, alice, token).unwrap();
            assert!(restored.outgoing.is_empty());
            assert_eq!(restored.balance.unwrap().point, explicit(900));
        }
    }
    cb.ctSettle(token, 3, ACCEPT, 0, vec![11; 89]).get()?;
    assert!(ca
        .ctSettle(token, 3, CANCEL, 6, vec![12; 89])
        .trace
        .ok()
        .is_err());
    let first = history_page(&chain, bob, bob, None, None, 2).unwrap();
    assert_eq!(first.rows.len(), 2);
    assert!(first.more);
    let accepted = &first.rows[0];
    assert_eq!(accepted.status, ACCEPT);
    assert_eq!(accepted.payment.id, 3);
    assert_eq!(accepted.public_memo, "public receipt");
    assert!(accepted.sealed_memo.is_empty());
    let canceled = &first.rows[1];
    assert!(accepted.seq > canceled.seq);
    assert_eq!(canceled.status, CANCEL);
    assert_eq!(canceled.payment.id, 2);
    assert_eq!(canceled.sealed_memo, vec![3; 96]);
    assert!(canceled.public_memo.is_empty());
    assert_eq!(canceled.payment.receiver_note, d.receiver_note);
    assert!(canceled.payment.sender_note.is_empty());
    let sent = &timeline(alice)[1];
    assert_eq!(sent.sealed_memo, vec![2; 96]);
    assert_eq!(sent.payment.sender_note, d.sender_note);
    assert!(sent.payment.receiver_note.is_empty());
    let last = history_page(&chain, bob, bob, Some(token), Some(canceled.seq), 1).unwrap();
    assert!(!last.more);
    assert_eq!(last.rows.len(), 1);
    assert_eq!(last.rows[0].payment.id, 1);
    assert!(history_page(&chain, bob, bob, Some(token + 1), None, 25)
        .unwrap()
        .rows
        .is_empty());
    let mut bob_balance = Balance {
        owner: bob.value,
        revision: 1,
        point: d.payment,
        ..balance
    };
    // Interleave the other direction to exercise the two-way index
    // merge. Cancel restores Bob's initial commitment before the release.
    let r2 = blind([21; 64]);
    let reverse = Debit {
        token,
        revision: 1,
        to: alice.value,
        receive_key: vec![2; 33],
        withdrawal: 0,
        payment: commit(120, r2).unwrap(),
        new: commit(180, sub_blinds(r, r2).unwrap()).unwrap(),
        sealed: vec![21; 89],
        sender_note: vec![22; 89],
        receiver_note: vec![23; 89],
    };
    let claim = bob_balance.claim(&reverse).unwrap();
    let proof = claim.prove(300, r, 120, r2, [24; 32]).unwrap();
    post(
        &chain,
        vec![Ledger::pack_from(bob).ctSend(reverse, TransferMemo::default())],
        Some((claim, proof)),
    )
    .ok()?;
    for user in [alice, bob] {
        let mixed = history_page(&chain, user, user, None, None, 2).unwrap();
        assert!(mixed.more);
        assert_eq!(mixed.rows[0].payment.id, 4);
        assert_eq!(mixed.rows[0].payment.trustee, bob.value);
        assert_eq!(mixed.rows[1].payment.id, 3);
        assert_eq!(mixed.rows[1].payment.trustee, alice.value);
        let all = timeline(user);
        assert_eq!(all.len(), 4);
        assert!(all.windows(2).all(|rows| rows[0].seq > rows[1].seq));
    }
    cb.ctSettle(token, 4, CANCEL, 2, vec![25; 89]).get()?;
    bob_balance.revision = 3;
    let spend = Debit {
        token,
        revision: 3,
        withdrawal: 300,
        payment: explicit(300),
        new: commit(0, r).unwrap(),
        sealed: vec![13; 89],
        ..Debit::default()
    };
    let claim = bob_balance.claim(&spend).unwrap();
    let proof = claim.prove(300, r, 300, ZERO, [14; 32]).unwrap();
    let release = tokens::Wrapper::pack_from(bob).transfer(
        token,
        staging(bob),
        Address::own(bob),
        300.into(),
        "🔒 memo #900".into(),
        vec![],
        TransferFlags::NONE,
        Terms::NONE,
    );
    post(
        &chain,
        vec![
            Ledger::pack_from(bob).ctMemo(token, bob, 900, vec![42; 96], Vec::new()),
            Ledger::pack_from(bob).ctDebit(spend),
            release,
        ],
        Some((claim, proof)),
    )
    .ok()?;
    assert_eq!(
        b.getEscrow(token, Address::own(bob)).get()?.amount.value,
        300
    );
    assert_eq!(b.getEscrow(token, staging(bob)).get()?.amount.value, 0);
    assert_eq!(timeline(bob).len(), 4);
    // Independent senders may choose the same tag without a collision.
    assert_eq!(
        query_memo(&chain, bob, bob, token, bob, 900),
        Some(vec![42; 96])
    );
    assert_eq!(memo(alice, alice, 900), Some(vec![1; 96]));
    // The reserve is private even to the token issuer. Inspect the chain's
    // actual table from psitest to check that every public unit is accounted for.
    assert!(a
        .getEscrow(token, Address::own(crate::SERVICE))
        .trace
        .ok()
        .is_err());
    let reserve = chain
        .open::<_, ::tokens::tables::tables::AddressTable>()
        .get_index_pk()
        .get(&(crate::SERVICE, token, crate::SERVICE, 0, 0))
        .unwrap();
    assert_eq!(reserve.amount, 600);
    assert_eq!(a.getEscrow(token, own).get()?.amount.value, 100);
    assert!(picture(&chain, bob, bob, token)
        .unwrap()
        .incoming
        .is_empty());
    Ok(())
}
