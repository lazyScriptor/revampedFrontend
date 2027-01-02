// What each picture shows and where its numbers go. Words are the app's own keys, so a renamed button is
// still found. A picture that can't be taken any more is a lesson that is out of date.
const late = ["රුවන් ජයසිංහ", "Ruwan Jayasinghe"];
const good = ["සුනිල් සිල්වා", "Sunil Silva"];
const search = { css: "main input[type=text], main input:not([type])" };
/** Types in the list's search box and waits until the list has followed. */
const look = (words) => async ({ type, wait }) => { await type(search, words); await wait(1400); };
const row = (text) => ({ text, part: true, up: ".MuiDataGrid-row" });
const inRow = (css, n = 0) => ({ css: `.MuiDataGrid-row [data-field=actions] ${css}`, nth: n });

export const PICTURES = {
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
      await page.$eval(".MuiPopover-paper input[type=date]", (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, v); e.dispatchEvent(new Event("input", { bubbles: true })); }, day);
    },
    area: { css: ".MuiPopover-paper" },
    marks: [{ all: ["answered", "unreachable"].map((k) => ({ key: `collections.callCard.${k}`, in: "dialog" })) }, { text: ["දිනයක ගෙවනවා", "Will pay on a date"], in: "dialog" }, { all: [{ css: ".MuiPopover-paper input[type=number], .MuiPopover-paper input[inputmode]", up: ".MuiFormControl-root" }, { css: ".MuiPopover-paper input[type=date]", up: ".MuiFormControl-root" }] }, { key: "common.save", in: "dialog" }],
  },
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
