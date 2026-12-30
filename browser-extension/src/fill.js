/**
 * Fills the form of the page from the profile. The browser runs this function in the page, so it uses
 * nothing from outside itself. It fills one form, the one with the most fields it knows, so a newsletter
 * box stays empty. It never submits, and never touches a password, a file, a check box, a field with a
 * text in it, or a field that the page hides from people.
 * @param {import("./types.js").Profile} profile
 * @returns {import("./types.js").Filled}
 */
export function fillPage(profile) {
  /** @typedef {HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement} Field */

  /** Fields for something else than the profile has: media, other accounts, traps. */
  const SKIP =
    /leave .{0,12}(empty|blank)|honey ?pot|captcha|coupon|promo code|search|password|\botp\b|verification code|logo|\bicon|image|screenshot|thumbnail|banner|video|youtube|demo url|loom|linked ?in|github|facebook|instagram|discord|telegram|tik ?tok|reddit|snapchat|pinterest|threads|mastodon|bluesky|whatsapp|product ?hunt|app ?store|play ?store|\brss\b|affiliate|reciprocal|back ?link|badge|(pricing|privacy|terms|blog|docs?|changelog|careers?)( page| policy)? (url|link)/;
  /** The first rule that matches the words of a field wins. @type {[RegExp, string[] | null][]} */
  const RULES = [
    [/e[- ]?mail/, [profile.email]],
    [/job title|\brole\b|phone|\baddress\b|\bcity\b|country/, null],
    [/pric|\bcost\b/, [profile.pricing]],
    [/twitter|\bx\b.{0,3}(handle|account|profile|url|link)|(on|for) x\b/, [profile.x]],
    [/tag ?line|slogan|head ?line|one[- ]?liner|one sentence|sub ?title|pitch/, [profile.tagline]],
    [/short|brief|summary|excerpt|meta desc/, [profile.short, profile.tagline]],
    [/desc(ription|ribe)?\b|about (the|your)|overview|details|tell us|explain|what .{0,20}(does|is|problem)|introduc|\blong\b/, [profile.long, profile.short, profile.tagline]],
    [/(your|full|first|founder'?s?|maker'?s?|author|contact|submitter|submitted by|owner).{0,14}name|^(founder|maker|author|contact person|submitter)s?\b/, [profile.person]],
    [/\burl\b|web ?site|web ?page|home ?page|\blink\b|domain|https?:/, [profile.url]],
    [/tags?\b|key ?words?/, [profile.tags]],
    [/categor|industry|niche|topic/, [profile.category]],
    [/\b(name|title)\b|^(product|startup|tool|app|company|software|project)$/, [profile.name]],
  ];

  /** @param {string | null | undefined} text */
  const clean = (text) => (text ?? "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_\-[\]./]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();

  /** The first line that a person sees in an element. @param {Element | null | undefined} element */
  const lineOf = (element) => {
    const text = element instanceof HTMLElement ? element.innerText : (element?.textContent ?? "");
    return text.split("\n").map((line) => line.replace(/\s+/g, " ").trim()).find(Boolean) ?? "";
  };

  /** @param {Field} field */
  const labelOf = (field) => {
    const byId = (field.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean).map((id) => lineOf(document.getElementById(id)));
    return [...[...(field.labels ?? [])].map(lineOf), field.getAttribute("aria-label")?.trim(), ...byId].find(Boolean) ?? "";
  };

  /** The name in a label, without the hint after it. @param {string} text */
  const nameIn = (text) => {
    const [first = ""] = /^https?:/.test(text) ? [text] : text.split(/[:(]|\. /);
    return (first.trim().length > 2 ? first : text).slice(0, 60);
  };

  /** The text before a field that has no label of its own. @param {Element} field */
  const textBefore = (field) => {
    /** @type {Element | null} */
    let node = field;
    for (let up = 0; node && up < 4; up++, node = node.parentElement) {
      if (node.querySelectorAll("input:not([type=hidden]), textarea, select").length > 1) return "";
      for (let before = node.previousElementSibling; before; before = before.previousElementSibling) {
        if (before.matches("input, textarea, select") || before.querySelector("input, textarea, select")) return "";
        const text = lineOf(before);
        if (text) return text.slice(0, 80);
      }
    }
    return "";
  };

  /** @param {HTMLElement} field */
  const isShown = (field) => {
    if (field.closest("[aria-hidden=true], [hidden], [inert]") || field.tabIndex < 0) return false;
    const box = field.getBoundingClientRect();
    const style = getComputedStyle(field);
    return box.width > 20 && box.height > 8 && box.right > 0 && box.bottom + scrollY > 0 && style.visibility === "visible" && Number(style.opacity) > 0.1;
  };

  /** Sets a value the way typing does, so the scripts of the page see it. @param {HTMLElement} field @param {string} value */
  const write = (field, value) => {
    const proto = Object.getPrototypeOf(field);
    Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, value);
    for (const type of ["input", "change", "blur"]) field.dispatchEvent(new Event(type, { bubbles: true }));
  };

  const TYPES = ["text", "url", "email", "search", ""];

  /** What the page asks for in a field, and the texts for it, best first. @param {Field} field */
  const read = (field) => {
    const type = field.tagName === "INPUT" ? (field.getAttribute("type") ?? "").toLowerCase() : "";
    const label = labelOf(field);
    const before = label ? "" : textBefore(field);
    const placeholder = field.getAttribute("placeholder") ?? "";
    const words = [label, before, field.name, field.id, placeholder];
    /** @type {string[] | null | undefined} */
    let texts = type === "email" ? [profile.email] : words.some((word) => SKIP.test(clean(nameIn(word)))) ? null : undefined;
    for (const word of words) {
      if (texts !== undefined) break;
      texts = word ? RULES.find(([rule]) => rule.test(clean(nameIn(word))))?.[1] : undefined;
    }
    if (type === "url" && texts === undefined) texts = [profile.url];
    // A text area is for prose. An address in it is a wrong guess.
    if (field instanceof HTMLTextAreaElement && (texts?.includes(profile.url) || texts?.includes(profile.email))) texts = undefined;
    const shown = nameIn(label || before || placeholder || field.name || field.id || "a field").replace(/\s*\*\s*$/, "").trim();
    const required = field.required || field.getAttribute("aria-required") === "true" || /\*\s*$/.test(label);
    return { field, shown, required, texts: (texts ?? []).filter(Boolean) };
  };

  const open = [...document.querySelectorAll("input, textarea, select")]
    .map((element) => /** @type {Field} */ (element))
    .filter((field) => {
      const type = field.tagName === "INPUT" ? (field.getAttribute("type") ?? "").toLowerCase() : "";
      if (!TYPES.includes(type) || field.disabled || ("readOnly" in field && field.readOnly)) return false;
      return isShown(field) && !field.closest("header, nav, footer, [role=search]");
    })
    .map(read);
  /** @type {Map<HTMLFormElement | null, number>} */
  const known = new Map();
  for (const { field, texts } of open) known.set(field.form, (known.get(field.form) ?? 0) + Number(texts.length > 0));
  const [main] = [...known].sort((a, b) => b[1] - a[1])[0] ?? [null];

  /** @type {import("./types.js").Filled} */
  const result = { filled: [], tooLong: [], left: [] };
  let longUsed = false;
  for (const { field, shown, required, texts } of open.filter((item) => item.field.form === main)) {
    if (field instanceof HTMLSelectElement) {
      if (field.selectedIndex > 0 && field.value) continue;
      const option = [...field.options].find((item) => texts.some((text) => clean(item.textContent) === clean(text)));
      if (option) {
        write(field, option.value);
        result.filled.push(shown);
      } else if (required) result.left.push(shown);
      continue;
    }

    if (field.value.trim() && !/^https?:\/\/$/.test(field.value.trim())) continue;
    const limit = field.maxLength > 0 ? field.maxLength : Infinity;
    const fits = texts.filter((text) => text.length <= limit);
    // Two description fields get two texts.
    const text = fits.find((choice) => choice !== profile.long || !longUsed) ?? fits[0];
    if (text) {
      write(field, text);
      longUsed ||= text === profile.long;
      result.filled.push(shown);
      field.style.outline = "2px solid #10b981";
      field.style.outlineOffset = "1px";
    } else if (texts.length > 0) result.tooLong.push({ field: shown, limit });
    else if (required) result.left.push(shown);
  }
  return result;
}

/**
 * Whether the page has a link to the product, and of what kind. Runs in the page too.
 * @param {string} domain
 * @returns {string} "followed", the limits of the link, or an empty string for no link
 */
export function findLink(domain) {
  const links = [...document.querySelectorAll("a[href]")].filter((link) => {
    const { hostname } = /** @type {HTMLAnchorElement} */ (link);
    return hostname === domain || hostname.endsWith(`.${domain}`);
  });
  const limits = links.map((link) => ["nofollow", "ugc", "sponsored"].filter((value) => /** @type {HTMLAnchorElement} */ (link).relList.contains(value)).join(" "));
  if (limits.length === 0) return "";
  return limits.includes("") ? "followed" : (limits[0] ?? "");
}
