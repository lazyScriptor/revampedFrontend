import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/components/ui/pictures";
import { formatCustomerDisplayName } from "@/features/invoices/components/visual/heldDocument";
import { Goods, Machines } from "./BillLines";
import { KeptDocument, Money, Payments } from "./BillMoney";
import { History } from "./BillHistory";
import { linesOf, outAtOf, personName } from "./model";
import { formatWhen } from "./formatWhen";
import { Section } from "./parts";

export const customerNameOf = (customer: any): string =>
  String(customer?.company_name || "").trim() || formatCustomerDisplayName(customer);

/** The scrolling middle of the bill window. */
export function BillBody({ invoice, narrow, onClose }: { invoice: any; narrow: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const customer = invoice.Customer || invoice.customer || {};
  const onBehalf = invoice.OnBehalfOfCustomer || invoice.on_behalf_of_customer;
  const lines = linesOf(invoice);
  const givenAt = lines[0] ? outAtOf(invoice, lines[0]) : invoice.issued_date || invoice.createdAt;

  const facts: [IconName, string, string][] = (
    [
      ["tel", t("invoices.billWindow.phone"), customer.phone_number],
      ["nic", t("invoices.billWindow.nic"), customer.nic_number],
      ["home", t("invoices.billWindow.address"), [customer.address_line1, customer.address_line2].filter(Boolean).join(", ")],
      ["who", t("invoices.billWindow.for"), customerNameOf(onBehalf)],
      ["cal", t("invoices.billWindow.given"), formatWhen(givenAt, i18n.language)],
      ["hand", t("invoices.billWindow.givenBy"), personName(invoice.issued_by)],
      ["truck", t("invoices.billWindow.jobSite"), invoice.job_site],
      ["list", t("invoices.billWindow.po"), invoice.customer_po],
    ] as [IconName, string, string | null | undefined][]
  ).filter((f): f is [IconName, string, string] => Boolean(f[2]));

  // On a narrow screen both sides fold into one column, with the history last.
  const side = narrow ? { display: "contents" } : { display: "flex", flexDirection: "column", gap: "22px", minWidth: 0 };

  return (
    <Box
      data-testid="bill-body"
      style={{ ["--bill-accent" as string]: theme.palette.primary.main }}
      sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: 2, display: "flex", flexDirection: "column", gap: "22px", "& > *": { flexShrink: 0 } }}
    >
      {facts.length > 0 && (
        <Section icon="who" title={t("invoices.billWindow.customer")}>
          <Box sx={{ display: "grid", gridTemplateColumns: narrow ? "1fr 1fr" : "repeat(auto-fill, minmax(180px, 1fr))", gap: "12px 16px", borderRadius: "14px", bgcolor: "surface.muted", p: "14px" }}>
            {facts.map(([icon, label, value]) => (
              <Box key={label} data-testid="bill-fact" sx={{ display: "flex", gap: "9px", minWidth: 0 }}>
                <Box sx={{ color: "text.secondary", mt: "2px" }}>
                  <Icon name={icon} size={20} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ fontSize: 13, color: "text.secondary" }}>{label}</Box>
                  <Box sx={{ fontSize: 14, fontWeight: 700, overflowWrap: "anywhere", fontVariantNumeric: "tabular-nums" }}>{value}</Box>
                </Box>
              </Box>
            ))}
          </Box>
        </Section>
      )}
      <Box sx={narrow ? { display: "flex", flexDirection: "column", gap: "22px" } : { display: "grid", gridTemplateColumns: "minmax(0, 1fr) 310px", gap: "22px", alignItems: "start" }}>
        <Box sx={side}>
          <Machines invoice={invoice} lines={lines} />
          <Goods invoice={invoice} onBeforeReturn={onClose} />
          <History invoice={invoice} order={narrow ? 1 : undefined} />
        </Box>
        <Box sx={side}>
          <Money invoice={invoice} />
          <Payments invoice={invoice} />
          <KeptDocument invoice={invoice} />
        </Box>
      </Box>
    </Box>
  );
}
