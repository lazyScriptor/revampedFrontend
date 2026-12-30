import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Box, ButtonBase, Switch, Tooltip, Typography, useMediaQuery } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/components/ui/pictures";
import { useRetailEnabled } from "@/features/retail/useRetailEnabled";
import { RetailReceiptSettings } from "@/features/retail/receipts/RetailReceiptSettings";
import { BillDetailsEditor } from "../components/BillDetailsEditor";
import { InvoiceReceipt } from "../components/InvoiceReceipt";
import { checkPrintAgent, type PrintAgentHealth } from "../utils/thermalPrint";
import { sampleBill } from "../billPrint/sampleBill";
import { useBillPrintData, useSaveBillPrint, type BillPaper, type BillPrintSettings, type ReceiptDesign } from "../billPrint/settings";

const FOCUS = { "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" } } as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: "16px", p: { xs: "14px", sm: "18px" } }}>
      <Typography component="h2" sx={{ fontSize: 17, fontWeight: 800, mb: "12px" }}>{title}</Typography>
      {children}
    </Box>
  );
}

/** One choice out of a few: a picture, a word, and a tick on the chosen one. */
function Choice({ chosen, onClick, label, hint, children, testId }: { chosen: boolean; onClick: () => void; label: string; hint?: string; children?: ReactNode; testId: string }) {
  return (
    <Tooltip describeChild title={hint ?? ""}>
      <ButtonBase
        focusRipple
        role="radio"
        aria-checked={chosen}
        data-testid={testId}
        onClick={() => !chosen && onClick()}
        sx={{
          position: "relative",
          flex: 1,
          minWidth: 0,
          minHeight: 62,
          p: "10px",
          gap: "8px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          borderRadius: "14px",
          border: "3px solid",
          borderColor: chosen ? "primary.main" : "divider",
          bgcolor: chosen ? "surface.muted" : "transparent",
          fontSize: 16,
          fontWeight: 800,
          ...FOCUS,
        }}
      >
        {children}
        <Box component="span" sx={{ overflowWrap: "anywhere" }}>{label}</Box>
        {chosen && (
          <Box component="span" aria-hidden="true" sx={{ position: "absolute", top: "-11px", right: "-9px", width: 28, height: 28, borderRadius: "50%", bgcolor: "primary.main", color: "primary.contrastText", display: "grid", placeItems: "center" }}>
            <Icon name="ok" size={18} />
          </Box>
        )}
      </ButtonBase>
    </Tooltip>
  );
}

/** The top of the real bill, made small. */
function SmallBill({ design, print, bill }: { design: ReceiptDesign; print: BillPrintSettings; bill: any }) {
  return (
    <Box aria-hidden="true" sx={{ width: { xs: 77, sm: 142 }, maxWidth: "100%", height: { xs: 110, sm: 176 }, overflow: "hidden", bgcolor: "#fff", borderRadius: "4px", pointerEvents: "none", mx: "auto" }}>
      <Box sx={{ width: "max-content", transform: { xs: "scale(.28)", sm: "scale(.5)" }, transformOrigin: "0 0", "& > div": { boxShadow: "none !important" } }}>
        <InvoiceReceipt invoice={bill} design={design} paperWidth="80mm" language={print.language} density={print.density} isPreview />
      </Box>
    </Box>
  );
}

/** A roll (or sheet) as wide as the paper it stands for. */
function PaperPicture({ width, sheet }: { width: number; sheet?: boolean }) {
  return (
    <svg width="56" height="44" viewBox="0 0 56 44" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
      {sheet ? (
        <path d={`M${28 - width / 2} 2h${width}v40H${28 - width / 2}zM${28 - width / 2 + 6} 12h${width - 12}M${28 - width / 2 + 6} 20h${width - 12}M${28 - width / 2 + 6} 28h${width - 18}`} />
      ) : (
        <path d={`M${28 - width / 2} 10V40l4-3 4 3 4-3 4 3${width > 20 ? " 4-3 4 3 4-3 4 3" : ""}V10M${28 - width / 2 - 4} 10a${width / 2 + 4} 8 0 0 1 ${width + 8} 0zM${28 - width / 2 + 5} 19h${width - 10}M${28 - width / 2 + 5} 26h${width - 10}`} />
      )}
    </svg>
  );
}

function OnOff({ icon, label, hint, on, onChange, testId }: { icon: IconName; label: string; hint?: string; on: boolean; onChange: (on: boolean) => void; testId: string }) {
  return (
    <Tooltip describeChild title={hint ?? ""} placement="top-start">
      <Box component="label" sx={{ display: "flex", alignItems: "center", gap: "12px", minHeight: 56, cursor: "pointer", "& + &": { borderTop: "1px solid", borderColor: "divider" } }}>
        <Icon name={icon} size={24} />
        <Box component="span" sx={{ flex: 1, fontSize: 16, fontWeight: 700 }}>{label}</Box>
        <Switch checked={on} onChange={(e) => onChange(e.target.checked)} slotProps={{ input: { "aria-label": label, "data-testid": testId } as any }} />
      </Box>
    </Tooltip>
  );
}

function PrinterStatus() {
  const { t } = useTranslation();
  const [agent, setAgent] = useState<PrintAgentHealth | null>(null);
  const check = () => {
    setAgent(null);
    void checkPrintAgent().then(setAgent);
  };
  useEffect(check, []);
  const good = agent?.ok;
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
      <Box sx={{ color: agent === null ? "text.secondary" : good ? "var(--gg-good, #047857)" : "var(--gg-warn, #B45309)" }}>
        <Icon name={agent && !good ? "broke" : "print"} size={30} />
      </Box>
      <Box role="status" sx={{ flex: "1 1 180px", minWidth: 0 }}>
        <Typography sx={{ fontSize: 16, fontWeight: 800 }}>
          {agent === null ? t("invoices.billPrint.checking") : good ? t("invoices.billPrint.printerReady") : t("invoices.billPrint.printerNot")}
        </Typography>
        {agent && (
          <Typography sx={{ fontSize: 14, color: "text.secondary", overflowWrap: "anywhere" }}>
            {good ? agent.defaultPrinter : t("invoices.billPrint.printerNotHelp")}
          </Typography>
        )}
      </Box>
      <ButtonBase focusRipple onClick={check} disabled={agent === null} sx={{ minHeight: 48, px: "14px", borderRadius: "12px", border: "1px solid", borderColor: "divider", fontWeight: 700, gap: "8px", ...FOCUS }}>
        <Icon name="repeat" size={20} />
        {t("invoices.billPrint.checkAgain")}
      </ButtonBase>
    </Box>
  );
}

/** Settings → Bill: how every bill of this shop prints. A tap is saved at once, for every computer. */
export default function BillSettingsPage() {
  const { t } = useTranslation();
  const small = useMediaQuery("(max-width:899px)");
  const retail = useRetailEnabled();
  const { print } = useBillPrintData();
  const save = useSaveBillPrint();
  const bill = useMemo(sampleBill, []);
  const set = (patch: Partial<BillPrintSettings>) => save.mutate(patch);

  const designs: { value: ReceiptDesign; label: string; hint: string }[] = [
    { value: "classic", label: t("invoices.billPrint.designDetailed"), hint: t("invoices.billPrint.designDetailedHint") },
    { value: "clear", label: t("invoices.billPrint.designClear"), hint: t("invoices.billPrint.designClearHint") },
    { value: "minimal", label: t("invoices.billPrint.designShort"), hint: t("invoices.billPrint.designShortHint") },
  ];
  const papers: { value: BillPaper; label: string; width: number; sheet?: boolean }[] = [
    { value: "80mm", label: "80 mm", width: 28 },
    { value: "58mm", label: "58 mm", width: 16 },
    { value: "a4", label: "A4", width: 30, sheet: true },
  ];

  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", pb: 3 }}>
      <Box sx={{ maxWidth: 1120, mx: "auto" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: "12px", mb: 2, minHeight: 40 }}>
          <Icon name="print" size={30} />
          <Typography component="h1" sx={{ fontSize: 24, fontWeight: 800, flex: 1 }}>{t("invoices.billPrint.pageTitle")}</Typography>
          <Box role="status" data-testid="bill-save-status" sx={{ display: "flex", alignItems: "center", gap: "6px", fontSize: 15, fontWeight: 700, color: save.isError ? "error.main" : "var(--gg-good, #047857)" }}>
            {save.isSuccess && (
              <>
                <Icon name="ok" size={20} />
                {t("invoices.billPrint.saved")}
              </>
            )}
            {save.isError && t("invoices.billPrint.notSaved")}
          </Box>
        </Box>

        <Box sx={{ display: "grid", gap: 2, alignItems: "start", gridTemplateColumns: { xs: "minmax(0,1fr)", md: "minmax(0,1fr) 336px" } }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
            <Section title={t("invoices.billPrint.looks")}>
              <Box role="radiogroup" aria-label={t("invoices.billPrint.looks")} sx={{ display: "flex", gap: "12px" }}>
                {designs.map((d) => (
                  <Choice key={d.value} testId={`design-${d.value}`} chosen={print.design === d.value} label={d.label} hint={d.hint} onClick={() => set({ design: d.value })}>
                    <SmallBill design={d.value} print={print} bill={bill} />
                  </Choice>
                ))}
              </Box>
            </Section>

            <Section title={t("invoices.billPrint.language")}>
              <Box role="radiogroup" aria-label={t("invoices.billPrint.language")} sx={{ display: "flex", gap: "12px" }}>
                <Choice testId="language-si" chosen={print.language === "si"} label="සිංහල" onClick={() => set({ language: "si" })} />
                <Choice testId="language-en" chosen={print.language === "en"} label="English" onClick={() => set({ language: "en" })} />
              </Box>
            </Section>

            <Section title={t("invoices.billPrint.onBill")}>
              <OnOff testId="show-terms" icon="list" label={t("invoices.billPrint.showRules")} on={print.terms} onChange={(terms) => set({ terms })} />
              <OnOff testId="show-id" icon="nic" label={t("invoices.billPrint.showId")} hint={t("invoices.billPrint.showIdHint")} on={print.idStatus} onChange={(idStatus) => set({ idStatus })} />
              <OnOff testId="show-barcode" icon="barcode" label={t("invoices.billPrint.showBarcode")} on={print.barcode} onChange={(barcode) => set({ barcode })} />
              <OnOff testId="small-letters" icon="letters" label={t("invoices.billPrint.smallLetters")} hint={t("invoices.billPrint.smallLettersHint")} on={print.density === "compact"} onChange={(on) => set({ density: on ? "compact" : "standard" })} />
            </Section>

            <Section title={t("invoices.BillDetails.title")}>
              <BillDetailsEditor />
            </Section>

            <Section title={t("invoices.billPrint.paper")}>
              <Box role="radiogroup" aria-label={t("invoices.billPrint.paper")} sx={{ display: "flex", gap: "12px", fontVariantNumeric: "tabular-nums" }}>
                {papers.map((p) => (
                  <Choice key={p.value} testId={`paper-${p.value}`} chosen={print.paper === p.value} label={p.label} onClick={() => set({ paper: p.value })}>
                    <PaperPicture width={p.width} sheet={p.sheet} />
                  </Choice>
                ))}
              </Box>
            </Section>

            {retail && (
              <Section title={t("retail.receipts.settingsTitle")}>
                <RetailReceiptSettings />
              </Section>
            )}

            {!small && (
              <Section title={t("invoices.billPrint.printer")}>
                <PrinterStatus />
              </Section>
            )}
          </Box>

          <Box sx={{ position: { md: "sticky" }, top: 0, minWidth: 0 }}>
            <Typography component="h2" sx={{ fontSize: 15, fontWeight: 700, color: "text.secondary", textAlign: "center", mb: "8px" }}>{t("invoices.billPrint.example")}</Typography>
            <Box data-testid="bill-example" sx={{ overflow: "auto", maxHeight: { md: "calc(100dvh - 190px)" }, bgcolor: "surface.muted", borderRadius: "16px", p: "14px", "& > div": { flexShrink: 0, ...(print.paper === "a4" && { zoom: 0.42 }) } }}>
              <InvoiceReceipt invoice={bill} isPreview />
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
