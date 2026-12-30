/**
 * Firefox with the built extension. The click on the toolbar icon goes through
 * the browser window itself, so the tab access comes from the click.
 */
import { fileURLToPath } from "node:url";
import { Builder } from "selenium-webdriver";
import firefox from "selenium-webdriver/firefox.js";
import { until } from "./until.js";

const extension = fileURLToPath(new URL("../dist/firefox", import.meta.url));

/** @param {string} binary The Firefox to test. @param {string} geckodriver */
export async function launch(binary, geckodriver) {
  const options = new firefox.Options()
    .setBinary(binary)
    .addArguments("-headless")
    .setPreference("network.dns.localDomains", "directory.example");
  options.setPageLoadStrategy("eager");
  const driver = await new Builder()
    .forBrowser("firefox")
    .setFirefoxOptions(options)
    .setFirefoxService(new firefox.ServiceBuilder(geckodriver).addArguments("--allow-system-access"))
    .build();
  await driver.manage().setTimeouts({ pageLoad: 25_000, script: 30_000 });
  const id = await driver.installAddon(extension, true);
  const widget = `${id.replace(/[^\w-]/g, "_")}-browser-action`;

  /** Runs in the browser window. @param {string} body @param {...unknown} args */
  const inWindow = async (body, ...args) => {
    await driver.setContext(firefox.Context.CHROME);
    try {
      return await driver.executeAsyncScript(body, ...args);
    } finally {
      await driver.setContext(firefox.Context.CONTENT);
    }
  };

  /**
   * Runs an expression in the popup, where `document` is its document.
   *
   * @param {string} expression
   */
  const evaluate = (expression) =>
    inWindow(
      `const done = arguments[arguments.length - 1];
       const popup = document.querySelector(".webextension-popup-browser");
       if (!popup?.messageManager) return done(null);
       const name = "buscano:" + Math.random();
       popup.messageManager.addMessageListener(name, function listen({ data }) {
         popup.messageManager?.removeMessageListener(name, listen);
         done(data);
       });
       const script = "Promise.resolve(content.document).then((document) => (" + arguments[0] + ")).catch(String).then((v) => sendAsyncMessage(" + JSON.stringify(name) + ", v))";
       popup.messageManager.loadFrameScript("data:text/javascript;charset=utf-8," + encodeURIComponent(script), false);
       setTimeout(() => done(null), 3000);`,
      expression,
    );

  return {
    version: `Firefox ${(await driver.getCapabilities()).get("browserVersion")}`,
    close: () => driver.quit(),
    /** Runs a script in the open page. @param {string} body */
    inPage: (body) => driver.executeScript(body),
    /** Opens a page, then the popup on it. @param {string} url @param {number} [wait] */
    async open(url, wait = 1500) {
      await driver.get(url);
      await driver.sleep(wait);
      await inWindow(
        `const done = arguments[arguments.length - 1];
         const { CustomizableUI } = window;
         CustomizableUI.addWidgetToArea(arguments[0], CustomizableUI.AREA_NAVBAR);
         const button = document.getElementById(arguments[0]);
         (button.querySelector(".unified-extensions-item-action-button") ?? button).click();
         done();`,
        widget,
      );
      return {
        evaluate,
        close: () =>
          inWindow(
            `const done = arguments[arguments.length - 1];
             document.querySelector(".webextension-popup-browser")?.closest("panel")?.hidePopup();
             setTimeout(done, 300);`,
          ),
      };
    },
  };
}
