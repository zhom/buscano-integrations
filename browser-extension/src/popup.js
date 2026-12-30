import { directoryOf, fromLaunch, hostOf, loadCatalog, nextOf } from "./catalog.js";
import { fillPage, findLink } from "./fill.js";

/** @import { Directory, Done, Profile } from "./types.js" */

const SHOWN = 5;
const LISTING = { free: "Free listing", paid: "Paid listing", none: "Takes no listing" };
/** @type {Record<string, string>} */
const STATUS = {
  blocks_bots: "blocks automated visits",
  dead: "did not load at the last check",
  closed: "is no longer a directory",
  refuses_automation: "post there yourself",
};

/** @template {HTMLElement} T @param {string} id @returns {T} */
const $ = (id) => /** @type {T} */ (document.getElementById(id));

/** @param {string} tag @param {string} text @param {string} [className] */
function make(tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

/** @param {string} text @param {string} href */
function link(text, href) {
  const element = /** @type {HTMLAnchorElement} */ (make("a", text));
  element.href = href;
  element.target = "_blank";
  element.rel = "noopener";
  return element;
}

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
/** @type {{ profile?: Profile, done?: Done }} */
const stored = await chrome.storage.local.get(["profile", "done"]);
let { profile } = stored;
const done = stored.done ?? {};

/** Runs a function in the page. Undefined on a page that no extension may read. @template T @param {(...args: any[]) => T} func @param {unknown} argument */
async function inPage(func, argument) {
  try {
    const [frame] = await chrome.scripting.executeScript({ target: { tabId: tab?.id ?? -1 }, func, args: [argument] });
    return /** @type {T | undefined} */ (frame?.result);
  } catch {
    return undefined;
  }
}

/** @param {Directory[]} rows */
function showNext(rows) {
  const next = nextOf(rows, done);
  $("next").replaceChildren(
    ...next.slice(0, SHOWN).map((row) => {
      const item = make("li", "");
      item.append(link(row.name, row.submit_url), make("span", row.rank === null ? "" : `Rank ${row.rank}`, "quiet"));
      return item;
    }),
  );
  const count = Object.keys(done).length;
  $("count").textContent = `${count} done, ${next.length} left`;
}

/** @param {Directory[]} rows */
function showSite(rows) {
  const here = directoryOf(rows, tab?.url ?? "");
  $("site-name").textContent = here?.name ?? (hostOf(tab?.url ?? "") || "This page");
  const facts = $("site-facts");
  if (!here) facts.textContent = "Not in the Buscano catalog.";
  else {
    const parts = [LISTING[here.listing], here.rank === null ? "" : `rank ${here.rank}`, STATUS[here.status] ?? ""].filter(Boolean);
    facts.replaceChildren(`${parts.join(", ")}. `, link("Details", here.page));
    const mark = $("mark");
    const label = () => (mark.textContent = done[here.slug] ? "Not done yet" : "Mark as done");
    label();
    mark.hidden = false;
    mark.onclick = async () => {
      if (done[here.slug]) delete done[here.slug];
      else done[here.slug] = new Date().toISOString().slice(0, 10);
      await chrome.storage.local.set({ done });
      label();
      showNext(rows);
    };
  }
}

/** Says so when the page already lists the product. @param {string} domain */
async function showLink(domain) {
  const found = domain && domain !== hostOf(tab?.url ?? "") ? await inPage(findLink, domain) : "";
  if (found) $("result").replaceChildren(make("p", `This page links to ${domain} (${found}).`));
}

$("fill").onclick = async () => {
  const result = await inPage(fillPage, profile);
  /** @type {HTMLElement[]} */
  const lines = [];
  if (!result) lines.push(make("p", "The browser does not let an extension read this page.", "warn"));
  else {
    const { filled, tooLong, left } = result;
    lines.push(
      make("p", filled.length > 0 ? `Filled: ${filled.join(", ")}.` : "No empty field on this page matches your profile. Some forms need a sign-in first."),
      ...tooLong.map(({ field, limit }) => make("p", `${field} takes ${limit} characters. Your text is longer.`, "warn")),
    );
    if (left.length > 0) lines.push(make("p", `Still empty: ${left.join(", ")}.`, "warn"));
    if (filled.length > 0) lines.push(make("p", "Read the form, then submit it yourself.", "quiet"));
  }
  $("result").replaceChildren(...lines);
};

const form = /** @type {HTMLFormElement} */ ($("profile"));
/** @param {string} name */
const control = (name) => /** @type {HTMLInputElement} */ (form.elements.namedItem(name));

function count() {
  for (const element of form.querySelectorAll("[data-count]")) {
    const { length } = control(/** @type {HTMLElement} */ (element).dataset.count ?? "").value;
    element.textContent = length > 0 ? `${length} characters` : "";
  }
}

/** @param {Partial<Profile>} values */
function setForm(values) {
  for (const [name, value] of Object.entries(values)) if (value) control(name).value = value;
  count();
}

function editProfile() {
  $("work").hidden = true;
  form.hidden = false;
  $("cancel").hidden = !profile;
  setForm(profile ?? {});
}

form.oninput = count;
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, String(value).trim()]));
  profile = /** @type {Profile} */ (/** @type {unknown} */ (values));
  await chrome.storage.local.set({ profile });
  form.hidden = true;
  await start();
});
$("edit").onclick = editProfile;
$("cancel").onclick = () => {
  form.hidden = true;
  $("work").hidden = false;
};
$("import").onclick = async () => {
  const status = $("import-result");
  const button = /** @type {HTMLButtonElement} */ ($("import"));
  button.disabled = true;
  try {
    setForm(await fromLaunch(/** @type {HTMLInputElement} */ ($("launch")).value));
    status.textContent = "Copied. Add the other fields, then save.";
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : String(error);
  }
  button.disabled = false;
};

async function start() {
  if (!profile) return editProfile();
  $("work").hidden = false;
  $("edit").textContent = `Edit the profile of ${profile.name}`;
  await showLink(hostOf(profile.url));
  try {
    const rows = await loadCatalog();
    showNext(rows);
    showSite(rows);
  } catch (error) {
    $("site-name").textContent = hostOf(tab?.url ?? "") || "This page";
    $("site-facts").textContent = `The directory catalog did not load: ${error instanceof Error ? error.message : error}. You can still fill the form.`;
  }
}

await start();
document.body.dataset.ready = "true";
