// Takes the pictures of the Learn guides. See README.md.
//   node scripts/learn/take.mjs <si|en> [picture or its beginning …]
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { inPage } from "./find.mjs";
import { PICTURES } from "./pictures.mjs";

const [, , lang, ...only] = process.argv;
const { LEARN_URL = "http://localhost:5173", LEARN_USER, LEARN_PASS, CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", PUPPETEER } = process.env;
if (!["si", "en"].includes(lang) || !LEARN_USER || !LEARN_PASS) throw new Error("Use: LEARN_USER=… LEARN_PASS=… node scripts/learn/take.mjs <si|en> [picture …]");
// The pictures are public. Never take them in a real shop.
if (!/^(localhost|127\.0\.0\.1)$/.test(new URL(LEARN_URL).hostname)) throw new Error("Only a made-up shop on this computer.");
const puppeteer = createRequire(PUPPETEER ?? import.meta.url)("puppeteer-core");

const root = new URL("../../", import.meta.url);
const pack = JSON.parse(readFileSync(new URL(`src/i18n/locales/${lang}.json`, root), "utf8"));
const wordOf = (key) => key.split(".").reduce((o, k) => o?.[k], pack);
const target = (t) => {
  const o = typeof t === "string" ? { key: t } : Array.isArray(t) ? { text: t[lang === "si" ? 0 : 1] } : { ...t, ...(Array.isArray(t.text) && { text: t.text[lang === "si" ? 0 : 1] }) };
  if (!o.key) return o;
  const word = wordOf(o.key);
  if (typeof word !== "string") throw new Error(`The app has no word ${o.key}`);
  return { ...o, word };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new" });
const page = await browser.newPage();
page.setDefaultTimeout(45000);
await page.setViewport({ width: 1180, height: 800, deviceScaleFactor: 2 });
await page.goto(`${LEARN_URL}/login`, { waitUntil: "networkidle2" });
await page.evaluate((l) => {
  localStorage.setItem("i18nextLng", l);
  // The plain look: no festival lights in the pictures.
  localStorage.setItem("geargrid-look", JSON.stringify({ state: { choice: "original", last: null, sound: false }, version: 0 }));
}, lang);
await page.reload({ waitUntil: "networkidle2" });
await (await page.$("input[type=text], input:not([type])")).type(LEARN_USER);
await (await page.$("input[type=password]")).type(LEARN_PASS);
await page.keyboard.press("Enter");
await page.waitForFunction(() => !location.pathname.startsWith("/login"));
await wait(1200);

const get = async (t) => {
  for (let i = 0; i < 40; i++) {
    const h = await page.evaluateHandle(inPage, target(t));
    if (h.asElement()) return h.asElement();
    await wait(300);
  }
  throw new Error(`not on the page: ${JSON.stringify(target(t))}`);
};
const box = async (t) => (await get(t)).evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
const tools = {
  lang, page, wait, get, box,
  press: async (t) => { await (await get(t)).evaluate((e) => { e.scrollIntoView({ block: "center" }); e.click(); }); await wait(900); },
  type: async (t, text) => { const e = await get(t); await e.click({ clickCount: 3 }); await e.type(Array.isArray(text) ? text[lang === "si" ? 0 : 1] : text); await wait(600); },
  show: async (t) => { await (await get(t)).evaluate((e) => e.scrollIntoView({ block: "center" })); await wait(400); },
};

const file = new URL("src/features/learn/shots.json", root);
const todo = Object.entries(PICTURES).filter(([n]) => !only.length || only.some((o) => n.startsWith(o)));
let failed = 0;
for (const [name, p] of todo) {
  try {
    const [width, height] = p.size ?? [1180, 800];
    await page.setViewport({ width, height, deviceScaleFactor: 2 });
    await page.goto(LEARN_URL + p.at, { waitUntil: "domcontentloaded" });
    await wait(2200);
    // On a narrow screen the side menu may open over the page.
    if (width < 900 && (await page.$(".MuiDrawer-root .MuiBackdrop-root"))) { await page.keyboard.press("Escape"); await wait(700); }
    await p.before?.(tools);
    // Small helpers of the app that are not part of the lesson.
    await page.addStyleTag({ content: ".tsqd-parent-container{display:none!important} *{caret-color:transparent!important}" });
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(2, 2);
    await wait(450);
    const around = await Promise.all((Array.isArray(p.area) && typeof p.area[0] !== "string" ? p.area : [p.area]).map(box));
    const pad = p.pad ?? 0;
    const x = Math.max(0, Math.min(...around.map((b) => b[0])) - pad), y = Math.max(0, Math.min(...around.map((b) => b[1])) - pad);
    const right = Math.min(width, Math.max(...around.map((b) => b[0] + b[2])) + pad), bottom = Math.min(height, Math.max(...around.map((b) => b[1] + b[3])) + pad);
    const clip = { x, y, width: (p.width ? Math.min(p.width, right - x) : right - x), height: (p.height ? Math.min(p.height, bottom - y) : bottom - y) };
    const marks = [];
    for (const m of p.marks ?? []) {
      // A list in `all` is one frame around all of them.
      const bs = await Promise.all((m.all ?? [m]).map(box));
      const l = Math.min(...bs.map((b) => b[0])), t = Math.min(...bs.map((b) => b[1])), r = Math.max(...bs.map((b) => b[0] + b[2])), d = Math.max(...bs.map((b) => b[1] + b[3]));
      const grow = 4, pct = (v, of) => Math.round((v / of) * 1000) / 10;
      const L = Math.max(l - grow, x), T = Math.max(t - grow, y), R = Math.min(r + grow, x + clip.width), D = Math.min(d + grow, y + clip.height);
      if (R - L < 8 || D - T < 8) throw new Error(`mark ${marks.length + 1} is outside the picture`);
      marks.push([pct(L - x, clip.width), pct(T - y, clip.height), pct(R - L, clip.width), pct(D - T, clip.height)]);
    }
    await page.screenshot({ path: new URL(`public/learn/${lang}/${name}.webp`, root).pathname.replaceAll("%20", " "), type: "webp", quality: 82, clip, captureBeyondViewport: false });
    // Read again each time: the other language may be running beside this one.
    const shots = JSON.parse(readFileSync(file, "utf8"));
    shots[lang][name] = { w: Math.round(clip.width), h: Math.round(clip.height), marks };
    writeFileSync(file, JSON.stringify(shots));
    console.log("ok  ", name, `${Math.round(clip.width)}×${Math.round(clip.height)}`);
  } catch (e) { failed++; console.log("FAIL", name, e.message.slice(0, 200)); await page.screenshot({ path: `/tmp/learn-fail-${name}.png` }).catch(() => {}); }
}
console.log(`${todo.length - failed} of ${todo.length} taken`);
await browser.close();
process.exit(failed ? 1 : 0);
