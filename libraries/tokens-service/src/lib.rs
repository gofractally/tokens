//! Calls and reflected wire contract of @tokens.
//! Derived from gofractally/psibase at becb3265e6d1c9854b3ae8d80a005c6088356b3d.
#![allow(non_snake_case)]
pub use psibase::services::tokens::*;
use psibase::services::token_types::TokenName;
use psibase::AccountNumber;

/// WHAT A TOKEN IS CALLED, read from the token service by a service that
/// shows one (one call of `getName`): the rule is
/// [`label`](psibase::services::token_types::label). `issuer` is the
/// token's issuer, which the caller has from `getToken`.
pub fn label_of(token: u32, issuer: AccountNumber) -> String {
    use psibase::ServiceWrapper;
    let name = Wrapper::call().getName(token).map(|named| named.name);
    psibase::services::token_types::label(issuer, name, token)
}

#[psibase::service(name = "tokens", dispatch = false, psibase_mod = "psibase")]
#[allow(unused_variables)]
pub mod Service {
    use super::{
        Address, Escrow, IssuerName, Kind, OfferKey, Proxies, Seq, Tag, Terms, TokenName, TokenRow,
        TokenSettings, TransferFlags,
    };
    use psibase::services::token_types::{Precision, Quantity};
    use psibase::{AccountNumber, Memo, PackageHandle};

    /// Declares the indexes of the stored history. Run once at install.
    #[action]
    fn init() {
        unimplemented!()
    }

    /// Creates a token and gives its number. The sender is its issuer,
    /// for good. `precision` is the number of decimal places shown, at
    /// most 8; `max_issued` is the most that may ever be minted. The
    /// token starts with no setting.
    #[action]
    fn create(precision: Precision, max_issued: Quantity) -> u32 {
        unimplemented!()
    }

    /// `create`, with the settings the token starts with and the groups
    /// of actions it may come to route to its issuer's service.
    /// [`TokenSettings::ISSUER_SEES_ALL`] and `may_proxy` are given here
    /// or never.
    #[action]
    fn createWith(
        precision: Precision,
        max_issued: Quantity,
        settings: TokenSettings,
        may_proxy: Proxies,
    ) -> u32 {
        unimplemented!()
    }

    /// `createWith` and `setName` as one action: a token that has its
    /// issuer's name of it from the start.
    #[action]
    fn createNamed(
        precision: Precision,
        max_issued: Quantity,
        settings: TokenSettings,
        may_proxy: Proxies,
        name: TokenName,
    ) -> u32 {
        unimplemented!()
    }

    /// The same as `transfer` from `{sender, sender, unissued}` to the
    /// sender's own balance: only the token's issuer can.
    #[action]
    fn mint(token_id: u32, amount: Quantity, memo: Memo) -> Seq {
        unimplemented!()
    }

    /// The same as `transfer` from the sender's own balance to `{issuer,
    /// issuer, retired}`, which nothing leaves.
    #[action]
    fn burn(token_id: u32, amount: Quantity, memo: Memo) -> Seq {
        unimplemented!()
    }

    /// Moves `amount` of a token from one address to another: the one
    /// rule by which funds move.
    ///
    /// The funds may leave `from` if the sender is its trustee and the
    /// address lets the trustee withdraw, or its beneficiary and it lets
    /// the beneficiary withdraw; an all-or-nothing address gives up all
    /// of itself or nothing; a frozen address gives up nothing. The
    /// token's issuer may take from any address of its token unless the
    /// token has denied it the right.
    ///
    /// Arriving at an account's balance, they land if that account sent
    /// them or held them as trustee, or if it accepts the token and
    /// `flags` does not ask to wait; they fail if it rejects the token;
    /// and otherwise they wait, in a temporary escrow the sender holds
    /// for the receiver, until the receiver transfers that escrow to its
    /// balance or either side transfers it back. An account that has no
    /// balance of the token has not accepted it: a first payment waits.
    /// Arriving at an escrow, they land if its trustee or its beneficiary
    /// sent them, if it takes deposits from anyone, or if the trustee's
    /// offer opens it; anything else fails.
    ///
    /// `flags`: [`TransferFlags::PROVE`], [`TransferFlags::WAIT`].
    /// `terms`: the terms the sender expects of the escrow it pays into
    /// (0 states nothing). `memo` is text for people, at
    /// most 80 bytes; `data` at most 256 bytes of pjson. Both are in the
    /// transfer's events and in no row.
    #[action]
    fn transfer(
        token_id: u32,
        from: Address,
        to: Address,
        amount: Quantity,
        memo: Memo,
        data: Vec<u8>,
        flags: TransferFlags,
        terms: Terms,
    ) -> Seq {
        unimplemented!()
    }

    #[action]
    fn baseTransfer(
        token_id: u32,
        from: Address,
        to: Address,
        amount: Quantity,
        memo: Memo,
        data: Vec<u8>,
        flags: TransferFlags,
        terms: Terms,
    ) -> Seq {
        unimplemented!()
    }

    #[action]
    fn baseSetOrder(token_id: u32, address: Address, on: bool, terms: Option<Terms>) {
        unimplemented!()
    }

    #[action]
    fn baseSetOffer(token_id: u32, kind: Kind, terms: Option<Terms>) {
        unimplemented!()
    }

    #[action]
    fn baseGetEscrow(token_id: u32, address: Address) -> Escrow {
        unimplemented!()
    }

    #[action]
    fn issuerEvent(
        token_id: u32,
        from: Address,
        to: Address,
        amount: Quantity,
        memo: Memo,
        data: Vec<u8>,
    ) -> Seq {
        unimplemented!()
    }

    #[action]
    fn setProxies(token_id: u32, proxies: Proxies) {
        unimplemented!()
    }

    #[action]
    fn giveUpProxy(token_id: u32, bits: Proxies) {
        unimplemented!()
    }

    #[action]
    fn cancel(token_id: u32, days: u8) {
        unimplemented!()
    }

    #[action]
    fn sweep(
        token_id: u32,
        rows: Vec<Address>,
        offers: Vec<OfferKey>,
        holders: Vec<AccountNumber>,
        record: bool,
    ) {
        unimplemented!()
    }

    #[action]
    fn setOrder(token_id: u32, address: Address, on: bool, terms: Option<Terms>) {
        unimplemented!()
    }

    /// The token's issuer freezes or unfreezes an address.
    #[action]
    fn freeze(token_id: u32, address: Address, frozen: bool) {
        unimplemented!()
    }

    /// Accepting a token: the sender agrees to the terms of the token's
    /// issuer and may hold the token from now on (its own balance, which
    /// this opens, and what it holds for others). Fails where the issuer
    /// rejected the sender in advance, or approves its holders and did
    /// not approve this one (in advance, or when its service is asked:
    /// [`issuer`](super::issuer)).
    #[action]
    fn accept(token_id: u32) {
        unimplemented!()
    }

    /// The token's issuer approves `account` in advance of its accepting
    /// the token: its `accept` then succeeds without the issuer's service
    /// being asked. Refused once the token is open to all.
    #[action]
    fn allowHolder(token_id: u32, account: AccountNumber) {
        unimplemented!()
    }

    /// The token's issuer rejects `account` in advance of its accepting
    /// the token: its `accept` then fails. It does nothing to what the
    /// account already holds. Refused once the token is open to all.
    #[action]
    fn denyHolder(token_id: u32, account: AccountNumber) {
        unimplemented!()
    }

    /// The token's issuer takes away what it recorded for `account`
    /// (`allowHolder`, `denyHolder`). Never refused for an open token.
    #[action]
    fn forgetHolder(token_id: u32, account: AccountNumber) {
        unimplemented!()
    }

    /// What happens to strangers' deposits of this token into the
    /// sender's balance from now on: 0 they wait, held under their
    /// sender; 1 they land; 2 they fail. For an account that has
    /// accepted the token.
    #[action]
    fn setState(token_id: u32, state: u8) {
        unimplemented!()
    }

    /// The sender, as a trustee, offers escrows of `kind` in this token
    /// to anyone, for any beneficiary, on these terms. No terms
    /// withdraws the offer. Escrows already open keep theirs.
    #[action]
    fn setOffer(token_id: u32, kind: Kind, terms: Option<Terms>) {
        unimplemented!()
    }

    /// Turns settings of a token on, for good: `setting` is the bits to
    /// turn on, any of [`TokenSettings::UNRECALLABLE`],
    /// [`TokenSettings::UNFREEZABLE`], [`TokenSettings::UNCANCELLABLE`]
    /// (the same values `createWith` takes). A setting that is on already
    /// is nothing new; nothing turns one off.
    /// [`TokenSettings::ISSUER_SEES_ALL`] is fixed when the token is
    /// created and refused here. Issuer only.
    #[action]
    fn setTokenConf(token_id: u32, setting: TokenSettings) {
        unimplemented!()
    }

    /// Turns the issuer's list of every transfer of its token on or off
    /// ([`TokenSettings::KEEPS_HISTORY`]; the query `tokenHistory`).
    /// Issuer only, and only for a token created to let its issuer see
    /// all. Entries are listed from the moment it is on, never the ones
    /// before; turning it off removes none.
    #[action]
    fn setHistory(token_id: u32, on: bool) {
        unimplemented!()
    }

    /// Removes up to `n` (at most 64) expired entries of the history log
    /// (older than 18 months), oldest first, each with its index entries;
    /// answers how many it removed. Anyone may call it. The caller's
    /// transaction is credited the bytes it frees.
    #[action]
    fn cleanLog(n: u32) -> u32 {
        unimplemented!()
    }

    /// Sets the token's icon, or puts another in its place: `handle` is
    /// the 36 bytes of the content id of an image file in the content
    /// store (the Files app, `ipfs`; [`PackageHandle`](psibase::PackageHandle)).
    /// Issuer only. Refused: bytes that are no content id's ("not a
    /// content id"); a handle the store has no file under ("the icon's
    /// file is not in the file store: store it first"); a file of more
    /// than 32,768 stored bytes ("an icon's file is at most 32,768
    /// bytes"). The handle the token has already changes nothing. A page asks for the image through its own host,
    /// at `/proxy/ipfs/ipfs/<the handle as text>`.
    #[action]
    fn setIcon(token_id: u32, handle: PackageHandle) {
        unimplemented!()
    }

    /// Takes the token's icon away. Issuer only.
    #[action]
    fn removeIcon(token_id: u32) {
        unimplemented!()
    }

    /// What the token is, in its issuer's words: three short texts a
    /// wallet shows beside the token's unique name. `display_name` is at
    /// most 32 bytes, `description` at most 60 characters (240 bytes),
    /// `rim` (the words on its coin's rim) at most 16 bytes; each is one
    /// line (no control character, no line separator). The three are
    /// given together; an empty one is none. None is unique and none
    /// is the token's identity. Issuer only. The words the token has
    /// already change nothing.
    #[action]
    fn describe(token_id: u32, display_name: String, description: String, rim: String) {
        unimplemented!()
    }

    /// Sets the sender's mark, or puts another in its place: `handle` is
    /// the 36 bytes of the content id of an image file in the content
    /// store, under `setIcon`'s rule (the file is in the store and is at
    /// most 32,768 stored bytes). A wallet shows it as the back of the
    /// coins of the tokens the sender issues. Any account, for itself.
    #[action]
    fn setMark(handle: PackageHandle) {
        unimplemented!()
    }

    /// Takes the sender's mark away. Refused where it has none.
    #[action]
    fn removeMark() {
        unimplemented!()
    }

    /// The sender's name for a kind of account it keeps ("Trading
    /// balance" for kind 16): `kind` is 16 to 255, `name` at most 24
    /// bytes, one line; empty takes the name away. A wallet shows it as
    /// text under the sender's account name. Any account, for the kinds
    /// of account it keeps.
    #[action]
    fn nameKind(kind: u8, name: String) {
        unimplemented!()
    }

    /// The two tokens a token stands for (a pool's share): `a` and `b`
    /// are tokens that exist, neither is `token_id`, and they differ.
    /// `setHalves(token_id, 0, 0)` takes the halves away. It is the
    /// issuer's word: the service does not hold it true. Issuer only.
    #[action]
    fn setHalves(token_id: u32, a: u32, b: u32) {
        unimplemented!()
    }

    /// The issuer names its token, once and for good: `name` is unique
    /// for the issuer. The token is called `issuer.name`.
    #[action]
    fn setName(token_id: u32, name: TokenName) {
        unimplemented!()
    }

    /// The name a token's issuer gave it, or nothing.
    #[action]
    fn getName(token_id: u32) -> Option<IssuerName> {
        unimplemented!()
    }

    /// The token an issuer gave this name to, or nothing.
    #[action]
    fn getNamed(issuer: AccountNumber, name: TokenName) -> Option<u32> {
        unimplemented!()
    }

    #[action]
    fn getToken(token_id: u32) -> Option<TokenRow> {
        unimplemented!()
    }

    /// What `account` can spend itself. For the account, and for the
    /// issuer of a token that was created letting it see all; nobody
    /// else is told.
    #[action]
    fn getBalance(token_id: u32, account: AccountNumber) -> Quantity {
        unimplemented!()
    }

    /// What is in an escrow. For its trustee and its beneficiary, and
    /// for the issuer of a token that was created letting it see all;
    /// nobody else is told.
    #[action]
    fn getEscrow(token_id: u32, address: Address) -> Escrow {
        unimplemented!()
    }

    /// `getEscrow` asked for `asker`, by the token service's own query
    /// service and by nobody else.
    #[action]
    fn readAs(token_id: u32, asker: AccountNumber, address: Address) -> Escrow {
        unimplemented!()
    }

    /// What `account` offers as a trustee for a type of escrow in a
    /// token: the terms such an escrow opens with, or nothing. Public.
    #[action]
    fn getOffer(token_id: u32, account: AccountNumber, kind: Kind) -> Option<Terms> {
        unimplemented!()
    }

    /// What a transfer of the token from `from` to `to` would do on
    /// arriving, as sent by the trustee of `from`: [`super::RECEIVE_FAILS`],
    /// [`super::RECEIVE_LANDS`] or [`super::RECEIVE_WAITS`]. It says
    /// nothing of whether the funds may leave `from`. It changes nothing
    /// and never fails; anyone may ask. The built-in rule's answer: a
    /// token that proxies transfers is not asked.
    #[action]
    fn canReceive(token_id: u32, from: Address, to: Address) -> u8 {
        unimplemented!()
    }

    /// The merkle event of a movement, emitted when the transfer asked
    /// for it or a standing order on the address it left does.
    #[event(merkle)]
    pub fn proven(
        token_id: u32,
        a: AccountNumber,
        b: AccountNumber,
        c: AccountNumber,
        d: AccountNumber,
        from_kind: u8,
        to_kind: u8,
        from_tag: Tag,
        to_tag: Tag,
        amount: u64,
        memo: String,
        data: Vec<u8>,
    ) {
        unimplemented!()
    }
}

#[test]
fn verify_schema() {
    psibase::assert_schema_matches_package::<Wrapper>();
}

/// WHAT A TOKEN'S ISSUER SERVICE IMPLEMENTS for the groups of actions its
/// token proxies (`setProxies`). The token service calls these on the
/// issuer's ACCOUNT, with the token's number (one account may issue
/// several tokens). EVERY HANDLER MUST CHECK THAT ITS CALLER IS THE TOKEN
/// SERVICE: anybody can call an action.
///
/// Each call has three outcomes, the handler's choice: ABORT (the action
/// is refused, with the handler's message); return `false` / `None`
/// ("continue": the built-in then runs for the original sender); return
/// `true` / `Some` ("handled": the built-in does not run, and for a read
/// the caller gets the amount returned). While it is asked the issuer may
/// call the token service's base actions (`baseTransfer`, ...) and
/// `issuerEvent`; calling the proxied action itself asks it again.
pub mod issuer {
    #[psibase::service(name = "issuer", dispatch = false, psibase_mod = "psibase")]
    #[allow(unused_variables)]
    pub mod Service {
        use super::super::{Address, Escrow, Kind, Terms, TransferFlags};
        use psibase::services::token_types::Quantity;
        use psibase::AccountNumber;

        /// `sender` calls `transfer` (or `burn`: `to` is then the
        /// retired address) of `token_id`.
        #[action]
        fn onTransfer(
            token_id: u32,
            sender: AccountNumber,
            from: Address,
            to: Address,
            amount: Quantity,
            memo: String,
            data: Vec<u8>,
            flags: TransferFlags,
            terms: Terms,
        ) -> bool {
            unimplemented!()
        }

        /// `account`, for which the issuer has recorded nothing, asks to
        /// hold `token_id`.
        #[action]
        fn onAccept(token_id: u32, account: AccountNumber) -> bool {
            unimplemented!()
        }

        #[action]
        fn onSetOrder(
            token_id: u32,
            sender: AccountNumber,
            address: Address,
            on: bool,
            terms: Option<Terms>,
        ) -> bool {
            unimplemented!()
        }

        #[action]
        fn onSetOffer(
            token_id: u32,
            sender: AccountNumber,
            kind: Kind,
            terms: Option<Terms>,
        ) -> bool {
            unimplemented!()
        }

        /// `asker` asks what is at `address` (`getBalance`, `getEscrow`).
        /// `Some`: the row as the issuer's books have it, in the shape
        /// `getEscrow` answers (amount, terms, orders, whether there is
        /// one); `None`: "continue", the token service answers.
        #[action]
        fn onRead(token_id: u32, asker: AccountNumber, address: Address) -> Option<Escrow> {
            unimplemented!()
        }
    }
}
