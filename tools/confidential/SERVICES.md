# Confidential transfer services

The public Tokens service keeps its existing table layout. Its typed
`ctEnable`, `ctDeposit`, `ctDebit`, `ctSend`, `ctMemo`, `ctDecline` and `ctSettle`
actions forward the
authenticated sender to `tokens-ct`. The ledger rejects direct requests to
change a wallet, including requests naming another actor.
Only `tokens-ct` may call the public service’s `privateChanged` action.
The new UI event has number 22 and contains the token ID and affected accounts.
The amount and encrypted records stay out of this event.

The optional `TokensConfidential` package owns the confidential ledger on
`tokens-ct`. `VerifyRange` is a separate, reusable package that installs
`verify-range` with the `isVerify` flag. Tokens resolves that service's
current code hash when checking evidence. The wallet binds the chain ID at
runtime. The proof domain is `psibase/tokens-ct/debit/v1`.

The `r-tokens` export in `network.json` names `tokens+1` as the query service.
The `readAs` action and the ledger’s `read_wallet`, `read_history` and
`read_memo` actions check this named account.
The query service authenticates the user before requesting the PSSZ snapshot
from the ledger. It cannot open another service's private tables directly.
`receive_key` returns only the public key. Resolve the query service by
package export when building a client.

## Build and test

Use a disposable copy of the matching Psibase sources with PSIO populated.
Keep `cargo-psibase`, the Rust `psitest-rs`, and the matching package set
together. Set `PSIBASE_DATADIR` to the directory containing `packages/index.json`
of the test distribution. The tests use `Minimal`, `TestDefault` and `AuthAny`.
A network installation omitting test-only packages is insufficient for psitest.

Set `TOKENS` to this checkout and `VERIFY_RANGE` to the standalone verifier source directory,
`WORK` to the disposable Psibase tree, `BUILD` to an external build directory,
and `BASE` to the installed Tokens package. Run the following from the Tokens checkout.

```sh
export RUSTUP_TOOLCHAIN=1.100.0
python3 -B tools/confidential/stage-services.py "$WORK/packages/user" "$VERIFY_RANGE"
cd "$WORK/packages/user"
cargo metadata --format-version=1 >/dev/null
cargo test --release --locked --target "$(rustc -vV | awk '/^host: / {print $2}')" \
    --target-dir "$BUILD/host" -p tokens-core -p tokens-ct-ledger -p r-tokens \
    -p commitment-proof --features commitment-proof/prover
cargo-psibase package --target-dir "$BUILD" --psitest "$(command -v psitest-rs)" \
    -p verify-range-pkg -p tokens-confidential-pkg -p tokens-pkg
cargo-psibase test --target-dir "$BUILD" --psitest "$(command -v psitest-rs)" \
    -p verify-range-pkg -p tokens-ct-service
python3 "$TOKENS/tools/confidential/collect-services.py" \
    "$BUILD/wasm32-wasip1/release/packages" "$BASE" "$BUILD/services"
```

The staged Cargo build omits the site and legacy WIT plugin. Use the collected
`Tokens.psi`, which preserves the installed site, terms service and listing,
as input to wallet packaging. Replace the wallet plugin, UI and CLI artifacts
before deployment. The raw service-only package is a test fixture. Likewise, add the evidence plugin to the bare VerifyRange service package as described in the [wallet release guide](README.md).

Regenerate `rust/r-tokens/confidential-schema.bin` after any PQL schema change by
running the `r-tokens` test `confidential_query_schema` with
`PSIO_WRITE_FIXTURES=1` and copying the result from `Tokens/query-service`.
Compare it with the published `/pql-schema` of the compiled query service.

## Wallet lifecycle

The public record for each enabled account and token has a 33-byte receive
key. Only the authenticated account can read its complete PSSZ snapshot
through `confidential(user, token)`. This includes the Vault-encrypted
61-byte seed capsule, current balance commitment, sealed opening and up to
25 pending records per queue. The new account starts at revision zero
without an encrypted opening. Debits and settlements increment the revision,
preserve the Vault capsule, and replace the sealed opening.

An eligible token permanently disables recall, freezing and cancellation,
has no issuer access to all holders and no transfer proxies. A deposit
moves public funds through the owner's staging address into the reserve.
A withdrawal reverses this flow. A private send creates an escrow. Its
recipient may accept or decline it. Before settlement the sender can cancel.
After a decline only the sender can reclaim. Every credit consumes its
entire escrow. Public legs and corresponding ledger changes must go in one
transaction so that failures roll back both.

Public conversion amounts, the token, parties, timing and stored encrypted
records are visible to chain operators. A lost Vault key can prevent access
to the balance. Test with local funds. This implementation has not received
an independent review for production use.

## Transfer history and memos

A private send uses `ctSend(change, memo)`. The debit, pending payment and
history row are written in one transaction. The original `ctDebit(change)`
action also records private sends with an empty memo. Withdrawals and
deposits already appear in the public activity log. They do not create
duplicate private history rows.

`TransferMemo` allows an empty memo, at most 80 bytes of public UTF-8 text,
or a pair of encrypted envelopes of 40–512 bytes each. The signed
transaction includes the memo. The range proof still checks the original
debit claim. The ledger checks envelope sizes and participants, and leaves
decryption and authentication of the contents to the wallet.

Use `confidentialHistory(user, token, before, first)` through authenticated
PQL. Only the exact session user may query that user's history. The answer
is a PSSZ `HistoryPage` with at most 25 rows and a `more` flag. Omit
`token` for all tokens. Pass the last returned `seq` as the exclusive
`before` cursor. Separate sender and recipient indexes, with and without
token filtering, allow a bounded merge without scanning unrelated records.

Each payment occupies one row. Its stable `seq` is the same chain-wide
sequence used by public activity. `timestamp` is Unix time in seconds and
`updated` is the sequence of its latest status change. Status values are
0 pending, 1 accepted, 2 canceled, 3 reclaimed and 4 declined. A decline
preserves both original amount notes before the pending queue discards
the recipient's note. Reads return only the caller's amount note and
encrypted memo. The history copy of the payment uses its original
`returned = false` context so the wallet can read the amount. Only the
live pending queue determines whether a settlement is possible.

No old balance, payment or proof changes format. A pre-upgrade pending
offer gets its first history entry when its status next changes. An
already discarded note or settled payment cannot be recovered from
current ledger state.

For a public transfer or conversion with an encrypted memo, put
`ctMemo(token, to, tag, sender, receiver)` and the public operation in
one transaction. The wallet puts the matching reference in the public
memo. A nonzero tag is unique per sender and token. A conversion to self
has one sender envelope and an empty receiver envelope. The
`transferMemo(user, token, from, tag)` query returns only the signed-in
participant's envelope or empty bytes for a missing or unrelated record.
A memo record alone neither proves a transfer nor changes a balance.
