use crate::{
    api, draw, host, pcp::live, plugin, redraw, say, with, working, Act, Key, Mode, Wallet,
};
use ratatui::{
    layout::Rect,
    style::{Modifier, Style, Stylize},
    text::{Line, Span},
    widgets::{Clear, Paragraph},
    Frame,
};

pub(super) fn available(token: &api::TokenInfo) -> bool {
    token.cancelled == 0
        && token.unrecallable
        && token.unfreezable
        && token.uncancellable
        && !token.issuer_sees_all
        && token.may_proxy == 0
}

psio_pql_macros::pql_query! {
    mod balance,
    schema = "../tokens-client-api/schema.bin",
    query = "query($token: Int!) {
        user
        confidential(token: $token) {
            enabled amount
            incoming { id other amount valid }
            outgoing { id other amount valid }
            returns { id other amount valid }
        }
    }",
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Queue {
    Incoming,
    Outgoing,
    Returned,
}

struct Row {
    queue: Queue,
    id: u64,
    account: String,
    amount: Option<String>,
}

pub(super) enum Intent {
    Enable,
    Send(String, String),
    Deposit(String),
    Withdraw(String),
    Accept(u64),
    Decline(u64),
    Cancel(u64),
    Reclaim(u64),
}

pub(super) enum Edit {
    Enable,
    Recipient(String),
    Amount { action: Move, amount: String },
}

pub(super) enum Move {
    Send(String),
    Deposit,
    Withdraw,
}

#[derive(Default)]
struct Funds {
    enabled: bool,
    amount: String,
    rows: Vec<Row>,
}

impl From<balance::DataConfidential> for Funds {
    fn from(value: balance::DataConfidential) -> Self {
        let mut rows = vec![];
        macro_rules! add {
            ($queue:ident, $payments:expr) => {
                for item in $payments {
                    rows.push(Row {
                        queue: Queue::$queue,
                        id: item.id,
                        account: item.other,
                        amount: item.valid.then_some(item.amount),
                    });
                }
            };
        }
        add!(Incoming, value.incoming);
        add!(Outgoing, value.outgoing);
        add!(Returned, value.returns);
        Self {
            rows,
            amount: value.amount,
            enabled: value.enabled,
        }
    }
}

pub struct Panel {
    pub(super) token: api::TokenInfo,
    pub(super) edit: Option<Edit>,
    funds: Option<Funds>,
    failed: bool,
    selected: Option<u64>,
    _watch: Option<live::Watch>,
}

impl Panel {
    pub(super) fn open(token: api::TokenInfo) -> Self {
        let id = token.id;
        let request = balance::Variables { token: id }.request();
        let watch = request.ok().map(|query| {
            live::watch(&host::service(), query, move |item| {
                let answer = item
                    .ok()
                    .and_then(|live| match balance::read(&live.answer).ok()? {
                        balance::Answer::Data {
                            data: Some(data),
                            errors,
                        } if errors.is_empty()
                            && data.user.as_ref().is_some_and(|user| {
                                !user.is_empty() && api::same_account(user, host::user())
                            }) =>
                        {
                            data.confidential.flatten().map(Funds::from)
                        }
                        _ => None,
                    });
                with(|w| {
                    if let Mode::Confidential(panel) = &mut w.mode {
                        if panel.token.id == id {
                            if answer.is_none() {
                                panel.edit = None;
                            }
                            if panel.funds.is_none() {
                                panel.selected = answer
                                    .as_ref()
                                    .and_then(|f| f.rows.first().map(|row| row.id));
                            }
                            panel.failed = answer.is_none();
                            panel.funds = answer;
                        }
                    }
                });
                redraw();
            })
        });
        Self {
            token,
            failed: watch.is_none(),
            _watch: watch,
            edit: None,
            funds: None,
            selected: None,
        }
    }

    pub(super) fn hint(&self) -> &'static str {
        if self.edit.is_some() {
            "Enter continue   Esc cancel"
        } else {
            "Esc hide   ↑↓ payment   s send   i move in   o move out"
        }
    }

    fn index(&self, rows: &[Row]) -> Option<usize> {
        rows.iter().position(|row| self.selected == Some(row.id))
    }

    pub(super) fn key(&mut self, key: &Key, busy: bool) -> Act {
        let Some(funds) = &self.funds else {
            return Act::Nothing;
        };
        if busy {
            return Act::Nothing;
        }
        let token = self.token.id;
        let code = key.code.as_str();
        if let Some(edit) = &mut self.edit {
            return match (code, edit) {
                ("Esc", _) => {
                    self.edit = None;
                    Act::Nothing
                }
                ("Enter", Edit::Enable) => {
                    self.edit = None;
                    Act::Private(token, Intent::Enable)
                }
                ("Enter" | "Tab", Edit::Recipient(to)) if !to.trim().is_empty() => {
                    self.edit = Some(Edit::Amount {
                        action: Move::Send(to.trim().to_string()),
                        amount: String::new(),
                    });
                    Act::Nothing
                }
                ("Enter", Edit::Amount { action, amount }) if !amount.trim().is_empty() => {
                    let amount = amount.trim().to_string();
                    let intent = match action {
                        Move::Send(to) => Intent::Send(to.clone(), amount),
                        Move::Deposit => Intent::Deposit(amount),
                        Move::Withdraw => Intent::Withdraw(amount),
                    };
                    self.edit = None;
                    Act::Private(token, intent)
                }
                (_, Edit::Amount { amount: text, .. } | Edit::Recipient(text)) => {
                    if text.len() < 64 || code == "Backspace" {
                        Wallet::typed(text, key);
                    }
                    Act::Nothing
                }
                _ => Act::Nothing,
            };
        }
        if !funds.enabled {
            if code == "e" {
                self.edit = Some(Edit::Enable);
            }
            return Act::Nothing;
        }
        let index = self.index(&funds.rows);
        match code {
            "s" => self.edit = Some(Edit::Recipient(String::new())),
            "i" | "o" => {
                self.edit = Some(Edit::Amount {
                    action: if code == "i" {
                        Move::Deposit
                    } else {
                        Move::Withdraw
                    },
                    amount: String::new(),
                })
            }
            "Up" | "Down" => {
                let next = match (index, code) {
                    (Some(i), "Up") => i.saturating_sub(1),
                    (Some(i), _) => (i + 1).min(funds.rows.len() - 1),
                    _ => 0,
                };
                self.selected = funds.rows.get(next).map(|row| row.id);
            }
            _ => {
                let Some(index) = index else {
                    return Act::Nothing;
                };
                let row = &funds.rows[index];
                let intent = match (code, row.queue, row.amount.is_some()) {
                    ("a", Queue::Incoming, true) => Intent::Accept(row.id),
                    ("d", Queue::Incoming, _) => Intent::Decline(row.id),
                    ("c", Queue::Outgoing, true) => Intent::Cancel(row.id),
                    ("r", Queue::Returned, true) => Intent::Reclaim(row.id),
                    _ => return Act::Nothing,
                };
                return Act::Private(token, intent);
            }
        }
        Act::Nothing
    }

    pub(super) fn draw(&self, frame: &mut Frame, area: Rect) {
        frame.render_widget(Clear, area);
        let mut lines = vec![
            Line::from(format!("  Confidential · {}    Esc hide", self.token.label)).bold(),
            Line::from("  Accounts are public. Confidential transfers cost more fuel."),
        ];
        match &self.funds {
            None if self.failed => lines.push(Line::from(
                "  Couldn’t open this balance. Press Esc and reopen to try again.",
            )),
            None => lines.push(Line::from("  Opening…")),
            Some(funds) if !funds.enabled => {
                lines.push(Line::from("  e Enable confidential transfers"))
            }
            Some(funds) => {
                lines.push(Line::from(format!("  Available   {}", funds.amount)).bold());
                lines.push(Line::from("  s Send privately    i Move in    o Move out"));
                if self.edit.is_none() {
                    let selected = self.index(&funds.rows);
                    let visible = (area.height as usize).saturating_sub(lines.len());
                    let first = (selected.unwrap_or(0) + 1).saturating_sub(visible);
                    for (index, row) in funds.rows.iter().enumerate().skip(first).take(visible) {
                        let (label, actions) = match (row.queue, row.amount.is_some()) {
                            (Queue::Incoming, true) => ("From", "a accept   d decline"),
                            (Queue::Incoming, false) => ("From", "d decline"),
                            (Queue::Outgoing, true) => ("To", "c cancel"),
                            (Queue::Outgoing, false) => ("To", ""),
                            (Queue::Returned, true) => ("Returned by", "r reclaim"),
                            (Queue::Returned, false) => ("Returned by", ""),
                        };
                        let mut line = Line::from(vec![
                            Span::raw(format!("  {label} ")),
                            draw::name(&row.account),
                            Span::raw(format!(
                                "   {}",
                                row.amount.as_deref().unwrap_or("Unverified")
                            )),
                        ]);
                        if Some(index) == selected {
                            line.push_span(format!("   {actions}"));
                            line = line.style(Style::new().add_modifier(Modifier::REVERSED));
                        }
                        lines.push(line);
                    }
                }
            }
        }
        match &self.edit {
            Some(Edit::Enable) => lines.push(Line::from(
                "  Enter to register your receive key. Esc cancels.",
            )),
            Some(Edit::Recipient(to)) => {
                lines.push(Line::from(format!("  Recipient account   {to}▏")))
            }
            Some(Edit::Amount { action, amount }) => {
                match action {
                    Move::Send(to) => lines.push(Line::from(vec![
                        Span::raw("  Send privately to "),
                        draw::name(to),
                    ])),
                    Move::Deposit => {
                        lines.push(Line::from("  Move in · this amount will be public"))
                    }
                    Move::Withdraw => {
                        lines.push(Line::from("  Move out · this amount will be public"))
                    }
                }
                lines.push(Line::from(format!(
                    "  Amount   {amount}▏   Enter to confirm"
                )));
            }
            None => (),
        }
        frame.render_widget(Paragraph::new(lines), area);
    }
}

pub(super) async fn run(token: u32, intent: Intent) {
    working().await;
    let result = match intent {
        Intent::Enable => plugin().ct_enable(token).await,
        Intent::Deposit(amount) => plugin().ct_deposit(token, amount, String::new(), false).await,
        Intent::Withdraw(amount) => plugin().ct_withdraw(token, amount, String::new(), false).await,
        Intent::Send(to, amount) => plugin().ct_send(token, to, amount, String::new(), false).await,
        Intent::Accept(id) => plugin().ct_accept(token, id).await,
        Intent::Decline(id) => plugin().ct_decline(token, id).await,
        Intent::Cancel(id) => plugin().ct_cancel(token, id).await,
        Intent::Reclaim(id) => plugin().ct_reclaim(token, id).await,
    };
    say(&result.map(|_| "Confirmed.".to_string()).map_err(|_| {
        crate::pcp::Error::new(
            "Couldn’t confirm. Check your balance and payments before trying again.",
        )
    }));
}
