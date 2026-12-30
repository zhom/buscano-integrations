/** The built extension in Chromium, opened with a real click on its icon. */
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { launch } from "./chromium.js";
import { until } from "./until.js";

const PROFILE = {
  name: "Acme",
  url: "https://acme.com",
  tagline: "Uptime alerts for small teams",
  short: "Acme checks your site each minute and sends an alert when it is down.",
  long: "Acme checks your site each minute from six regions. When it is down, your team gets a mail, a call or a message in Slack.",
  category: "Developer tools",
  tags: "uptime, monitoring",
  pricing: "Freemium",
  person: "Ada Park",
  email: "ada@acme.com",
  x: "@acme",
};
const SHOTS = process.env.SHOTS;

/** @type {Awaited<ReturnType<typeof launch>>} */
let browser;
/** @type {import("node:http").Server} */
let server;
let origin = "";
let sent = 0;

before(async () => {
  const form = await readFile(new URL("fixtures/form.html", import.meta.url));
  server = createServer((request, response) => {
    if (request.url === "/sent") sent += 1;
    response.setHeader("content-type", "text/html").end(form);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", () => done(undefined)));
  const address = server.address();
  if (address && typeof address === "object") origin = `http://127.0.0.1:${address.port}`;
  browser = await launch();
  if (SHOTS) await mkdir(SHOTS, { recursive: true });
});
after(async () => {
  await browser.close();
  server.close();
});

/** @param {string} url */
async function open(url) {
  const popup = await browser.open(url);
  await until(() => popup.evaluate("document.body?.dataset.ready"));
  return popup;
}

/** @param {Awaited<ReturnType<typeof open>>} popup @param {string} name */
async function shot(popup, name) {
  if (!SHOTS) return;
  for (const scheme of ["light", "dark"]) {
    await popup.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
    const { data } = await popup.send("Page.captureScreenshot", { format: "png" });
    await writeFile(`${SHOTS}/${name}-${scheme}.png`, Buffer.from(data, "base64"));
  }
}

test("the first start asks for the product, and copies it from a launch", async () => {
  const popup = await open(origin);
  assert.equal(await popup.evaluate("document.getElementById('profile').hidden"), false);
  await popup.evaluate("document.getElementById('launch').value = 'https://buscano.com/l/gallerydock'; document.getElementById('import').click()");
  await until(() => popup.evaluate("document.getElementById('import-result').textContent.startsWith('Copied')"));
  assert.equal(await popup.evaluate("document.getElementById('name').value"), "GalleryDock");
  await shot(popup, "profile");
  await popup.evaluate(`(() => {
    for (const [name, value] of Object.entries(${JSON.stringify(PROFILE)})) document.getElementById('profile').elements[name].value = value;
    document.getElementById('profile').requestSubmit();
  })()`);
  await until(() => popup.evaluate("document.querySelectorAll('#next li').length === 5"));
  await popup.close();
});

test("a form gets the texts that fit, and nothing is sent", async () => {
  const popup = await open(origin);
  console.log(await popup.evaluate(`(async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const { profile } = await chrome.storage.local.get("profile");
    try {
      const out = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => [location.href, document.links.length] });
      return JSON.stringify([tab, profile, out]);
    } catch (error) {
      return JSON.stringify([tab, profile, error.message]);
    }
  })()`));
  assert.match(await popup.evaluate("document.getElementById('result').textContent"), /links to acme\.com \(nofollow\)/);
  await popup.evaluate("document.getElementById('fill').click()");
  await until(() => popup.evaluate("document.getElementById('result').textContent.includes('Filled')"));
  const values = await popup.page.evaluate(() =>
    Object.fromEntries([...document.querySelectorAll("[id]")].filter((e) => "value" in e && e.id.length < 6).map((e) => [e.id, e.type === "checkbox" ? e.checked : e.value])),
  );
  assert.deepEqual(values, {
    q: "",
    a: PROFILE.name,
    b: PROFILE.url,
    c: PROFILE.tagline,
    d: PROFILE.short,
    e: PROFILE.long,
    f: PROFILE.email,
    g: PROFILE.person,
    h: "2",
    i: "",
    j: "",
    k: PROFILE.x,
    l: "kept",
    m: "",
    n: "",
    o: false,
    trap: "",
    trap2: "",
  });
  const result = await popup.evaluate("document.getElementById('result').textContent");
  assert.match(result, /Tiny pitch takes 8 characters/);
  assert.match(result, /Still empty: Number of employees\./);
  assert.ok((await popup.page.evaluate("window.inputs")) >= 10);
  assert.equal(sent, 0);
  await shot(popup, "filled");
  if (SHOTS) await popup.page.screenshot({ path: `${SHOTS}/page.png` });
  await popup.close();
});

test("a directory of the catalog shows its facts and can be marked as done", async () => {
  const popup = await open("https://www.saashub.com/");
  await until(() => popup.evaluate("document.getElementById('site-facts').textContent.includes('Details')"));
  assert.match(await popup.evaluate("document.getElementById('site-name').textContent"), /saas ?hub/i);
  await popup.evaluate("document.getElementById('mark').click()");
  await until(() => popup.evaluate("document.getElementById('count').textContent.startsWith('1 done')"));
  await shot(popup, "directory");
  await popup.close();
});
