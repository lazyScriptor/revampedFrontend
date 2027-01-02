// Finds things on the page by the app's own words, so a renamed button is still found.
// A target is a word key ("common.save"), or an object:
//   { key | text | css, in: "dialog" | css, up: css, nth, part: true }
//   in   where to look (default: the page; "dialog" = the window on top)
//   up   take the closest parent matching this instead; "card" = the rounded box it sits in
//   part the words may be only a part of the element's text
export const inPage = ({ key, word, text, css, in: where, up, nth = 0, part }) => {
  const seen = (e) => e.getClientRects().length > 0;
  const windows = [...document.querySelectorAll("[role=dialog], .MuiPopover-paper, [class*=anchorRight] .MuiDrawer-paper")].filter(seen);
  const root = where === "dialog" ? windows.at(-1) : where ? [...document.querySelectorAll(where)].find(seen) : document.body;
  if (!root) return null;
  let found;
  if (css) found = [...root.querySelectorAll(css)].filter(seen);
  else {
    // Some labels are shown in capitals, so letter case doesn't count.
    const want = (word ?? text ?? key).trim().toLowerCase();
    const words = (e) => [e.getAttribute("aria-label"), e.getAttribute("placeholder"), e.innerText].map((t) => (t ?? "").replace(/\s+/g, " ").trim().toLowerCase());
    const all = [...root.querySelectorAll("*")].filter((e) => seen(e) && (part ? words(e).some((t) => t.includes(want)) : words(e).includes(want)));
    // The innermost one, but the button rather than the word inside it.
    const inner = all.filter((e) => !all.some((o) => o !== e && e.contains(o)));
    found = inner.map((e) => e.closest("button, a, [role=button], [role=tab], .MuiChip-root") ?? e);
  }
  const hit = found[nth];
  if (up !== "card") return (up ? hit?.closest(up) : hit) ?? null;
  // The rounded box it sits in.
  for (let e = hit; e && e !== document.body; e = e.parentElement) {
    const r = e.getBoundingClientRect(), look = getComputedStyle(e);
    if (r.width > 150 && r.height > 60 && parseFloat(look.borderTopLeftRadius) >= 8) return e;
  }
  return null;
};
