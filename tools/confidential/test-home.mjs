// PSIBASE_TESTS=/path/to/tests node tools/confidential/test-home.mjs 8797 --exercise-disposable
// Two independent Chromium profiles with fresh passkeys. All reads and writes
// use the public Home UI. Only the test fixture's welcome payments are spent.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const harness = process.env.PSIBASE_TESTS
assert(harness?.startsWith('/'), 'Set PSIBASE_TESTS to the absolute path of the shared tests directory')
const {readableName} = await import(join(harness,'names.mjs'))

assert.equal(process.argv[2], '8797', 'This test is for the local Nifty Psinet fixture')
assert(process.argv.includes('--exercise-disposable'), 'Creates two new test accounts and spends their welcome PSI')
process.env.PSIBASE_HOST = 'nifty.localhost'
process.env.PSIBASE_CA ||= join(process.env.HOME, '.psibase-dev-ca')
process.env.WALK_BROWSER = 'chromium'
process.env.LIB_WORD_SHIM = '0'
process.env.SHOTS = process.env.CT_SHOTS || join(tmpdir(), 'wallet-test')
const {person, HOME, root, originOf, browser, frameOf, signUpAtWww} =
    await import(join(harness,'home-walk/lib.mjs'))

const captured = new Set()
async function capture(p, name, focus = p.panel) {
    if (!process.env.CT_SHOTS || captured.has(name)) return
    captured.add(name)
    await focus.scrollIntoViewIfNeeded()
    await p.page.mouse.move(2, 2)
    await p.app.evaluate(() => document.fonts.ready.then(() => true))
    await p.page.screenshot({path:join(process.env.CT_SHOTS, name+'.png'),animations:'disabled'})
    await focus.screenshot({path:join(process.env.CT_SHOTS, name+'-detail.png'),animations:'disabled'})
}
const pass = text => console.log('PASS', text)
const button = (scope, name) => scope.getByRole('button', {name, exact:true})
const problems = []
const wallets = []
// Test arithmetic stays in whole units of 0.0001 PSI.
const decimal = units => (units/10000n).toString()+'.'+(units%10000n).toString().padStart(4,'0')
const welcome = 1000000n
const movedIn = 123456n
const sent = 56789n
const returned = 21357n
const canceled = 12345n

async function signup(prefix) {
    const p = await person({width:1360,height:900})
    wallets.push(p)
    p.name = readableName(prefix)
    p.page.on('pageerror', e => console.error('Page exception:',e.message.slice(0,200)))
    p.runner = 0
    p.context.setDefaultTimeout(30000)
    await p.context.route('**/*', request => {
        const u = new URL(request.request().url())
        const local = u.protocol === 'https:' && (u.host === root || u.host.endsWith('.'+root))
        return local ? request.continue() : request.abort()
    })
    p.context.on('response', response => {
        const u = new URL(response.url())
        const runner = u.origin === originOf('vault') && u.pathname === '/runner.html'
        if (runner && response.ok()) p.runner++
        if ((runner || u.origin === originOf('tokens')) && response.status() >= 400)
            problems.push('@'+p.name+' HTTP '+response.status()+' '+u.pathname)
    })
    await p.context.exposeBinding('ctStreamReplaced', () => problems.push('@'+p.name+' lost a live subscription'))
    await p.context.addInitScript(origin => {
        if (location.origin !== origin) return
        addEventListener('message', ({data}) => {
            const msg = data?.payload ?? data
            if (msg?.kind === 'live-end' && /newer subscription/i.test(msg.message))
                window.ctStreamReplaced()
        })
    }, originOf('tokens'))
    await signUpAtWww(p, p.name)
    pass('Signed up @'+p.name+' using a distinct Home profile')
    return p
}

async function wallet(p, reload = false) {
    const {page, name} = p
    if (reload) await page.reload({waitUntil:'domcontentloaded'})
    else await page.goto(HOME+'/@tokens/', {waitUntil:'domcontentloaded'})
    const ready = apps => page.waitForFunction(([who, apps]) => {
        const h = window.__home
        return h?.account === who && apps.includes(h.active) && h.slots[h.active]?.greeted === true
    }, [name, apps])
    await ready(['tokens','appstore'])
    if (await page.evaluate(() => window.__home.active === 'appstore')) {
        await page.getByRole('button', {name:/Add @tokens.*to Home/}).click()
        await ready(['tokens'])
    }
    p.app = frameOf(page, 'tokens')
    assert(p.app, 'The Tokens frame did not open')
    const content = p.app.getByTestId('page')
    await content.or(p.app.getByTestId('wallet-failed')).first().waitFor()
    assert(await content.isVisible(), 'The Tokens plugin did not load')
    if (p.token) await openToken(p)
}

async function openToken(p) {
    const row = p.app.locator('[data-testid="token-row"][data-token="'+p.token+'"]').first()
    await row.click()
    await p.app.getByTestId('token-title').filter({hasText:/^psi$/i}).waitFor()
    await p.app.getByTestId('token-balance').waitFor()
    p.panel = p.app.getByRole('region', {name:'Confidential balance', exact:true})
    await p.panel.waitFor()
    assert.equal(await p.panel.count(), 1)
    assert(await button(p.panel, 'Confidential balance Show').isVisible(), 'Panel must start hidden')
    assert.equal(await p.panel.getByTestId('confidential-amount').count(), 0)
    assert.equal(await payments(p).count(), 0)
}

async function fund(p) {
    await wallet(p)
    const activity = p.app.getByText('Activity', {exact:true}).first()
    await activity.click()
    const welcomeRow = p.app.getByTestId('waiting').filter({hasText:decimal(welcome)})
    const review = welcomeRow.getByTestId('review-token').filter({hasText:/Review psi/i})
    await review.waitFor()
    p.token = await welcomeRow.getAttribute('data-token')
    assert.match(p.token, /^[1-9][0-9]*$/)
    await review.click()
    await button(p.app, 'Accept this token').click()
    await p.app.getByTestId('accept-token').waitFor({state:'hidden'})
    await p.app.getByLabel('Details and settings', {exact:true}).click()
    const auto = p.app.locator('#token-auto-accept')
    if (await auto.getAttribute('aria-checked') !== 'true') await auto.click()
    await p.app.getByText(/goes straight into your balance/).waitFor()
    await activity.click()
    await button(welcomeRow, 'Accept').click()
    await welcomeRow.waitFor({state:'detached'})
    await openToken(p)
    await publicBalance(p, welcome)
    pass('@'+p.name+' claimed the welcome payment through Wallet')
}

async function expectInPanel(p, expected) {
    const alert = p.panel.getByRole('alert').first()
    await expected.or(alert).first().waitFor({timeout:90000})
    if (!await expected.isVisible())
        throw Error('Wallet for @'+p.name+' reported '+(await alert.innerText()).slice(0,220))
}
const receipt = (p, text) => expectInPanel(p, p.panel.getByRole('status').filter({hasText:text}))
const publicBalance = (p, amount) =>
    p.app.getByTestId('token-balance').filter({hasText:new RegExp('^'+decimal(amount).replace('.', '\\.')+'$')}).waitFor()
const privateBalance = (p, amount) =>
    expectInPanel(p, p.panel.getByTestId('confidential-amount').filter({hasText:new RegExp('^'+decimal(amount).replace('.', '\\.')+' psi$')}))
const groups = p => p.app.getByTestId('balance-groups')
const payments = p => groups(p).getByTestId('private-payment')
const queue = (p, label, other) => {
    const group = label === 'From' ? 'held-for-you' : 'held-by-you'
    return groups(p).locator('[data-testid="group"][data-group="'+group+'"]')
        .getByTestId('private-payment').filter({hasText:label+' @'+other.name})
}

async function balances(p, amount, hidden) {
    await Promise.all([publicBalance(p,amount), privateBalance(p,hidden)])
}
async function clearQueue(p) {
    await payments(p).first().waitFor({state:'detached'})
    assert.equal(await payments(p).count(), 0)
}
async function pending(p, label, other, amount) {
    const row = queue(p,label,other)
    await expectInPanel(p,row.getByText(decimal(amount), {exact:true}))
    assert.equal(await payments(p).count(), 1)
    return row
}
async function show(p, register = false) {
    await button(p.panel, 'Confidential balance Show').click()
    if (register) {
        const enable = button(p.panel,'Enable confidential transfers')
        await expectInPanel(p, enable)
        await capture(p,'01-enable')
        await enable.click()
        await receipt(p,'Confidential transfers are on.')
    }
    await expectInPanel(p, p.panel.getByTestId('confidential-amount'))
    if (register) {
        await balances(p,welcome,0n)
        await clearQueue(p)
        pass('@'+p.name+' enabled confidential PSI')
    }
}

const withContacts = process.argv.includes('--with-contacts')

async function receiveAddress(payer, payee) {
    let received
    for (const action of ['Receive','Request']) {
        await payee.app.getByTestId('actions').getByRole('link',{name:action,exact:true}).click()
        await payee.app.locator('#'+action.toLowerCase()+'-private').click()
        const address = await payee.app.getByTestId('private-address').innerText()
        assert.equal(address,'private:'+payee.name)
        const link = new URL(await payee.app.getByTestId('private-link').getAttribute('href'))
        assert.equal(link.origin, new URL(HOME).origin)
        assert.equal(link.pathname,'/@tokens/send')
        assert.deepEqual([...link.searchParams], [['to',address],['token',payee.token]])
        assert.equal(await payee.app.locator('#request-amount,#request-memo').count(),0)
        if (received) assert.equal(received,link.href)
        received = link.href
        await capture(payee,'13-address',payee.app.getByTestId('private-link'))
        await openToken(payee)
    }
    await show(payee)
    pass('Receive and Request shared the same private address and token without an amount or memo')
    await payer.page.goto(received, {waitUntil:'domcontentloaded'})
    await payer.page.waitForFunction(() => window.__home?.active === 'tokens' && window.__home.slots.tokens?.greeted)
    payer.app = frameOf(payer.page,'tokens')
    const confirm = button(payer.app,'Use confidential balance')
    await confirm.waitFor()
    assert.equal(await payer.app.locator('#send-amount').count(),0)
    await confirm.click()
    const source = payer.app.locator('#send-source')
    assert.equal(await source.inputValue(),'confidential')
    assert(await source.isDisabled())
    assert.equal(await payer.app.locator('#send-to').inputValue(),'private:'+payee.name)
    assert(!(await payer.app.locator('#send-to').isEditable()))
    assert.equal(await payer.app.locator('#send-amount').inputValue(),'')
    assert(await button(payer.app,'Private Send').isDisabled())
    assert.equal(await button(payer.app,'Send').count(),0)
    pass('The private link opened in Home, waited for consent and locked the sender to a private payment')
    await openToken(payer)
    await show(payer)
}

async function addContact(p, other) {
    const page = p.page
    await page.goto(HOME+'/@contacts/', {waitUntil:'domcontentloaded'})
    await page.waitForFunction(() => {
        const h = window.__home
        return ['contacts','appstore'].includes(h?.active) && h.slots[h.active]?.greeted
    })
    if (await page.evaluate(() => window.__home.active === 'appstore')) {
        await page.getByRole('button', {name:/Add @contacts.*to Home/}).click()
        await page.waitForFunction(() => window.__home.active === 'contacts' && window.__home.slots.contacts?.greeted)
    }
    const app = frameOf(page,'contacts')
    await button(app,'Add a contact').click()
    const form = app.getByTestId('add-form')
    await form.getByLabel('Account',{exact:true}).fill(other.name)
    await form.getByLabel('Nickname',{exact:true}).fill('Studio partner')
    await button(form,'Add').click()
    await form.waitFor({state:'detached'})
    await wallet(p)
    await show(p)
}

async function chooseContact(p, other) {
    await p.app.locator('#send-contact').click()
    const frame = p.page.locator('iframe[src^="'+originOf('contacts')+'/approve.html"]')
    const choices = frame.contentFrame()
    const choice = choices.locator('button.choice[data-account="'+other.name+'"]')
    const contact = choice.filter({hasText:'Studio partner'})
    await contact.waitFor()
    await capture(p,'12-contacts',frame)
    await contact.click()
    await p.app.getByTestId('send-recipient').filter({hasText:'@'+other.name}).waitFor()
    assert.equal(await p.app.locator('#send-to').inputValue(),other.name)
    pass('Picked the recipient from Contacts by nickname and verified the account preview')
}

const privateMessage = 'Studio supplies'
const publicMessage = 'Gallery opening'
const depositMemo = 'Travel budget'
const sharedMessage = 'Thanks for lunch'
const rowOf = (p, kind) => p.app.locator('li[data-activity="'+kind+'"]')

async function move(p, label, amount, other, {memo='', publish=false, pastePrivate=false, contact=false}={}) {
    await p.app.getByTestId('actions').getByRole('link',{name:'Send',exact:true}).click()
    const form = p.app.locator('form').filter({has:p.app.locator('#send-amount')})
    const source = form.locator('#send-source')
    const to = form.locator('#send-to')
    const confidential = label === 'Private Send' || label === 'Move out'
    const target = label === 'Private Send' || label === 'Move in'
    assert.equal(await source.inputValue(),'public')
    assert(await to.isEditable())
    if (confidential && !pastePrivate) await source.selectOption('confidential')
    if (other) {
        await form.locator('#send-contact').waitFor()
        if (pastePrivate) {
            // Insert the entire address at once without using the system clipboard.
            const address = 'private:'+other.name
            await to.fill('')
            await to.focus()
            await p.page.keyboard.insertText(address)
            await to.blur()
            assert.equal(await to.inputValue(),address)
            assert.equal(await source.inputValue(),'confidential')
            assert(await source.isDisabled() || !(await source.locator('option[value="public"]:enabled').count()),
                'The private destination must prevent a public send')
            pass('Pasting a private address selected the confidential balance and locked out public transfers')
        } else if (contact) await chooseContact(p,other)
        else {
            await to.fill(other.name)
            await to.blur()
        }
        const preview = form.getByTestId('send-recipient')
        await preview.getByText('@'+other.name,{exact:true}).waitFor()
        assert(!(await preview.innerText()).includes('private:'))
    } else {
        await form.locator('#send-self').click()
        assert.equal(await to.inputValue(),p.name)
        assert(await to.isEditable())
    }
    assert.equal(await source.inputValue(),confidential ? 'confidential' : 'public')
    assert.equal(await form.locator('#send-destination').getAttribute('data-confidential'),String(target))
    const input = form.locator('#send-amount')
    if (label === 'Move out') {
        await button(form,'Max').click()
        assert.equal(await input.inputValue(),decimal(amount))
    } else await input.fill(decimal(amount))
    const visibility = form.getByRole('group', {name:'Memo visibility'})
    const encrypted = visibility.getByRole('radio', {name:'Encrypted'})
    const unencrypted = visibility.getByRole('radio', {name:'Public'})
    assert(await encrypted.isChecked())
    assert(!(await unencrypted.isChecked()))
    if (memo) await form.locator('#send-memo').fill(memo)
    if (publish) {
        await visibility.getByText('Public', {exact:true}).click()
        await form.getByText('The host and receiver can read this memo.', {exact:true}).waitFor()
    }
    assert.equal(await unencrypted.isChecked(),publish)
    assert.equal(await encrypted.isChecked(),!publish)
    const ack = form.locator('#send-require-ack')
    if (label === 'Send') assert.equal(await ack.getAttribute('aria-checked'),'false')
    else {
        assert.equal(await ack.count(),0)
        if (label === 'Private Send') await form.getByText('You can cancel until the recipient accepts.',{exact:true}).waitFor()
    }
    if (publish) {
        await capture(p,'14-public-memo',form)
        pass('Public memo required explicit selection. The visibility control started encrypted.')
    }
    const submit = button(form,label)
    await capture(p, {'Move in':'02-deposit','Private Send':'04-send','Move out':'09-withdraw','Send':'11-public'}[label], form)
    await submit.click()
    await p.panel.or(form.getByRole('alert')).first().waitFor({timeout:90000})
    if (!await p.panel.isVisible()) throw Error((await form.getByRole('alert').first().innerText()).slice(0,180))
    await show(p)
    if (other && label==='Private Send') await pending(p,'To',other,amount)
}

async function details(p, kind, memo, amount) {
    const row = rowOf(p,kind)
    if (memo) await row.getByTestId('memo').filter({hasText:memo}).waitFor()
    if (amount) await row.filter({hasText:decimal(amount)}).waitFor()
    return row
}

async function toggleHistory(p, activity = false) {
    const history = p.app.getByTestId('history')
    await history.getByTestId('private-history').scrollIntoViewIfNeeded()
    const probe = await history.evaluateHandle((list,{credit,amount,memo}) => {
        const panel = list.parentElement
        const accepted = list.querySelector('li[data-activity="private-accepted"]')
        const payments = [...list.querySelectorAll('li[data-activity]:not([data-activity^="private-"])')]
            .filter(row => row.textContent.includes(credit))
        if (!accepted || !payments.length) throw Error('Expected the welcome payment and accepted private transfer')
        const tracked = [list,accepted,...payments]
        const positions = tracked.map(el => el.getBoundingClientRect().y - list.getBoundingClientRect().y)
        const button = list.querySelector('[data-testid="private-history"]')
        const top = button.getBoundingClientRect().top
        const errors = new Set()
        // Observe the containing panel so even brief replacements between clicks are caught.
        const observer = new MutationObserver(records => {
            for (const record of records) {
                for (const node of record.removedNodes)
                    if (tracked.some(item => node.contains(item))) errors.add('History or a payment row was removed')
                for (const node of record.addedNodes) {
                    if (node.matches?.('[data-slot="skeleton"]') || node.querySelector?.('[data-slot="skeleton"]'))
                        errors.add('History showed a loading skeleton')
                    if (node.textContent.includes('Nothing has happened here yet')) errors.add('Empty history appeared')
                }
            }
            if (list.querySelector('[data-testid="private-history"]')?.getAttribute('aria-pressed') === 'false'
                && (accepted.textContent.includes(amount) || accepted.textContent.includes(memo)))
                errors.add('Private details survived Hide')
        })
        observer.observe(panel,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-pressed']})
        return {
            check(revealed) {
                if (!list.isConnected || !tracked.every(item => list.contains(item) && item.getClientRects().length))
                    errors.add('Original history and payment rows must remain visible')
                if (!payments.every(row => row.textContent.includes(credit))) errors.add('Public amount disappeared')
                if (!accepted.querySelector('[data-testid="payment-status"]')?.textContent.includes('Accepted'))
                    errors.add('Settlement status disappeared')
                if ([amount,memo].some(text => accepted.textContent.includes(text) !== revealed))
                    errors.add('Incorrect visibility of the private amount or memo')
                if (tracked.some((el,i) => Math.abs(el.getBoundingClientRect().y - list.getBoundingClientRect().y - positions[i]) > 1))
                    errors.add('History rows shifted when privacy changed')
                if (Math.abs(button.getBoundingClientRect().top - top) > 1)
                    errors.add('History moved while privacy changed')
                return [...errors]
            },
            stop() { observer.disconnect() },
        }
    },{credit:decimal(welcome),amount:decimal(sent),memo:privateMessage})
    try {
        await button(history,'Hide private details').click()
        // No retry here. Hiding must not wait for a new LiveQuery result.
        assert.deepEqual(await probe.evaluate(state => state.check(false)),[])
        // The activity switch only changes history. It cannot move the
        // separately opened balance or its pending rows above this list.
        if (!activity) assert.equal(await p.panel.getByTestId('confidential-amount').count(),1)
        await button(history,'Show private details').click()
        await details(p,'private-accepted',privateMessage,sent)
        if (!activity) await privateBalance(p,sent)
        assert.deepEqual(await probe.evaluate(state => state.check(true)),[])
    } finally {
        await probe.evaluate(state => state.stop())
        await probe.dispose()
    }
    if (activity) return
    await button(p.panel,'Confidential balance Hide').click()
    await button(history,'Show private details').click()
    await details(p,'private-accepted',privateMessage,sent)
    assert.equal(await p.panel.getByTestId('confidential-amount').count(),0)
    assert(await button(p.panel,'Confidential balance Show').isVisible())
    await show(p)
    pass('Hide immediately removed the private amount and memo. Show restored both without replacing history or payment rows.')
}

// Count Supervisor requests at the Vault frame. Only operation names cross
// into the harness. Never inspect arguments, records, keys, or replies.
async function countActivityRequests(p) {
    const counts = {reads:0,memoOpens:0}
    const vault = originOf('vault')+'/frame.html'
    await p.page.exposeBinding('ctCountRequest', ({frame}, kind) => {
        if (frame.url() === vault && (kind === 'reads' || kind === 'memoOpens')) counts[kind]++
    })
    await p.page.addInitScript(({vault,supervisor}) => {
        if (location.href !== vault) return
        addEventListener('message', ({origin,source,data}) => {
            if (origin !== supervisor || source !== parent || data?.type !== 'vault-request') return
            const request = data.request
            if (request?.app !== 'tokens') return
            if (request.op === 'ks/sealed-run' && request.method === 'read') window.ctCountRequest('reads')
            if (request.op === 'ks/app-decap') window.ctCountRequest('memoOpens')
        })
    },{vault,supervisor:originOf('supervisor')})
    // Reset the client session. Use all-token Activity to isolate the history
    // read from balance reads, which share the same sealed module method.
    await wallet(p,true)
    return counts
}

async function checkActivity(p) {
    const original = p.page.viewportSize()
    const counts = await countActivityRequests(p)
    await p.app.getByText('Activity',{exact:true}).first().click()
    const history = p.app.getByTestId('history')
    await button(history,'Show private details').waitFor()
    assert.deepEqual(counts,{reads:0,memoOpens:0},'Hidden Activity must not open private details')
    await button(history, 'Show private details').click()
    const row = await details(p,'private-accepted',privateMessage,sent)
    const first = {...counts}
    assert(first.reads > 0 && first.memoOpens > 0,'Cold Activity must exercise both Vault counters')
    await p.page.setViewportSize({width:390,height:844})
    await p.app.getByTestId('tabbar').and(p.app.locator('nav.fixed')).waitFor()
    await history.getByTestId('private-history').scrollIntoViewIfNeeded()
    await capture(p,'15-activity',row)
    assert(await row.getByTestId('memo').evaluate(el => el.clientWidth >= el.scrollWidth),
        'A short receiver memo should fit on the phone without truncation')
    await toggleHistory(p,true)
    const repeat = {reads:counts.reads-first.reads,memoOpens:counts.memoOpens-first.memoOpens}
    console.log('Activity Vault request counts',{first,repeat})
    assert.deepEqual(repeat,{reads:0,memoOpens:0},'Reopening unchanged Activity should reuse the first decryption')
    await button(history, 'Hide private details').click()
    for (let i = 0; i < 3; i++) {
        await button(history, 'Show private details').click()
        await button(history, 'Hide private details').click()
    }
    await button(history,'Show private details').click()
    await details(p,'private-accepted',privateMessage,sent)
    await p.page.setViewportSize(original)
    await p.app.getByTestId('tabbar').and(p.app.locator('nav.fixed')).waitFor({state:'detached'})
    await openToken(p)
    await show(p)
    pass('Phone-width Activity retained the same public and private rows through disclosure and recovered after rapid toggles.')
}

async function note(p, original, next) {
    const row = await details(p,'private-accepted',privateMessage,sent)
    await row.getByTestId('transfer-note').click()
    const input = row.getByTestId('transfer-note-text')
    assert.equal(await input.inputValue(),original)
    if (next===undefined) await row.getByTestId('transfer-note-cancel').click()
    else {
        await input.fill(next)
        await capture(p,'10-note',row)
        await row.getByTestId('transfer-note-save').click()
    }
    await input.waitFor({state:'detached'})
}

async function settle(p, row, label) {
    await button(row,label).click()
    await receipt(p,{
        Accept:'Added to your confidential balance.',
        Decline:'Payment declined.',
        Reclaim:'Returned to your confidential balance.',
        'Cancel payment':'Payment canceled.',
    }[label])
    await clearQueue(p)
}

async function reopen(p, visible, hidden) {
    await wallet(p,true)
    await publicBalance(p,visible)
    await show(p)
    await privateBalance(p,hidden)
    await clearQueue(p)
}

let stage = 'signup and funding'
try {
    const a = await signup('pay')
    await fund(a)
    stage = 'registering sender'
    await show(a,true)
    const b = await signup('get')
    await fund(b)
    assert.notEqual(a.name,b.name)
    assert.equal(a.token,b.token)
    pass('Opened PSI in both wallets at /@tokens/token/'+a.token)
    stage = 'registering recipient'
    await show(b,true)
    stage = 'checking Receive and Request and opening the private link in another wallet'
    await receiveAddress(a,b)
    if (withContacts) {
        stage = 'adding a recipient to the disposable wallet’s own Contacts'
        await addContact(a,b)
    }
    stage = 'moving into the confidential balance'
    await move(a,'Move in',movedIn,null,{memo:depositMemo})
    const aPublic = welcome-movedIn
    const aRemaining = movedIn-sent
    await balances(a,aPublic,movedIn)
    await details(a,'private-deposit',depositMemo,movedIn)
    await button(a.panel,'Confidential balance Hide').click()
    assert.equal(await a.panel.getByTestId('confidential-amount').count(),0)
    await show(a)
    await balances(a,aPublic,movedIn)
    assert.equal(await a.panel.getByText('Moved to your confidential balance.', {exact:true}).count(),0)
    await capture(a,'03-balance',groups(a))
    pass('Moved in and verified that Hide removes the amount until reopened')

    stage = 'sending to a disconnected recipient'
    await b.page.goto('about:blank')
    await b.context.setOffline(true)
    try {
        await move(a,'Private Send',sent,b,{memo:privateMessage,contact:withContacts})
        await balances(a,aPublic,aRemaining)
    } finally {
        await b.context.setOffline(false)
    }
    pass('Sent confidential PSI while the recipient was offline')

    stage = 'opening and accepting the offline payment'
    await wallet(b)
    await show(b)
    const first = await pending(b,'From',a,sent)
    await balances(b,welcome,0n)
    await capture(a,'05-sent',groups(a))
    await capture(b,'06-receive',groups(b))
    await button(b.panel,'Confidential balance Hide').click()
    await clearQueue(b)
    await show(b)
    await pending(b,'From',a,sent)
    await settle(b,first,'Accept')
    await balances(b,welcome,sent)
    await clearQueue(a)
    await balances(a,aPublic,aRemaining)
    for (const p of [a,b]) await details(p,'private-accepted',privateMessage,sent)
    await capture(b,'07-accepted',rowOf(b,'private-accepted'))
    stage = 'toggling private details in recipient history without replacing rows'
    await toggleHistory(b)
    stage = 'checking phone-width Activity'
    await checkActivity(b)
    stage = 'adding an annotation and checking recipient isolation'
    await note(a,'','File with December expenses')
    await note(b,'')
    pass('Private amounts and sender memos display on both sides. A personal note stays with its author.')
    pass('Recipient accepted the waiting payment and sender updated live')

    stage = 'declining and reclaiming'
    await move(a,'Private Send',returned,b,{pastePrivate:true})
    await balances(a,aPublic,aRemaining-returned)
    await settle(b, await pending(b,'From',a,returned), 'Decline')
    await balances(b,welcome,sent)
    const claim = await pending(a,'Returned by',b,returned)
    await balances(a,aPublic,aRemaining-returned)
    await capture(a,'08-reclaim',groups(a))
    await settle(a,claim,'Reclaim')
    await balances(a,aPublic,aRemaining)
    pass('Declined payment was reclaimable once and restored the sender balance')

    stage = 'canceling an outstanding payment'
    await move(a,'Private Send',canceled,b,{memo:publicMessage,publish:true})
    await balances(a,aPublic,aRemaining-canceled)
    await pending(b,'From',a,canceled)
    await settle(a,queue(a,'To',b),'Cancel payment')
    await clearQueue(b)
    await balances(b,welcome,sent)
    await balances(a,aPublic,aRemaining)
    await details(a,'private-canceled',publicMessage)
    await details(a,'private-reclaimed')
    pass('Sender cancellation removed the waiting payment on both screens')

    stage = 'reloading both wallets'
    await reopen(a,aPublic,aRemaining)
    await reopen(b,welcome,sent)
    await note(a,'File with December expenses','Project materials')
    await note(a,'Project materials','')
    await note(a,'')
    pass('After reload, opened, edited and removed a private note without replacing the sender memo')
    assert(a.runner > 0 && b.runner > 0, 'Both browsers should invoke the Vault runner')
    pass('Both Vault sessions opened the correct balance after a reload')

    stage = 'moving out and reconciling'
    await move(a,'Move out',aRemaining)
    await balances(a,welcome-sent,0n)
    await move(b,'Move out',sent)
    await balances(b,welcome+sent,0n)
    await reopen(a,welcome-sent,0n)
    await reopen(b,welcome+sent,0n)
    stage = 'sending public tokens with a private memo'
    const extra = 11111n
    await move(a,'Send',extra,b,{memo:sharedMessage})
    await balances(a,welcome-sent-extra,0n)
    await balances(b,welcome+sent+extra,0n)
    for (const p of [a,b]) await p.app.getByTestId('memo').filter({hasText:sharedMessage}).waitFor()
    await reopen(a,welcome-sent-extra,0n)
    await reopen(b,welcome+sent+extra,0n)
    for (const p of [a,b]) await p.app.getByTestId('memo').filter({hasText:sharedMessage}).waitFor()
    pass('Ordinary Send and Private Send share a form and both decrypt the sender memo for both parties')
    const total = (await Promise.all([a,b].map(p=>p.app.getByTestId('token-balance').innerText())))
        .reduce((sum,amount)=>sum+BigInt(amount.replace(/[,.]/g,'')),0n)
    assert.equal(total,2n*welcome)
    assert.deepEqual(problems,[])
    pass('Moved all funds out, zero private balances and no open payments. Both welcome payments reconcile after reload.')
} catch (e) {
    console.error('FAILED while '+stage)
    for (const p of wallets) if (p.app && !p.app.isDetached()) {
        const errors = await p.app.locator('[role=alert], .text-destructive').allTextContents().catch(()=>[])
        console.error('UI diagnostics',p.name,errors.map(e=>e.slice(0,140)))
        if(process.env.CT_SHOTS) await p.page.screenshot({path:join(process.env.CT_SHOTS,'failed-'+p.name+'.png')}).catch(()=>{})
    }
    if (problems.length) console.error(problems)
    throw e
} finally {
    await browser.close()
}
