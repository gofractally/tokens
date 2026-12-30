//! Display-only results for the current wallet plugin. Never use these for
//! transaction preparation. No persistent table or shared browser storage.
use super::*;
use psibase_client_plugin::Signal;
use std::{cell::RefCell, collections::VecDeque};
use tokens_ct_ledger::Payment;
use zeroize::{Zeroize, Zeroizing};

const LIMIT: usize = 2048;
const LABEL: &str = "private-details";
const MARKER: &[u8] = b"tokens";
type Fingerprint = [u8; 32];

#[derive(Default)]
struct Entries<T: Zeroize> {
    order: VecDeque<Fingerprint>,
    values: BTreeMap<Fingerprint, Zeroizing<T>>,
}

impl<T: Zeroize + Clone> Entries<T> {
    fn get(&self, key: &Fingerprint) -> Option<T> {
        self.values.get(key).map(|v| (**v).clone())
    }

    fn put(&mut self, key: Fingerprint, value: T) {
        if !self.values.contains_key(&key) {
            if self.order.len() == LIMIT {
                self.values.remove(&self.order.pop_front().unwrap());
            }
            self.order.push_back(key);
        }
        self.values.insert(key, Zeroizing::new(value));
    }
}

// Ignore settlement state and the other party's envelope. A replacement
// payment with the same numeric ID must still match every opening input.
fn payment_key(owner: u64, p: &Payment) -> Fingerprint {
    let note = if owner == p.trustee {
        &p.sender_note
    } else {
        &p.receiver_note
    };
    psibase::sha256(&psio::to_pssz(&(
        p.token,
        p.id,
        p.trustee,
        p.beneficiary,
        p.point,
        note,
    )))
}

fn memo_key(item: &memos::ToOpen) -> Fingerprint {
    psibase::sha256(&psio::to_pssz(&(
        item.own,
        item.token,
        &item.context,
        &item.sealed,
    )))
}

#[derive(Default)]
struct Cache {
    owner: u64,
    chain: [u8; 32],
    marker: Vec<u8>,
    payments: Entries<u64>,
    messages: Entries<String>,
}

thread_local! {
    static LOCAL: RefCell<Option<Cache>> = RefCell::new(Some(Cache::default()));
    static READY: Signal = Signal::new();
}

// A single reader owns the cache across async calls. Concurrent detail pages
// and the pending list see its results before batching their own misses.
// Cancellation also releases waiting readers. No RefCell borrow crosses await.
pub(super) struct Details(Cache);

impl Drop for Details {
    fn drop(&mut self) {
        let cache = std::mem::take(&mut self.0);
        LOCAL.with(|slot| {
            slot.replace(Some(if cache.marker.is_empty() {
                Cache::default()
            } else {
                cache
            }))
        });
        READY.with(Signal::notify_all);
    }
}

impl Details {
    pub async fn acquire(user: AccountNumber) -> Result<Self> {
        let mut details = loop {
            if let Some(cache) = LOCAL.with(RefCell::take) {
                break Self(cache);
            }
            READY.with(Signal::wait).await;
        };
        let chain = confidential::request(user, 0)?.chain;
        let cache = &mut details.0;
        if cache.owner != user.value || cache.chain != chain {
            *cache = Cache {
                owner: user.value,
                chain,
                ..Default::default()
            };
        }
        // The plugin can outlive a Vault lock. Require a fresh app-scoped
        // Vault operation before returning even one cached field. The marker
        // is a constant with no user data. No lock notification is assumed.
        if cache.marker.is_empty() {
            cache.marker = host::app_seal(LABEL, MARKER.to_vec())
                .await
                .unwrap_or_default();
        } else if host::app_open(LABEL, cache.marker.clone())
            .await
            .as_deref()
            .ok()
            != Some(MARKER)
        {
            // No access, a different Vault, or an unsupported host. Fall
            // back to authenticated reads without retaining results.
            *cache = Cache {
                owner: user.value,
                chain,
                ..Default::default()
            };
        }
        memos::unchanged(user)?;
        Ok(details)
    }

    pub fn amount(&self, p: &Payment) -> Option<u64> {
        self.0.payments.get(&payment_key(self.0.owner, p))
    }

    pub fn remember(&mut self, p: &Payment, units: u64) {
        self.0.payments.put(payment_key(self.0.owner, p), units);
    }

    pub async fn messages(&mut self, boxes: Vec<memos::ToOpen>) -> BTreeMap<usize, String> {
        let mut results = BTreeMap::new();
        let mut pending = BTreeMap::<Fingerprint, Vec<usize>>::new();
        let mut misses = vec![];
        for item in boxes {
            let key = memo_key(&item);
            if let Some(text) = self.0.messages.get(&key) {
                results.insert(item.index, text);
            } else {
                let indices = pending.entry(key).or_default();
                indices.push(item.index);
                if indices.len() == 1 {
                    misses.push(item);
                }
            }
        }
        let mut opened = memos::open_all(misses).await;
        for (key, indices) in pending {
            if let Some(text) = opened.remove(&indices[0]) {
                for index in indices {
                    results.insert(index, text.clone());
                }
                self.0.messages.put(key, text);
            }
        }
        results
    }
}
