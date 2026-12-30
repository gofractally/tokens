//! Tokens' isolated Vault module. The only import is the runner's randomness.
mod opening;
use commitment_proof::{blind, ZERO};
use opening::{balance_context, note_context, Envelope, Opening};
use psibase_app_keys::{app_private, app_public, decapsulate, root_private, Scope, KIND_ENC};
use tokens_ct_ledger::{Balance, Debit, Payment, ACCEPT, CANCEL, PAGE, RECLAIM};
use tokens_ct_wire::{Evidence, Figures, Refused as Fail, Request};
use zeroize::Zeroizing;

type Result<T> = core::result::Result<T, Fail>;

#[cfg(target_arch = "wasm32")]
#[link(wasm_import_module = "sealed")]
extern "C" {
    fn random(ptr: *mut u8, len: u32);
}

fn entropy<const N: usize>() -> Result<[u8; N]> {
    let mut bytes = [0; N];
    #[cfg(target_arch = "wasm32")]
    unsafe {
        random(bytes.as_mut_ptr(), N as u32)
    };
    #[cfg(all(test, not(target_arch = "wasm32")))]
    getrandom::getrandom(&mut bytes).map_err(|_| Fail::Entropy)?;
    if bytes == [0; N] {
        return Err(Fail::Entropy);
    }
    Ok(bytes)
}

fn scope(req: &Request, account: u64) -> Scope {
    Scope {
        chain_id: req.chain,
        app: req.app,
        account,
    }
}

fn keys(req: &Request, seed: &[u8; 32]) -> Result<([u8; 33], Zeroizing<[u8; 32]>)> {
    let root = root_private(seed, &req.chain, req.owner, KIND_ENC).map_err(|_| Fail::Key)?;
    let public =
        app_public(&root.public().map_err(|_| Fail::Key)?, req.app).map_err(|_| Fail::Key)?;
    let private = app_private(&root, req.app).map_err(|_| Fail::Key)?;
    Ok((public, Zeroizing::new(private)))
}

struct Wallet<'a> {
    req: &'a Request,
    row: &'a Balance,
    key: Zeroizing<[u8; 32]>,
}
impl Wallet<'_> {
    fn open(&self, env: Envelope<'_>) -> Result<Opening> {
        let eph = env.eph().ok_or(Fail::Offer)?;
        let secret = Zeroizing::new(
            decapsulate(
                &self.key,
                &scope(self.req, self.row.owner),
                &env.context,
                eph.as_slice().try_into().map_err(|_| Fail::Offer)?,
            )
            .map_err(|_| Fail::Offer)?,
        );
        env.open(&secret[..]).map_err(|_| Fail::Offer)
    }

    fn seal(&self, next: &Opening) -> Result<Vec<u8>> {
        let rev = self.row.revision.checked_add(1).ok_or(Fail::Balance)?;
        let ctx = balance_context(
            self.row.token,
            rev,
            next.point().map_err(|_| Fail::Balance)?,
        );
        next.seal(
            &self.row.key,
            &scope(self.req, self.row.owner),
            &ctx,
            entropy()?,
        )
        .map_err(|_| Fail::Balance)
    }
    fn debit(&self, current: Opening, send: bool) -> Result<Evidence> {
        let req = self.req;
        let payment = Opening {
            value: req.amount,
            blind: if send { blind(entropy()?) } else { ZERO },
        };
        let next = current.minus(&payment).map_err(|_| Fail::Funds)?;
        let mut change = Debit {
            token: self.row.token,
            revision: self.row.revision,
            payment: payment.point().map_err(|_| Fail::Proof)?,
            new: next.point().map_err(|_| Fail::Proof)?,
            sealed: self.seal(&next)?,
            ..Debit::default()
        };
        if send {
            if req.recipient == 0 || req.recipient == self.row.owner || req.key.len() != 33 {
                return Err(Fail::Input);
            }
            change.to = req.recipient;
            change.receive_key = req.key.clone();
            let ctx = note_context(req.token, req.owner, change.to, change.payment);
            change.receiver_note = payment
                .seal(&req.key, &scope(req, change.to), &ctx, entropy()?)
                .map_err(|_| Fail::Offer)?;
            change.sender_note = payment
                .seal(&self.row.key, &scope(req, req.owner), &ctx, entropy()?)
                .map_err(|_| Fail::Offer)?;
        } else {
            change.withdrawal = req.amount;
        }
        let claim = self.row.claim(&change).map_err(|_| Fail::Proof)?;
        let proof = claim
            .prove(
                current.value,
                current.blind,
                req.amount,
                payment.blind,
                entropy()?,
            )
            .ok_or(Fail::Proof)?;
        Ok((change, claim.digest(), claim.evidence(&proof)))
    }

    fn execute(&self, method: &[u8]) -> Result<Vec<u8>> {
        let req = self.req;
        let current = if self.row.revision == 0 {
            if self.row.point != ZERO || !self.row.sealed.is_empty() {
                return Err(Fail::Balance);
            }
            Opening::known(0)
        } else {
            self.open(Envelope::balance(self.row))
                .map_err(|_| Fail::Balance)?
        };
        let snap = &req.snapshot;
        let queues = [
            (&snap.incoming, ACCEPT),
            (&snap.outgoing, CANCEL),
            (&snap.returns, RECLAIM),
        ];
        let note = |p: &Payment, how: u8| {
            if p.token != req.token || !p.can_settle(req.owner, how) {
                return Err(Fail::Offer);
            }
            self.open(Envelope::payment(p, req.owner))
        };
        match method {
            b"read" => {
                let mut figures: Figures = (current.value, Vec::new());
                for (queue, how) in queues {
                    if queue.len() > PAGE {
                        return Err(Fail::Input);
                    }
                    for p in queue {
                        // A malformed offer can be declined without opening it.
                        if let Ok(n) = note(p, how) {
                            figures.1.push((p.id, n.value));
                        }
                    }
                }
                Ok(psio::to_pssz(&figures))
            }
            b"deposit" if req.amount > 0 => {
                let next = current
                    .plus(&Opening::known(req.amount))
                    .map_err(|_| Fail::Funds)?;
                Ok(psio::to_pssz(&self.seal(&next)?))
            }
            b"settle" => {
                let (queue, how) = queues
                    .into_iter()
                    .find(|(_, h)| *h == req.how)
                    .ok_or(Fail::Input)?;
                let offer = queue
                    .iter()
                    .find(|p| p.id == req.payment)
                    .ok_or(Fail::Offer)?;
                let next = current.plus(&note(offer, how)?).map_err(|_| Fail::Funds)?;
                Ok(psio::to_pssz(&self.seal(&next)?))
            }
            b"send" | b"withdraw" => Ok(psio::to_pssz(&self.debit(current, method == b"send")?)),
            _ => Err(Fail::Input),
        }
    }
}

// Only enable creates a record. All later calls consume one opened
// record and return public results only.
fn dispatch(method: &[u8], input: &[u8]) -> Result<Vec<u8>> {
    let (count, rest) = input.split_first_chunk::<4>().ok_or(Fail::Input)?;
    let mut output = Vec::new();
    if method == b"enable" {
        if u32::from_le_bytes(*count) != 0 {
            return Err(Fail::Input);
        }
        let req: Request = psio::from_pssz(rest).map_err(|_| Fail::Input)?;
        let seed = Zeroizing::new(entropy::<32>()?);
        let (key, _) = keys(&req, &seed)?;
        output.extend_from_slice(&1u32.to_le_bytes());
        output.extend_from_slice(&32u32.to_le_bytes());
        output.extend_from_slice(&seed[..]);
        output.extend_from_slice(&psio::to_pssz(&key.to_vec()));
        return Ok(output);
    }
    let (len, rest) = rest.split_first_chunk::<4>().ok_or(Fail::Input)?;
    if u32::from_le_bytes(*count) != 1 || u32::from_le_bytes(*len) != 32 {
        return Err(Fail::Input);
    }
    let (seed, args) = rest.split_first_chunk::<32>().ok_or(Fail::Input)?;
    let req: Request = psio::from_pssz(args).map_err(|_| Fail::Input)?;
    let row = req.snapshot.balance.as_ref().ok_or(Fail::Balance)?;
    let (public, key) = keys(&req, seed)?;
    if row.key != public || row.owner != req.owner || row.token != req.token {
        return Err(Fail::Key);
    }
    let result = Wallet {
        req: &req,
        row,
        key,
    }
    .execute(method)?;
    output.extend_from_slice(&0u32.to_le_bytes());
    output.extend_from_slice(&result);
    Ok(output)
}

#[cfg(target_arch = "wasm32")]
mod abi {
    #[no_mangle]
    pub extern "C" fn version() -> u32 {
        1
    }

    #[no_mangle]
    pub extern "C" fn alloc(len: u32) -> u32 {
        if len > 4 * 1024 * 1024 {
            return 0;
        }
        vec![0u8; len as usize].leak().as_mut_ptr() as u32
    }

    // Vault calls this once on its own fresh instance with buffers from
    // alloc, then wipes this instance's memory after receiving the answer.
    #[no_mangle]
    pub unsafe extern "C" fn run(method: *const u8, m: usize, input: *const u8, n: usize) -> u64 {
        match super::dispatch(
            std::slice::from_raw_parts(method, m),
            std::slice::from_raw_parts(input, n),
        ) {
            Ok(bytes) => {
                let len = bytes.len() as u64;
                ((bytes.leak().as_mut_ptr() as u64) << 32) | len
            }
            Err(code) => code as u64,
        }
    }
}

#[cfg(test)]
mod tests;
