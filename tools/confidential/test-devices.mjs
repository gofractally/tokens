// PSIBASE_TESTS=/abs/tests PSIBASE_SRC=/abs/psibase node tools/confidential/test-devices.mjs 8797 --exercise-disposable --local-rtc
// One fresh local account, two independent browser profiles. Only the test
// authenticator is shared. No profile, session or Vault state is copied.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {mkdtemp, readFile, rmdir, symlink, unlink, writeFile} from 'node:fs/promises'
import {isAbsolute, join} from 'node:path'
import {tmpdir} from 'node:os'

const {PSIBASE_TESTS: tests = '', PSIBASE_SRC: source = ''} = process.env
assert(isAbsolute(tests) && isAbsolute(source), 'Set PSIBASE_TESTS and PSIBASE_SRC to absolute directories')
assert.equal(process.argv[2], '8797', 'This test is only for the local Nifty fixture')
assert(process.argv.includes('--exercise-disposable'), 'Creates a disposable local account')
const pairOnly = process.argv.includes('--pair-only')
process.env.PSIBASE_HOST = 'nifty.localhost'
process.env.PSIBASE_CA ||= join(process.env.HOME, '.psibase-dev-ca')
process.env.WALK_BROWSER = 'chromium'
process.env.LIB_WORD_SHIM = '0'
process.env.SHOTS = join(tmpdir(), 'wallet-test')

const {softPasskeys} = await import(join(source, 'packages/user/Vault/e2e/soft-passkey.mjs'))
const {readableName} = await import(join(tests, 'names.mjs'))
async function homeWalk() {
    const lib = join(tests, 'home-walk/lib.mjs')
    if (!process.argv.includes('--local-rtc')) return import(lib)
    // The original loopback WebRTC fixture only recognizes the retired
    // playground. Use its existing test setting in a throwaway copy for
    // this local network only. Neither the SDK nor Home is modified.
    const code = await readFile(lib, 'utf8')
    const before = 'root === "playground.localhost:8813" && process.env.WALK_LOCAL_RTC === "1"'
    const local = 'root === "nifty.localhost:8797" && process.env.WALK_LOCAL_RTC === "1"'
    assert(code.includes(before) || code.includes(local), 'Home walk lacks the local WebRTC test option')
    process.env.WALK_LOCAL_RTC = '1'
    const dir = await mkdtemp(join(tmpdir(), 'tokens-device-test-'))
    const entry = join(dir, 'lib.mjs')
    const deps = join(dir, 'node_modules')
    try {
        await symlink(join(tests, 'home-walk/node_modules'), deps)
        await writeFile(entry, code.replace(before, local))
        return await import(entry)
    } finally {
        await unlink(entry).catch(() => {})
        await unlink(deps).catch(() => {})
        await rmdir(dir)
    }
}
const {person, browser, HOME, root, frameOf, signUpAtWww, pressSignInAtWww} =
    await homeWalk()
const name = readableName('nt')
const pass = what => console.log('PASS', what)
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
let stage = 'opening test profiles'
const profiles = []

async function profile() {
    const p = await person({width: 1200, height: 860})
    profiles.push(p)
    p.context.setDefaultTimeout(30000)
    await p.context.route('**/*', route => {
        const url = new URL(route.request().url())
        const local = url.protocol === 'https:' && (url.host === root || url.host.endsWith('.' + root))
        return local ? route.continue() : route.abort()
    })
    return p
}

async function login({page}) {
    await pressSignInAtWww(page)
    await page.fill('#start-name', name)
    await page.locator('#btn-create').filter({hasText: 'Log in'}).click()
    const end = Date.now() + 60000
    while (Date.now() < end) {
        if (await page.evaluate(who => window.__home?.account === who, name).catch(() => false)) return
        if (new URL(page.url()).hostname === 'vault.nifty.localhost') {
            const confirm = page.locator('#act:not([hidden])')
            if (await confirm.isVisible()) await confirm.click()
        }
        await wait(250)
    }
    throw Error('log in')
}

async function synced({page}) {
    await page.locator('#me').click()
    await page.locator('#panel-me.open .device-sync[data-phase="synced"]')
        .filter({hasText: '1 other device connected'}).waitFor({timeout: 75000})
    await page.locator('#me').click()
}

// The welcome payment is a real history entry shared by the two devices.
// Leave it waiting and never claim, move or spend any of the test balance.
async function activity({page}) {
    await page.goto(HOME + '/@tokens/', {waitUntil: 'domcontentloaded'})
    const waitForApp = apps => page.waitForFunction(([who, apps]) => {
        const home = window.__home
        return home?.account === who && apps.includes(home.active) && home.slots[home.active]?.greeted
    }, [name, apps])
    await waitForApp(['tokens', 'appstore'])
    if (await page.evaluate(() => window.__home.active === 'appstore')) {
        await page.getByRole('button', {name: /Add @tokens.*to Home/}).click()
        await waitForApp(['tokens'])
    }
    const app = frameOf(page, 'tokens')
    await app.getByTestId('page').waitFor()
    await app.getByText('Activity', {exact: true}).first().click()
    const waiting = app.getByTestId('waiting').filter({hasText: '100.0000'})
    await waiting.waitFor()
    const row = app.getByTestId('history').locator('li[data-activity]').filter({hasText: '100.0000'})
    await row.getByTestId('transfer-note').waitFor()
    assert.equal(await row.getByTestId('transfer-note-text').count(), 0)
    return {row, waiting}
}

// Reopening goes through the public editor and re-reads the signed-in
// user's own plugin. Nothing inspects storage or injects a replica.
async function openNote({row}, expected) {
    const editor = row.getByTestId('transfer-note-text')
    const end = Date.now() + 60000
    while (Date.now() < end) {
        await row.getByTestId('transfer-note').click()
        await editor.or(row.getByRole('alert')).first().waitFor()
        if (await editor.isVisible() && await editor.inputValue() === expected) return editor
        await row.getByTestId('transfer-note-cancel').click()
        await editor.waitFor({state: 'detached'})
        await wait(750)
    }
    throw Error('Note did not converge')
}

async function save({row, waiting}, editor, value) {
    await editor.fill(value)
    await row.getByTestId('transfer-note-save').click()
    await editor.waitFor({state: 'detached'})
    assert(await waiting.isVisible())
    if (value) assert(!(await row.innerText()).includes(value))
}

async function exerciseNotes(desktop, phone) {
    const original = 'Personal reference ' + randomUUID()
    const edited = 'Edited elsewhere ' + randomUUID()
    stage = 'opening the welcome transfer on the first device'
    const first = await activity(desktop)
    await Promise.all(profiles.map(synced))
    stage = 'saving a private note while the other device has Tokens closed'
    await save(first, await openNote(first, ''), original)
    pass('Saved a private annotation without claiming the payment')
    stage = 'reading the synced note on the second device'
    const second = await activity(phone)
    await Promise.all(profiles.map(synced))
    const received = await openNote(second, original)
    pass('A second device opened the note through its own Vault')
    stage = 'editing on device two and reading on device one'
    await save(second, received, edited)
    const updated = await openNote(first, edited)
    pass('The first device received the edit')
    stage = 'clearing on device one and checking device two'
    await save(first, updated, '')
    await openNote(second, '')
    await second.row.getByTestId('transfer-note-cancel').click()
    assert(await second.waiting.isVisible())
    pass('Deletion propagated while the same transfer was still waiting')
}

try {
    const desktop = await profile()
    const phone = await profile()
    // Vault's stock browser test authenticator models one synced passkey
    // manager. Keep its PRF inside this process for these two contexts.
    const authenticator = await softPasskeys({
        exposeBinding: (...args) => Promise.all(profiles.map(p => p.context.exposeBinding(...args))),
        addInitScript: (...args) => Promise.all(profiles.map(p => p.context.addInitScript(...args))),
    }, {prf: true})
    stage = 'signing up on the first device'
    await signUpAtWww(desktop, name)
    assert(authenticator.asked.some(prompt => prompt.ok && prompt.op === 'create'))
    pass('Signed up @' + name + ' with a disposable test passkey')
    stage = 'signing in on the second device'
    const before = authenticator.asked.length
    await login(phone)
    assert(authenticator.asked.slice(before).some(prompt => prompt.ok && prompt.op === 'get'))
    assert.equal(authenticator.passkeys().length, 1)
    pass('Signed in to the same account in a separate Home profile')
    stage = 'connecting the two Homes'
    await Promise.all(profiles.map(synced))
    pass('Both Homes report one connected device and shared data up to date')
    if (!pairOnly) await exerciseNotes(desktop, phone)
} catch {
    // Never print credentials, form contents, application errors or note text.
    console.error('FAIL', stage)
    for (const {page} of profiles) {
        const host = new URL(page.url()).hostname
        const phase = await page.locator('.device-sync').first().getAttribute('data-phase', {timeout: 500}).catch(() => null)
        console.error('Profile', host, phase ?? 'no sync status')
    }
    process.exitCode = 1
} finally {
    await browser.close()
}
