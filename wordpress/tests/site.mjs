/**
 * Tests the plugin in a real WordPress: `node site.mjs URL [SCREENSHOT_FOLDER]`.
 * `run.sh` starts the site and this file.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const [site, shots] = process.argv.slice(2);
const TOKEN = 'Zk3v_9xQ-test-token-0123456789abcdef';
const FILE = `${site}/.well-known/buscano-verify.txt`;

const file = async () => {
	const answer = await fetch(FILE, { redirect: 'manual' });
	return { status: answer.status, type: answer.headers.get('content-type'), text: await answer.text() };
};
assert.notEqual((await file()).status, 200, 'no file before the code is saved');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(`${site}/wp-login.php`);
await page.locator('#user_login').fill('admin');
await page.locator('#user_pass').fill('password');
await page.locator('#wp-submit').click();
await page.waitForURL(/wp-admin/);
const save = async (launch, token) => {
	await page.goto(`${site}/wp-admin/options-general.php?page=buscano-badge`);
	await page.getByLabel('Launch').fill(launch);
	await page.getByLabel('Verification code').fill(token);
	await page.getByRole('button', { name: 'Save Changes' }).click();
	await page.waitForURL(/settings-updated/);
};

await save('https://buscano.com/l/gallerydock/', `buscano-verify=${TOKEN}`);
assert.equal(await page.getByLabel('Launch').inputValue(), 'gallerydock');
assert.deepEqual(await file(), { status: 200, type: 'text/plain; charset=utf-8', text: TOKEN });
const preview = page.locator('img[alt="Launched on Buscano"]');
await preview.scrollIntoViewIfNeeded();
await page.waitForFunction(() => document.querySelector('img[alt="Launched on Buscano"]')?.naturalWidth > 0);

await save('not a launch!', '<b>');
await page.getByText('That is not a launch.').waitFor();
await page.getByText('That is not a verification code.').waitFor();
assert.equal((await file()).text, TOKEN, 'a wrong code keeps the old one');
assert.equal(await page.getByLabel('Launch').inputValue(), 'gallerydock');

await page.goto(`${site}/badge/`);
const links = await page.locator('main a:has(img[alt="Launched on Buscano"]), .entry-content a:has(img)').evaluateAll((all) => all.map((a) => [a.href, a.firstElementChild.src]));
assert.deepEqual(links, [
	['https://buscano.com/l/gallerydock', 'https://buscano.com/badge/gallerydock.svg'],
	['https://buscano.com/l/oneworld', 'https://buscano.com/badge/oneworld.svg'],
]);

if (shots) {
	// The pictures show a made-up launch. Its badge is a real one with another name.
	const badge = (await (await fetch('https://buscano.com/badge/gallerydock.svg')).text()).replaceAll('GalleryDock', 'Acme');
	await page.route('https://buscano.com/badge/acme.svg', (route) => route.fulfill({ contentType: 'image/svg+xml', body: badge }));
	await save('acme', TOKEN);
	await page.locator('img[alt="Launched on Buscano"]').scrollIntoViewIfNeeded();
	await page.waitForTimeout(500);
	await page.screenshot({ path: `${shots}/screenshot-1.png` });
}

const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.goto(`${site}/wp-admin/post-new.php`);
await page.waitForFunction(() => window.wp?.blocks?.getBlockType('buscano/badge') && window.wp.data.select('core/block-editor'));
await page.evaluate(() => {
	window.wp.data.dispatch('core/preferences')?.set('core/edit-post', 'welcomeGuide', false);
	window.wp.data.dispatch('core/editor').editPost({ title: 'Our launch' });
	window.wp.data.dispatch('core/block-editor').insertBlocks(window.wp.blocks.createBlock('buscano/badge'));
});
const canvas = page.frameLocator('iframe[name="editor-canvas"]');
await canvas.locator('.wp-block-buscano-badge img').waitFor({ timeout: 30_000 });
await page.waitForTimeout(1_500);
if (shots) await page.screenshot({ path: `${shots}/screenshot-2.png` });
assert.deepEqual(errors, []);

await save('', '');
assert.notEqual((await file()).status, 200, 'an empty code removes the file');
await browser.close();
console.log('ok');
