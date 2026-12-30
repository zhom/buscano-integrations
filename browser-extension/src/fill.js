/**
 * Fills the form of the page from the profile. The browser runs this function in the page, so it uses
 * nothing from outside itself. It never submits, and never touches a password, a file, a check box, a
 * field with a text in it, or a field that the page hides from people.
 * @param {import("./types.js").Profile} profile
 * @returns {import("./types.js").Filled}
 */
export function fillPage(profile) {
  /** The first rule that matches the words of a field wins. @type {[RegExp, string[] | null][]} */
  const RULES = [
    [/captcha|coupon|promo code|search|password|\botp\b|verification code|job title|\brole\b|phone|address\b|city|country/, null],
    [/(pricing|privacy|terms|blog|docs?|changelog|careers?)( page| policy)? (url|link)/, null],
    [/logo|icon|image|screenshot|thumbnail|banner|video|youtube|demo url|loom/, null],
    [/linked ?in|github|facebook|instagram|discord|telegram|tiktok|product ?hunt|app ?store|play ?store|rss|affiliate|reciprocal|back ?link|badge/, null],
    [/e[- ]?mail/, [profile.email]],
    [/twitter|\bx\b.{0,3}(handle|account|profile|url|link)|(on|for) x\b/, [profile.x]],
    [/tag ?line|slogan|head ?line|one[- ]?liner|one sentence|sub ?title|pitch/, [profile.tagline]],
    [/short|brief|summary|excerpt|meta desc/, [profile.short, profile.tagline]],
    [/descri|about (the|your)|overview|details|tell us|what (does|is|problem)|introduc|long/, [profile.long, profile.short, profile.tagline]],
    [/(your|full|first|founder'?s?|maker'?s?|author|contact|submitter|submitted by|owner).{0,14}name|^(founder|maker|author|contact person|submitter)s?\b/, [profile.person]],
    [/\burl\b|web ?site|web ?page|home ?page|\blink\b|domain|https?:/, [profile.url]],
    [/pric|cost|\bplan\b/, [profile.pricing]],
    [/tags?\b|key ?words?/, [profile.tags]],
    [/categor|industry|niche|topic/, [profile.category]],
    [/name|title|product|startup|tool|app\b|company|software/, [profile.name]],
  ];

  /** @param {string | null | undefined} text */
  const clean = (text) => (text ?? "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_\-[\]./]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();

  /** @param {Element} field */
  const labelOf = (field) => {
    const input = /** @type {HTMLInputElement} */ (field);
    const byId = (input.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent);
    const labels = [...(input.labels ?? [])].map((label) => label.textContent);
    return [...labels, input.getAttribute("aria-label"), ...byId].map((text) => (text ?? "").replace(/\s+/g, " ").trim()).find(Boolean) ?? "";
  };

  /** The text before a field that has no label of its own. @param {Element} field */
  const textBefore = (field) => {
    /** @type {Element | null} */
    let node = field;
    for (let up = 0; node && up < 4; up++, node = node.parentElement) {
      if (node.querySelectorAll("input:not([type=hidden]), textarea, select").length > 1) return "";
      for (let before = node.previousElementSibling; before; before = before.previousElementSibling) {
        if (before.matches("input, textarea, select") || before.querySelector("input, textarea, select")) return "";
        const text = (before.textContent ?? "").replace(/\s+/g, " ").trim();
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

  /** @type {import("./types.js").Filled} */
  const result = { filled: [], tooLong: [], left: [] };
  const TYPES = ["text", "url", "email", "search", ""];
  /** @type {Set<string>} */
  const used = new Set();

  for (const element of document.querySelectorAll("input, textarea, select")) {
    const field = /** @type {HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement} */ (element);
    const type = field.tagName === "INPUT" ? (field.getAttribute("type") ?? "").toLowerCase() : "";
    if (!TYPES.includes(type) || field.disabled || ("readOnly" in field && field.readOnly) || !isShown(field)) continue;
    if (field.closest("header, nav, footer, [role=search]")) continue;

    const label = labelOf(field);
    const words = [label, field.getAttribute("placeholder"), label ? "" : textBefore(field), field.name, field.id].filter(Boolean);
    const shown = (label || field.getAttribute("placeholder") || textBefore(field) || field.name || field.id || "a field").replace(/\s*\*\s*$/, "").slice(0, 60);
    const required = field.required || field.getAttribute("aria-required") === "true" || /\*\s*$/.test(label);
    /** @type {string[] | null | undefined} */
    let texts = type === "email" ? [profile.email] : undefined;
    for (const word of words) {
      if (texts !== undefined) break;
      texts = RULES.find(([rule]) => rule.test(clean(word)))?.[1];
    }
    if (type === "url" && texts === undefined) texts = [profile.url];
    const choices = (texts ?? []).filter(Boolean);

    if (field instanceof HTMLSelectElement) {
      const chosen = field.selectedOptions[0];
      if (chosen?.value && !chosen.disabled && field.selectedIndex > 0) continue;
      const option = [...field.options].find((item) => choices.some((text) => clean(item.textContent) === clean(text)));
      if (option) {
        write(field, option.value);
        result.filled.push(shown);
      } else if (required) result.left.push(shown);
      continue;
    }

    if (field.value.trim() && !/^https?:\/\/$/.test(field.value.trim())) continue;
    const limit = field.maxLength > 0 ? field.maxLength : Infinity;
    // Two description fields get two texts: the second one does not repeat the first.
    const text = choices.find((choice) => choice.length <= limit && !(choice === profile.long && used.has(choice))) ?? choices.find((choice) => choice.length <= limit);
    if (text) {
      write(field, text);
      used.add(text);
      result.filled.push(shown);
      field.style.outline = "2px solid #10b981";
      field.style.outlineOffset = "1px";
    } else if (choices.length > 0) result.tooLong.push({ field: shown, limit });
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
