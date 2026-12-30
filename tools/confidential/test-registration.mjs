// PSIBASE_TESTS=/absolute/path/to/tests node tools/confidential/test-registration.mjs 8797 --exercise-disposable [--missing-module]
// Use a fresh Home test profile and its own virtual passkey. The only wallet
// writes accept the PSI terms and register a receiving key. Never claim or move PSI.
import assert from 'node:assert/strict'
import {isAbsolute, join} from 'node:path'
import {tmpdir} from 'node:os'

const tests = process.env.PSIBASE_TESTS ?? ''
assert(isAbsolute(tests), 'Set PSIBASE_TESTS to the shared Home test directory')
assert.equal(process.argv[2], '8797', 'For the local Nifty Psinet fixture only')
assert(process.argv.includes('--exercise-disposable'), 'Creates a disposable test account and registers a wallet key')
const missing = process.argv.includes('--missing-module')
process.env.PSIBASE_HOST = 'nifty.localhost'
process.env.PSIBASE_CA ||= join(process.env.HOME, '.psibase-dev-ca')
process.env.WALK_BROWSER = 'chromium'
process.env.LIB_WORD_SHIM = '0'
process.env.SHOTS = join(tmpdir(), 'wallet-test')
const {readableName} = await import(join(tests, 'names.mjs'))
const {person, HOME, root, originOf, browser, frameOf, signUpAtWww} =
    await import(join(tests, 'home-walk/lib.mjs'))

const name = readableName('reg')
const pass = message => console.log('PASS', message)
const button = (scope, label) => scope.getByRole('button', {name: label, exact: true})
const origin = originOf('tokens')
const runner = originOf('vault') + '/runner.html'
let blocked = 0
let sealed = 0
let runners = 0
let blockModule = false
let testFrame = false
let stage = 'creating a fresh Home account'
const problems = []

async function monitor(context) {
    context.setDefaultTimeout(30000)
    await context.route('**/*', route => {
        const u = new URL(route.request().url())
        if (u.protocol !== 'https:' || !(u.host === root || u.host.endsWith('.' + root))) return route.abort()
        // Playwright cannot route requests made by Chromium SharedWorkers.
        // For the fault case only, select Supervisor's built-in frame test
        // host via a redirect confined to this disposable browser context.
        if (testFrame && u.origin === originOf('supervisor') && u.pathname === '/host.html' && !u.searchParams.has('host')) {
            u.searchParams.set('host', 'frame')
            return route.fulfill({status: 302, headers: {location: u.href}})
        }
        if (u.origin === origin && /^\/client\/sealed\/[^/]+\.wasm$/.test(u.pathname)) {
            if (blockModule) {
                blocked++
                return route.fulfill({status: 404, headers: {'access-control-allow-origin': originOf('supervisor')}})
            }
            sealed++
        }
        return route.continue()
    })
    context.on('response', response => {
        const u = new URL(response.url())
        if (u.origin + u.pathname === runner && response.ok()) runners++
    })
    // Listen only for a subscription ending unexpectedly, never log its data.
    await context.exposeBinding('registrationStreamReplaced', () => problems.push('Lost a Tokens subscription'))
    await context.addInitScript(host => {
        if (location.origin !== host) return
        addEventListener('message', ({data}) => {
            const msg = data?.payload ?? data
            if (msg?.kind === 'live-end' && /newer subscription/i.test(msg.message)) window.registrationStreamReplaced()
        })
    }, origin)
}

async function wallet(page) {
    const waitForApp = apps => page.waitForFunction(([who, apps]) => {
        const h = window.__home
        return h?.account === who && apps.includes(h.active) && h.slots[h.active]?.greeted
    }, [name, apps])
    await waitForApp(['tokens', 'appstore'])
    if (await page.evaluate(() => window.__home.active === 'appstore')) {
        await page.getByRole('button', {name: /Add @tokens.*to Home/}).click()
        await waitForApp(['tokens'])
    }
    const app = frameOf(page, 'tokens')
    assert(app, 'Home opened no Tokens frame')
    const content = app.getByTestId('page')
    await content.or(app.getByTestId('wallet-failed')).first().waitFor()
    assert(await content.isVisible(), 'Could not open the wallet')
    return app
}

async function checkPublic(app) {
    await app.getByTestId('token-title').filter({hasText: /^psi$/i}).waitFor()
    await app.getByTestId('token-balance').filter({hasText: /^0\.0000$/}).waitFor()
    const waiting = app.locator('[data-testid="address-row"][data-what="waiting"][data-beneficiary="' + name + '"]')
    await waiting.getByTestId('address-amount').filter({hasText: /^100\.0000$/}).waitFor()
    const details = app.getByLabel('Details and settings', {exact: true})
    await details.click()
    const automatic = app.locator('#token-auto-accept')
    await automatic.waitFor()
    assert.equal(await automatic.getAttribute('aria-checked'), 'false', 'Auto-accept should remain off')
    assert(await automatic.isEnabled(), 'PSI terms should already be accepted')
    await details.click()
}

async function prepare(page) {
    await page.goto(HOME + '/@tokens/', {waitUntil: 'domcontentloaded'})
    const app = await wallet(page)
    await app.getByText('Activity', {exact: true}).first().click()
    const welcome = app.getByTestId('waiting').filter({hasText: '100.0000'})
    const review = welcome.getByTestId('review-token').filter({hasText: /Review psi/i})
    await review.waitFor()
    const token = await welcome.getAttribute('data-token')
    assert.match(token, /^[1-9][0-9]*$/)
    await review.click()
    await button(app, 'Accept this token').click()
    await app.getByTestId('accept-token').waitFor({state: 'hidden'})
    await checkPublic(app)
    return HOME + '/@tokens/token/' + token
}

async function loginAtToken(page, link) {
    await page.locator('#me').click()
    await button(page.locator('#panel-me.open'), 'Sign out').click()
    await page.waitForFunction(() => location.pathname === '/' && window.__home && !window.__home.account)
    testFrame = missing
    await page.goto(link, {waitUntil: 'domcontentloaded'})
    const supervisor = originOf('supervisor')
    const enter = button(page, 'Sign in').filter({visible: true}).first()
    await page.waitForFunction(host => location.origin === host ||
        (window.__home && !window.__home.account && document.querySelector('#me')?.textContent?.trim() === 'Sign in'), supervisor)
    if (new URL(page.url()).origin === HOME) {
        await enter.click().catch(error => {
            if (new URL(page.url()).origin !== supervisor) throw error
        })
    }
    await page.waitForURL(u => u.origin === supervisor && u.pathname === '/sign-in.html', {waitUntil: 'domcontentloaded'})
    const row = page.locator('button.si-btn').filter({hasText: new RegExp('(?:Log in|Continue) as ' + name)})
    const input = page.locator('#start-name')
    await row.or(input).filter({visible: true}).first().waitFor()
    if (await row.isVisible()) await row.click()
    else {
        await input.fill(name)
        await page.locator('#btn-create').filter({hasText: 'Log in'}).click()
    }
    const until = Date.now() + 60000
    while (Date.now() < until) {
        if (await page.evaluate(who => window.__home?.account === who, name).catch(() => false)) {
            const app = await wallet(page)
            await checkPublic(app)
            assert.equal(new URL(page.url()).pathname, new URL(link).pathname)
            return app
        }
        if (new URL(page.url()).origin === originOf('vault')) {
            const confirm = page.locator('#act:not([hidden])')
            if (await confirm.isVisible()) await confirm.click()
        }
        await page.waitForTimeout(200)
    }
    throw Error('The test passkey did not return to Home')
}

function controls(app) {
    const panel = app.getByRole('region', {name: 'Confidential balance', exact: true})
    return {
        panel, show: button(panel, 'Confidential balance Show'),
        enable: button(panel, 'Enable confidential transfers'),
        ready: panel.getByText('0.0000 psi', {exact: true}),
        alert: panel.getByRole('alert').first(),
    }
}

async function reveal(app) {
    const view = controls(app)
    await view.show.click()
    await view.enable.or(view.alert).first().waitFor()
    assert(await view.enable.isVisible(), 'The fresh wallet must be ready to register')
    return view
}

async function registered(view) {
    if (await view.show.isVisible()) await view.show.click()
    await view.ready.or(view.alert).first().waitFor({timeout: 60000})
    if (await view.alert.isVisible()) throw Error((await view.alert.innerText()).slice(0, 220))
    await view.ready.waitFor()
    assert.equal(await view.enable.count(), 0)
    assert.equal(await view.panel.getByRole('listitem').count(), 0)
}

async function missingModule(view) {
    blockModule = true
    try {
        await view.enable.click()
        await view.alert.or(view.ready).first().waitFor({timeout: 60000})
        assert(blocked > 0, 'No sealed module request was intercepted by this test browser')
        const text = (await view.alert.innerText()).trim()
        console.log('Registration error:', text.slice(0, 220))
        assert.doesNotMatch(text, /waiting payments|check your balances|unconfirmed transaction/i)
        assert.equal(await view.ready.count(), 0)
        if (/receiving key registration/i.test(text)) {
            // Some hosts report a lost confirmation instead of the module
            // error. The user must have a way to check without a second write.
            assert.match(text, /check (its )?status/i)
            assert.match(text, /doesn.t move any tokens/i)
            const attempts = blocked
            await button(view.panel, 'Check registration').click()
            await view.enable.waitFor()
            assert.equal(blocked, attempts, 'Checking registration retried a write')
            pass('Check registration completed without repeating the registration')
        } else {
            assert.match(text, /confidential transfer module/i)
            assert.match(text, /Vault/i)
            assert.match(text, /reload|try again|retry/i)
        }
        assert(await view.enable.isEnabled(), 'A failed registration should allow another attempt')
        pass('Unavailable sealed module gave a registration-specific explanation')
    } finally {
        blockModule = false
    }
}

let p
try {
    p = await person({width: 1300, height: 920})
    await monitor(p.context)
    await signUpAtWww(p, name)
    stage = 'accepting PSI terms and leaving the welcome payment waiting'
    const link = await prepare(p.page)
    pass('@' + name + ' accepted only the PSI terms. Auto-accept is off and 100.0000 PSI is still waiting.')

    stage = 'signing in through the PSI deep link'
    const first = await loginAtToken(p.page, link)
    pass('A fresh login returned directly to ' + new URL(link).pathname)
    let peer
    if (!missing) {
        stage = 'opening the same wallet in another tab'
        const tab = await p.context.newPage()
        await tab.goto(link, {waitUntil: 'domcontentloaded'})
        const second = await wallet(tab)
        await checkPublic(second)
        peer = {tab, app: second, view: await reveal(second)}
        await p.page.bringToFront()
    }
    stage = 'opening a cold confidential balance'
    const view = await reveal(first)
    assert.equal(sealed, 0, 'Unregistered balances should never load a sealed module')
    assert.equal(runners, 0, 'Unregistered balances should never start a Vault runner')
    pass((peer ? 'Both tabs' : 'Test tab') + ' showed registration before the first Vault run')
    if (missing) {
        stage = 'simulating a missing sealed module in the test browser'
        await missingModule(view)
        await checkPublic(first)
    }
    stage = 'registering through a cold Vault'
    await view.enable.click()
    await registered(view)
    assert(runners > 0, 'The Vault runner never opened')
    pass('Registered the receiving key with no balance or pending transfer changes')
    if (peer) {
        stage = 'checking the live result in the other tab'
        await peer.tab.bringToFront()
        await registered(peer.view)
        await checkPublic(peer.app)
        pass('The second tab observed registration without a reload')
    }
    stage = 'checking persisted registration after reload'
    const tab = peer?.tab ?? p.page
    testFrame = false
    await tab.reload({waitUntil: 'domcontentloaded'})
    const reloaded = await wallet(tab)
    await checkPublic(reloaded)
    const after = controls(reloaded)
    await after.show.waitFor()
    await registered(after)
    assert.deepEqual(problems, [])
    pass('Registration survived reload with auto-accept off, zero balances and the welcome payment untouched')
} catch (error) {
    console.error('FAILED while ' + stage)
    for (const page of p?.context.pages() ?? []) {
        const url = new URL(page.url())
        console.error(url.host, url.pathname, await page.evaluate(() => ({
            active: window.__home?.active, signedIn: !!window.__home?.account,
            buttons: [...document.querySelectorAll('button')].filter(b => b.checkVisibility()).slice(0,8).map(b => b.textContent.trim().slice(0,32)),
        })).catch(() => undefined))
    }
    throw error
} finally {
    await browser.close()
}
