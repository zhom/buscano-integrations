/** The Firefox package in a real Firefox. `FIREFOX` and `GECKODRIVER` name the programs. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { test } from "node:test";
import { launch } from "./firefox.js";
import { until } from "./until.js";

const { FIREFOX, GECKODRIVER = "geckodriver" } = process.env;

test("Firefox saves the profile and fills a form", { skip: !FIREFOX, timeout: 90_000 }, async (t) => {
  const form = await readFile(new URL("fixtures/form.html", import.meta.url));
  const server = createServer((_, response) => response.setHeader("content-type", "text/html").end(form));
  await new Promise((done) => server.listen(0, "127.0.0.1", () => done(undefined)));
  const address = server.address();
  const origin = `http://directory.example:${address && typeof address === "object" ? address.port : ""}`;
  const browser = await launch(FIREFOX ?? "", GECKODRIVER);
  t.after(async () => {
    await browser.close();
    server.close();
  });
  t.diagnostic(browser.version);

  let popup = await browser.open(origin);
  await until(() => popup.evaluate("document.body?.dataset.ready"));
  await popup.evaluate(`(() => {
    const values = { name: "Acme", url: "https://acme.com", tagline: "Uptime alerts for small teams", short: "Acme checks your site.", email: "ada@acme.com" };
    for (const [name, value] of Object.entries(values)) document.getElementById(name).value = value;
    document.querySelector("#profile [type=submit]").click();
    return true;
  })()`);
  await until(() => popup.evaluate("document.querySelectorAll('#next li').length === 5"));
  await popup.close();

  popup = await browser.open(`${origin}/submit`);
  await until(() => popup.evaluate("document.getElementById('result')?.textContent.includes('links to acme.com (nofollow)')"));
  await popup.evaluate("document.getElementById('fill').click()");
  await until(() => popup.evaluate("document.getElementById('result').textContent.includes('Filled')"));
  assert.deepEqual(await browser.inPage("return ['a', 'b', 'c', 'd', 'f', 'i', 'r'].map((id) => document.getElementById(id).value)"), [
    "Acme",
    "https://acme.com",
    "Uptime alerts for small teams",
    "Acme checks your site.",
    "ada@acme.com",
    "",
    "",
  ]);
  await popup.close();
});
