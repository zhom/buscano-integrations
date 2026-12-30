/** @import { Directory, Done, Profile } from "./types.js" */

const SITE = "https://buscano.com";
const DAY_MS = 86_400_000;

/** The catalog, read from buscano.com at most once a day. @returns {Promise<Directory[]>} */
export async function loadCatalog() {
  /** @type {{ catalog?: { read: number, rows: Directory[] } }} */
  const { catalog } = await chrome.storage.local.get("catalog");
  if (catalog && Date.now() - catalog.read < DAY_MS) return catalog.rows;
  try {
    const answer = await fetch(`${SITE}/directories.json`);
    if (!answer.ok) throw new Error(`buscano.com answered ${answer.status}`);
    const rows = (await answer.json()).directories;
    await chrome.storage.local.set({ catalog: { read: Date.now(), rows } });
    return rows;
  } catch (error) {
    if (catalog) return catalog.rows;
    throw error;
  }
}

/** The host without www. @param {string} url */
export const hostOf = (url) => URL.parse(url)?.hostname.replace(/^www\./, "") ?? "";

/** @param {Directory[]} rows @param {string} url */
export function directoryOf(rows, url) {
  const host = hostOf(url);
  return rows.find((row) => row.domain === host) ?? rows.find((row) => host.endsWith(`.${row.domain}`));
}

/** How much is known about where to submit: the form, a page for it, or only the site. @param {Directory} row */
const known = (row) => (row.status === "form_recorded" ? 2 : row.submit_url_is_home ? 0 : 1);

/**
 * Free directories that are not done, the best known first, then the highest rank.
 * @param {Directory[]} rows
 * @param {Done} done
 */
export const nextOf = (rows, done) =>
  rows
    .filter((row) => row.listing === "free" && !done[row.slug] && row.status !== "moved")
    .toSorted((a, b) => known(b) - known(a) || (b.rank ?? -1) - (a.rank ?? -1));

/**
 * The profile fields that a Buscano launch has.
 * @param {string} value a launch address or its last part
 * @returns {Promise<Partial<Profile>>}
 */
export async function fromLaunch(value) {
  const slug = value.trim().replace(/\/+$/, "").split("/").pop() ?? "";
  const answer = await fetch(`${SITE}/api/v1/launches/${encodeURIComponent(slug)}`, { credentials: "omit" });
  if (answer.status === 404) throw new Error(`Buscano has no launch "${slug}". Use the last part of its address, buscano.com/l/acme.`);
  if (!answer.ok) throw new Error(`buscano.com answered ${answer.status}. Try again in some minutes.`);
  const launch = await answer.json();
  return { name: launch.name, url: launch.url, tagline: launch.tagline, short: launch.description };
}
