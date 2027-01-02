// What each picture shows and where its numbers go. Words are the app's own keys, so a renamed button is
// still found. A picture that can't be taken any more is a lesson that is out of date.
const late = ["රුවන් ජයසිංහ", "Ruwan Jayasinghe"];
const good = ["සුනිල් සිල්වා", "Sunil Silva"];
const search = { css: "main input[type=text], main input:not([type])" };
/** Types in the list's search box and waits until the list has followed. */
const look = (words) => async ({ type, wait }) => { await type(search, words); await wait(1400); };
/** Types a day into a date box the way the page notices. */
const setDay = (css, day) => (page) => page.$eval(css, (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, v); e.dispatchEvent(new Event("input", { bubbles: true })); }, day);
const row = (text) => ({ text, part: true, up: ".MuiDataGrid-row" });
const inRow = (css, n = 0) => ({ css: `.MuiDataGrid-row [data-field=actions] ${css}`, nth: n });

/** The colour card of a customer picked for a new bill. */
const card = (words) => ({
  at: "/invoices?mode=dispatch", size: [1360, 900],
  before: async ({ type, page, wait, lang }) => {
    await type({ css: "main input" }, words);
    await wait(1200);
    await page.evaluate((w) => { const all = [...document.querySelectorAll("main button, [role=option], main [role=button]")].filter((e) => e.getClientRects().length && e.innerText.includes(w)); all[0]?.click(); }, words[lang === "si" ? 0 : 1]);
    await wait(1800);
  },
  area: { css: "[data-testid=risk-card]" },
  marks: [],
});

/** One group of Call today, with the line about the plan marked. */
const plan = (group, state) => ({
  at: "/call-today", size: [640, 2600],
  area: { css: `[data-testid=call-group-${group}]` }, pad: 4,
  marks: [{ css: `[data-testid=call-group-${group}] [data-testid=plan-line][data-state=${state}]` }],
});

export const PICTURES = {
  // ── New bill ── the card that says if this person may get a bill
  // Nimal's bill from the lesson's story: a mixer and four scaffold frames for Rs. 9,000. Needs him and both
  // machines in the shop (mixer 5,000, frame 1,000, for 1 day). It makes a real bill there.
  "nb-after": {
    at: "/invoices?mode=dispatch", size: [1360, 900],
    before: async ({ page, press, type, wait, get }) => {
      await type({ css: "main input" }, ["නිමල්", "Nimal"]);
      await wait(1400);
      await press({ text: ["නිමල් පෙරේරා", "Nimal Perera"], in: "main" });
      await wait(1500);
      for (const name of ["Concrete Mixer 1/2", "Scaffold Frame"]) {
        await type({ key: "invoices.PosLedgerPanel.addEquipmentByNameOr", in: "main" }, name);
        await wait(1500);
        await press({ key: "common.add", in: "main" });
      }
      for (let i = 0; i < 3; i++) await press({ css: "[data-testid=rental-line] button[aria-label$='+']", in: "main", nth: 1 });
      for (let i = 0; i < 2; i++) await press({ key: "invoices.newBill.addReturnDate", in: "main" });
      await press({ css: "[data-testid=give-button]" });
      await press({ key: "invoices.newBill.give", in: "dialog" });
      await get({ css: "[data-testid=gee-out] svg" });
      // Gee has just handed his piece over.
      await wait(900);
    },
    area: { css: "[role=dialog]" },
    marks: [{ key: "invoices.billPrint.sign", in: "dialog" }, { key: "invoices.billWindow.printBill", in: "dialog" }, { key: "invoices.newBill.next", in: "dialog" }],
  },
  "risk-yellow": card(["ලලිත්", "Lalith"]),
  "risk-red": card(["රුවන්", "Ruwan"]),
  // ── Customers ──
  "cu-list": {
    at: "/customers", size: [1560, 620], width: 800,
    before: look(["සුනිල්", "Sunil"]),
    area: [search, row(good)], pad: 14,
    marks: [search, { css: ".MuiDataGrid-row [data-field=phone_number]" }],
  },
  "cu-row": {
    at: "/customers", size: [2000, 620],
    before: look(["සුනිල්", "Sunil"]),
    area: [{ css: ".MuiDataGrid-row [data-field=status]" }, inRow("button", 2)], pad: 14,
    marks: [inRow("button", 1), inRow("button")],
  },
  "cu-edit": {
    at: "/customers", size: [2000, 720],
    before: async (t) => { await look(["සුනිල්", "Sunil"])(t); await t.press(inRow("button", 1)); await t.show({ css: "[role=dialog] input[name=phone_number]" }); },
    area: { css: "[role=dialog]" },
    marks: [{ css: "[role=dialog] input[name=phone_number]", up: ".MuiFormControl-root" }, { css: "[role=dialog] input[name=address_line1]", up: ".MuiFormControl-root" }, { key: "common.save", in: "dialog" }],
  },
  "cu-stop": {
    at: "/customers", size: [2000, 720],
    before: async (t) => { await look(["රුවන්", "Ruwan"])(t); await t.press(inRow("button", 1)); await t.press({ key: "customerForm.more", in: "dialog" }); await t.show({ key: "customerForm.blocked", in: "dialog" }); },
    area: { css: "[role=dialog]" },
    marks: [{ key: "customerForm.more", in: "dialog" }, { all: [{ key: "customerForm.blocked", in: "dialog" }, { css: "[role=dialog] .MuiSwitch-root", nth: 2 }] }, { key: "common.save", in: "dialog" }],
  },
  // ── Call today ──
  "ca-list": {
    at: "/call-today", size: [1240, 760],
    area: [{ key: "nav.callToday", in: "main" }, { text: late, up: "card" }], pad: 12,
    marks: [{ text: late }, { key: "collections.call.call" }, { key: "collections.callCard.logCall" }],
  },
  "ca-log": {
    at: "/call-today", size: [1240, 900],
    before: async ({ press, type, page }) => {
      await press("collections.callCard.logCall");
      await press({ text: ["දිනයක ගෙවනවා", "Will pay on a date"], in: "dialog" });
      await type({ css: ".MuiPopover-paper input[type=number], .MuiPopover-paper input[inputmode]" }, "10000");
      const day = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
      await setDay(".MuiPopover-paper input[type=date]", day)(page);
    },
    area: { css: ".MuiPopover-paper" },
    marks: [{ all: ["answered", "unreachable"].map((k) => ({ key: `collections.callCard.${k}`, in: "dialog" })) }, { text: ["දිනයක ගෙවනවා", "Will pay on a date"], in: "dialog" }, { all: [{ css: ".MuiPopover-paper input[type=number], .MuiPopover-paper input[inputmode]", up: ".MuiFormControl-root" }, { css: ".MuiPopover-paper input[type=date]", up: ".MuiFormControl-root" }] }, { key: "common.save", in: "dialog" }],
  },
  // Paying in parts. The shop needs a customer who owes 20,000 with every machine back. `pp-kept`, `pp-today`
  // and `pp-missed` also need their plan of 5,000 a week to be kept, due today, or two days late.
  "pp-button": {
    at: "/call-today", size: [640, 1800],
    before: async ({ show }) => show({ text: good }),
    area: { text: good, up: "[data-testid=call-row]" },
    marks: [{ css: `[data-testid=pay-in-parts]`, nth: 1 }],
  },
  "pp-agree": {
    at: "/call-today", size: [1240, 1100],
    before: async ({ page, press, type, wait, get }) => {
      await get({ text: good });
      await page.evaluate((names) => [...document.querySelectorAll("[data-testid=call-row]")].find((r) => names.some((n) => r.innerText.includes(n))).querySelector("[data-testid=pay-in-parts]").click(), good);
      await wait(700);
      await type({ css: "[role=dialog] input" }, "5000");
      await press({ key: "plan.every.week", in: "dialog" });
      // The story in the lesson is about Fridays.
      const friday = new Date(Date.now() + 5.5 * 3600e3); do friday.setUTCDate(friday.getUTCDate() + 1); while (friday.getUTCDay() !== 5);
      await setDay("[data-testid=plan-first]", friday.toISOString().slice(0, 10))(page);
    },
    area: { css: "[role=dialog]" },
    marks: [
      { css: "[role=dialog] input" },
      { all: ["week", "month"].map((k) => ({ css: `[data-testid=every-${k}]` })) },
      { css: "[data-testid=plan-first]", up: ".MuiFormControl-root" },
      { css: "[data-testid=plan-words]" },
      { css: "[data-testid=plan-save]" },
    ],
  },
  "pp-kept": plan("paying", "ok"),
  "pp-today": plan("today", "today"),
  "pp-missed": plan("missed", "missed"),
  // ── Messages ──
  "ms-today": {
    at: "/messages?tab=today", size: [1180, 760],
    area: [{ key: "whatsapp.page.title", in: "main" }, { key: "whatsapp.today.overdue", in: "main", up: "card" }, { key: "whatsapp.today.message", nth: 1 }], pad: 16,
    marks: [{ all: [{ key: "whatsapp.today.overdue", in: "main", up: "card" }, { key: "whatsapp.today.payments", in: "main", up: "card" }] }, { text: ["සියල්ලන්ට පණිවිඩ යවන්න", "Message all"], part: true }, "whatsapp.today.message"],
  },
  "ms-send": {
    at: "/messages?tab=today", size: [1180, 760],
    before: async ({ press }) => press({ text: ["සියල්ලන්ට පණිවිඩ යවන්න", "Message all"], part: true }),
    area: { css: "[role=dialog]" },
    marks: [{ key: "whatsapp.queue.openNext", in: "dialog" }, { key: "whatsapp.queue.skip", in: "dialog" }],
  },
  "ms-words": {
    at: "/messages?tab=templates", size: [1180, 900],
    before: async ({ press }) => press("whatsapp.page.tabTemplates"),
    area: [{ key: "whatsapp.page.tabTemplates" }, { key: "whatsapp.settings.defaultLanguage", up: "card" }], pad: 10,
    marks: ["whatsapp.page.tabTemplates", { all: [{ key: "whatsapp.settings.defaultLanguage" }, { css: "main .MuiToggleButtonGroup-root" }] }],
  },
  // ── Machines ──
  "ma-list": {
    at: "/equipment", size: [1560, 640], width: 1090,
    area: [search, { css: ".MuiDataGrid-row", nth: 3 }], pad: 14,
    marks: [search, { all: ["equipment.inStock", "equipment.rented", "equipment.inRepair"].map((key) => ({ key, in: "main", chip: true })) }],
  },
  "ma-row": {
    at: "/equipment", size: [1560, 640],
    before: async (t) => { await look(["මික්සර්", "mixer"])(t); await t.page.$eval(".MuiDataGrid-virtualScroller", (e) => { e.scrollLeft = 9999; }); await t.wait(700); },
    area: [{ css: ".MuiDataGrid-row [data-field=status]" }, inRow("button", 1)], pad: 14,
    marks: [inRow("button"), inRow("button", 1)],
  },
  "ma-edit": {
    at: "/equipment", size: [2600, 780],
    before: async (t) => { await look(["පලංචි", "Scaffold"])(t); await t.press(inRow("button")); await t.show({ key: "machineForm.group", in: "dialog" }); },
    area: { css: "[role=dialog]" },
    marks: [{ all: ["out", "here"].map((k) => ({ key: `machineForm.${k}`, in: "dialog", up: "card" })) }, { all: ["price", "priceFor"].map((k) => ({ key: `machineForm.${k}`, in: "dialog" })) }, { key: "common.save", in: "dialog" }],
  },
  // ── Repairs ──
  "re-list": {
    at: "/maintenance", size: [1180, 900],
    area: [{ key: "maintenance.title", in: "main" }, { key: "pages.Maintenance.assignTech", nth: 1 }], pad: 16,
    marks: [{ all: ["awaitingAssignment", "fullyRestored"].map((k) => ({ key: `pages.Maintenance.${k}`, up: "card" })) }, "pages.Maintenance.assignTech"],
  },
  "re-who": {
    at: "/maintenance", size: [1180, 760],
    before: async ({ press, page, wait }) => { await press("pages.Maintenance.assignTech"); await page.click("[role=dialog] [role=combobox]"); await wait(500); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await wait(400); await page.type("[role=dialog] input[type=number]", "1"); },
    area: { css: "[role=dialog]" },
    marks: [{ css: "[role=dialog] [role=combobox]" }, { css: "[role=dialog] input[type=number]" }, { key: "pages.Maintenance.confirmAssignment", in: "dialog" }],
  },
  "re-done": {
    at: "/maintenance", size: [1180, 760],
    before: async ({ press, page }) => { await press({ key: "pages.Maintenance.activeInWorkshop", up: "card" }); await press("pages.Maintenance.logRepair"); await page.type("[role=dialog] input[type=number]", "1"); },
    area: { css: "[role=dialog]" },
    marks: [{ css: "[role=dialog] input[type=number]", up: ".MuiFormControl-root" }, { key: "pages.Maintenance.commitToInventory", in: "dialog" }],
  },
  // ── Money out ──
  "ex-list": {
    at: "/accounting?tab=expenses", size: [1180, 800],
    area: [{ css: "main h1, main h2, main h3, main h4, main h5", nth: 0 }, "accounting.addExpense", { css: "main tbody tr, main .MuiDataGrid-row", nth: 2 }], pad: 14,
    marks: ["accounting.addExpense"],
  },
  "ex-new": {
    at: "/accounting?tab=expenses", size: [1180, 760],
    before: async ({ press, type }) => { await press("accounting.addExpense"); await type({ css: "[role=dialog] input[type=number]" }, "3000"); await type({ css: "[role=dialog] textarea" }, ["ලොරියට ඩීසල්", "Diesel for the lorry"]); },
    area: { css: "[role=dialog]" },
    marks: [{ css: "[role=dialog] [role=combobox]" }, { css: "[role=dialog] input[type=number]", up: ".MuiFormControl-root" }, { css: "[role=dialog] textarea", up: ".MuiFormControl-root" }, { css: "[role=dialog] .MuiFormControlLabel-root" }, { key: "common.save", in: "dialog" }],
  },
  "ex-left": {
    at: "/accounting?tab=overview", size: [1480, 760],
    area: ["dashboard.simple.moneyIn", "dashboard.simple.theyOwe"].map((key) => ({ key, in: "main", up: "card" })), pad: 8,
    marks: ["dashboard.simple.moneyIn", "accounting.KpiCards.totalExpenses", "dashboard.simple.left"].map((key) => ({ key, in: "main", up: "card" })),
  },
  // ── Dashboard ──
  "ho-top": {
    at: "/dashboard", size: [1360, 900],
    area: ["dashboard.simple.moneyIn", "dashboard.simple.billsOpen"].map((key) => ({ key, in: "main", up: "card" })), pad: 8,
    marks: ["dashboard.simple.moneyIn", "dashboard.simple.left", "dashboard.simple.theyOwe", "dashboard.simple.billsOpen"].map((key) => ({ key, in: "main", up: "card" })),
  },
  "ho-work": {
    at: "/dashboard", size: [1360, 1000],
    area: { key: "dashboard.simple.working", in: "main", up: "card" },
    marks: [],
  },
  "ho-pick": {
    at: "/dashboard", size: [1360, 900],
    before: async ({ press }) => press("dashboard.customize"),
    area: { css: "[class*=anchorRight] .MuiDrawer-paper" },
    marks: [{ css: "[class*=anchorRight] .MuiDrawer-paper .MuiSwitch-root" }, { key: "dashboard.doneEditing", in: "dialog" }],
  },
  // ── Shop rules ──
  "ru-late": {
    at: "/settings/new-bill", size: [1180, 1200],
    area: { key: "risk.modeTitle", up: "card" },
    marks: ["risk.modeWarn", "risk.modeBlock"].map((key) => ({ key, in: "main" })),
  },
  "ru-code": {
    at: "/settings/new-bill", size: [1180, 1200],
    area: { key: "risk.codeTitle", up: "card" },
    marks: [{ key: "approvalPin.save", in: "main" }],
  },
  "ru-days": {
    at: "/settings/new-bill", size: [1180, 1200],
    area: { key: "risk.daysTitle", up: "card" },
    marks: [],
  },
  "ru-reasons": {
    at: "/settings/activity", size: [1180, 1100],
    area: [{ key: "activity.settings.tabReasons" }, { css: "main input[type=text]", nth: 5 }, { css: "main .MuiSwitch-root", nth: 2 }], pad: 14,
    marks: ["activity.settings.tabReasons", { css: "main .MuiSwitch-root" }],
  },
  "ru-high": {
    at: "/settings/activity", size: [1180, 900],
    before: async ({ press }) => press("activity.settings.tabThresholds"),
    area: [{ key: "activity.settings.tabThresholds" }, { key: "activity.settings.tabReasons" }, { key: "common.save", in: "main" }], pad: 14,
    marks: ["activity.settings.tabThresholds", { key: "common.save", in: "main" }],
  },
  // ── Staff roles ──
  "te-list": {
    at: "/permissions", size: [1180, 800],
    area: [{ key: "permissionsPage.title", in: "main" }, "permissionsPage.newRole.button", { css: "main input[type=checkbox]", nth: 14 }], pad: 14,
    marks: ["permissionsPage.newRole.button"],
  },
  "te-new": {
    at: "/permissions", size: [1180, 720],
    before: async ({ press, page, wait, lang }) => { await press("permissionsPage.newRole.button"); await page.type("[role=dialog] input", lang === "si" ? "කැෂියර්" : "Counter"); await page.click("[role=dialog] [role=combobox]"); await wait(600); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await wait(600); },
    area: { css: "[role=dialog]" },
    marks: [{ css: "[role=dialog] input", up: ".MuiFormControl-root" }, { css: "[role=dialog] [role=combobox]", up: ".MuiFormControl-root" }, { key: "permissionsPage.newRole.create", in: "dialog" }],
  },
  "te-give": {
    at: "/admin/users", size: [1400, 900],
    before: async ({ page, wait }) => {
      await page.evaluate(() => [...document.querySelectorAll(".MuiDataGrid-row, main tbody tr")].find((r) => r.innerText.includes("kasun"))?.querySelector("button")?.click());
      await wait(1200);
    },
    area: { css: "[role=dialog]" },
    marks: [{ text: "Cashier", in: "dialog", up: "card" }, { key: "admin.AssignRolesModal.saveRoles", in: "dialog" }],
  },
};
