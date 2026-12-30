/**
 * Chromium with the built extension. `openPopup` clicks the toolbar icon
 * through the DevTools protocol, so the tab access comes from the click, as it
 * does for a user.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { until } from "./until.js";

const extension = fileURLToPath(new URL("../dist/chromium", import.meta.url));

/** @param {import("playwright").LaunchOptions} [options] @param {string[]} [flags] */
export async function launch(options = {}, flags = []) {
  const profile = await mkdtemp(join(tmpdir(), "buscano-"));
  const context = await chromium.launchPersistentContext(profile, {
    channel: options.executablePath ? undefined : "chromium",
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      "--enable-unsafe-extension-debugging",
      ...flags,
    ],
    ...options,
  });
  const cdp = await context.browser().newBrowserCDPSession();
  const { extensions } = await cdp.send("Extensions.getExtensions");
  const { id } = extensions[0];

  return {
    context,
    version: context.browser().version(),
    async close() {
      await context.close();
      await rm(profile, { recursive: true, force: true });
    },
    /**
     * Opens a page, then the popup on it. A click right after the load gives no access to the tab, so
     * this waits as a person does.
     * @param {string} url @param {number} [wait]
     */
    async open(url, wait = 1500) {
      const page = await context.newPage();
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });
      await page.waitForTimeout(wait);
      const tabs = await cdp.send("Target.getTargets", { filter: [{ type: "tab" }] });
      const tab = tabs.targetInfos.find((t) => t.url === page.url());
      await cdp.send("Extensions.triggerAction", { id, targetId: tab.targetId });
      const opened = await popup(cdp, id);
      return {
        ...opened,
        page,
        async close() {
          await opened.close();
          await page.close();
        },
      };
    },
  };
}

/** @param {import("playwright").CDPSession} cdp @param {string} id */
async function popup(cdp, id) {
  const url = `chrome-extension://${id}/popup.html`;
  const target = await until(async () => {
    const { targetInfos } = await cdp.send("Target.getTargets");
    return targetInfos.find((t) => t.url === url);
  });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId: target.targetId, flatten: false });
  let next = 0;
  /** @param {string} method @param {object} params */
  const send = (method, params) =>
    new Promise((resolve, reject) => {
      const call = ++next;
      const listen = (event) => {
        if (event.sessionId !== sessionId) return;
        const message = JSON.parse(event.message);
        if (message.id !== call) return;
        cdp.off("Target.receivedMessageFromTarget", listen);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      };
      cdp.on("Target.receivedMessageFromTarget", listen);
      cdp.send("Target.sendMessageToTarget", {
        sessionId,
        message: JSON.stringify({ id: call, method, params }),
      }).catch(reject);
    });
  /** @param {string} expression */
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  return {
    send,
    evaluate,
    /** Waits until the popup is gone, or the next click finds this one. */
    async close() {
      await cdp.send("Target.closeTarget", { targetId: target.targetId });
      await until(async () => {
        const { targetInfos } = await cdp.send("Target.getTargets");
        return !targetInfos.some((t) => t.targetId === target.targetId);
      });
    },
  };
}
