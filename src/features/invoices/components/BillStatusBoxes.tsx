import { Box, ButtonBase } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/components/ui/pictures";
import { billStatus, type BillStatus } from "../lib/billStatus";
import { DOC_ICONS } from "./billWindow/BillMoney";
import { TONES } from "./billWindow/parts";

export type BillBoxKey = "money" | "machines" | "id";

interface Props {
  invoice: any;
  size: "small" | "big";
  /** Big boxes only: each box is the way to its own job. A box without one is plain. */
  onPress?: Partial<Record<BillBoxKey, () => void>>;
}

const COLOURS = { red: TONES.late, amber: TONES.out, green: TONES.back, grey: { bgcolor: "surface.muted", color: "text.secondary" } };

interface Face {
  key: BillBoxKey;
  state: string;
  tone: keyof typeof COLOURS;
  icon: IconName;
  tick?: boolean;
  /** Small box: the figure or word beside the icon, then one short line. */
  short: string;
  shortWhen: string;
  /** A date under the word, where the second line is not one already. */
  shortDate?: string;
  /** In a narrow row: the number alone, or nothing when a tick or the picture says it. */
  narrow: string;
  word: string;
  value: string;
  lines: string[];
}

const figure = (n: number) => (Math.round(n * 100) / 100).toLocaleString("en-LK");

/** 11,800 → 11.8K, only for a narrow box; rounded down so it never says more than is owed. */
const compact = (n: number) => (n >= 10000 ? `${(Math.floor(n / 100) / 10).toLocaleString("en-LK")}K` : figure(n));

/** Below this the three small boxes keep only the picture and a number or tick. */
export const NARROW = "@container (max-width: 179px)";
/** Below this the three big boxes stand one under the other. */
const STACKED = "@container (max-width: 329px)";

/** "25 Dec" or "25 Dec, 5:11 pm"; a bare date never gets a time. */
export const shortWhen = (value: string, language: string | undefined, withTime: boolean): string => {
  if (!value) return "";
  const locale = language?.startsWith("si") ? "si-LK" : "en-GB";
  const bare = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const date = bare ? new Date(Number(bare[1]), Number(bare[2]) - 1, Number(bare[3]), 12) : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    ...(withTime && !bare ? { hour: "numeric", minute: "2-digit", hour12: true } : {}),
    ...(bare ? {} : { timeZone: "Asia/Colombo" }),
  }).format(date);
};

function useFaces(status: BillStatus, size: "small" | "big"): Face[] {
  const { t, i18n } = useTranslation();
  const at = (v: string) => shortWhen(v, i18n.language, size === "big");
  const labelled = (label: string, v: string) => (v ? `${label} ${at(v)}` : "");
  const { money, machines, id } = status;

  const moneyWord = money.state === "paid" ? t("invoices.status3.paid") : money.state === "owes" ? t("invoices.status3.toPay") : t("invoices.status3.giveBack");
  const moneyFace: Face = {
    key: "money",
    state: money.state,
    tone: money.state === "paid" ? "green" : "red",
    icon: "cash",
    tick: money.state === "paid",
    short: money.state === "paid" ? moneyWord : figure(money.amount),
    narrow: money.state === "paid" ? "" : compact(money.amount),
    shortWhen: money.state === "paid" ? at(money.lastAt) : moneyWord,
    word: moneyWord,
    value: money.state === "paid" ? "" : figure(money.amount),
    lines: [money.anyPayment ? at(money.lastAt) : t("invoices.status3.nothingPaid")],
  };

  let machineFace: Face;
  const count = machines.out < machines.total ? t("invoices.status3.ofOut", { out: machines.out, total: machines.total }) : String(machines.out);
  if (machines.state === "goods" || machines.state === "none") {
    const goods = machines.state === "goods";
    const word = goods ? t("invoices.status3.goodsGiven") : "—";
    machineFace = {
      key: "machines",
      state: machines.state,
      tone: goods ? "green" : "grey",
      icon: goods ? "basket" : "what",
      tick: goods,
      short: goods ? t("invoices.status3.given") : "—",
      narrow: goods ? "" : "—",
      shortWhen: at(machines.givenAt),
      word,
      value: "",
      lines: [at(machines.givenAt)],
    };
  } else if (machines.state === "back") {
    const word = t("invoices.status3.allBack");
    machineFace = {
      key: "machines",
      state: "back",
      tone: "green",
      icon: "what",
      tick: true,
      short: word,
      narrow: "",
      shortWhen: at(machines.backAt),
      word,
      value: "",
      lines: [at(machines.backAt)],
    };
  } else {
    const late = machines.state === "late";
    const word = late ? t("invoices.status3.late") : t("invoices.status3.outside");
    const value = late ? t("invoices.status3.days", { count: machines.daysLate }) : count;
    machineFace = {
      key: "machines",
      state: machines.state,
      tone: late ? "red" : "amber",
      icon: "what",
      short: late ? value : count,
      narrow: String(late ? machines.daysLate : machines.out),
      shortWhen: word,
      shortDate: at(machines.backAt || machines.givenAt),
      word,
      value,
      lines: [
        late ? `${t("invoices.status3.outside")} ${count}` : "",
        labelled(t("invoices.status3.given"), machines.givenAt),
        labelled(t("invoices.status3.due"), machines.due),
      ],
    };
  }

  const idIcon = id.type ? DOC_ICONS[id.type] : "nic";
  const idWord = id.state === "held" ? t("invoices.status3.weHave") : id.state === "back" ? t("invoices.status3.givenBack") : t("invoices.status3.noneKept");
  const idName = id.type === "driving_licence" ? t("invoices.newBill.lic") : id.type === "passport" ? t("invoices.newBill.pass") : t("invoices.newBill.nic");
  const idFace: Face = {
    key: "id",
    state: id.state,
    tone: id.state === "held" ? "amber" : id.state === "back" ? "green" : "grey",
    icon: idIcon,
    tick: id.state === "back",
    short: idName,
    narrow: id.state === "none" ? "—" : "",
    shortWhen: id.state === "back" && id.returnedAt ? at(id.returnedAt) : idWord,
    word: idWord,
    value: "",
    lines: [id.state === "none" ? "" : idName, id.state === "back" ? at(id.returnedAt) : ""],
  };

  return [moneyFace, machineFace, idFace];
}

/** Money, machines, ID card: the whole bill in three coloured boxes. Always a picture, and the words where there is room. */
export function BillStatusBoxes({ invoice, size, onPress }: Props) {
  const faces = useFaces(billStatus(invoice), size);
  const big = size === "big";
  const oneLine = { display: "block", maxWidth: "100%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;
  return (
    <Box sx={{ containerType: "inline-size", width: "100%", minWidth: 0 }}>
      <Box data-testid="bill-status" data-size={size} sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: big ? "8px" : "5px", ...(big ? { [STACKED]: { gridTemplateColumns: "minmax(0, 1fr)", gap: "6px" } } : {}) }}>
        {faces.map((f) => {
          const press = big ? onPress?.[f.key] : undefined;
          const sx = {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: big ? "flex-start" : "center",
            gap: big ? "3px" : "1px",
            minWidth: 0,
            minHeight: big ? 92 : 46,
            px: big ? "6px" : "3px",
            py: big ? "10px" : "4px",
            borderRadius: big ? "12px" : "9px",
            textAlign: "center",
            fontVariantNumeric: "tabular-nums",
            ...(big ? { [STACKED]: { flexDirection: "row", alignItems: "center", gap: "12px", minHeight: 52, textAlign: "left", px: "12px", py: "8px" } } : {}),
            ...COLOURS[f.tone],
          } as const;
          const inside = big ? (
            <>
              <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0, [STACKED]: { flexDirection: "column", width: 30 } }}>
                <Icon name={f.icon} size={28} />
                {f.tick && <Icon name="ok" size={20} />}
              </Box>
              <Box component="span" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "3px", minWidth: 0, maxWidth: "100%", [STACKED]: { alignItems: "flex-start" } }}>
                <Box component="span" sx={{ fontSize: 14, fontWeight: 800, lineHeight: 1.2 }}>{f.word}</Box>
                {f.value && <Box component="span" sx={{ fontSize: 20, fontWeight: 800, lineHeight: 1.15, whiteSpace: "nowrap" }}>{f.value}</Box>}
                {f.lines.filter(Boolean).map((line) => (
                  <Box component="span" key={line} sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3, color: "text.primary" }}>{line}</Box>
                ))}
              </Box>
            </>
          ) : (
            <>
              <Box component="span" sx={{ display: "flex", alignItems: "center", justifyContent: "center", columnGap: "3px", flexWrap: "wrap", maxWidth: "100%", fontSize: 13, fontWeight: 800, lineHeight: 1.2, [NARROW]: { display: "none" } }}>
                <Icon name={f.icon} size={16} />
                {f.tick && <Icon name="ok" size={14} />}
                <Box component="span" sx={oneLine}>{f.short}</Box>
              </Box>
              {[f.shortWhen, f.shortDate].filter(Boolean).map((line) => (
                <Box component="span" key={line} sx={{ ...oneLine, fontSize: 12, fontWeight: 600, lineHeight: 1.25, [NARROW]: { display: "none" } }}>{line}</Box>
              ))}
              {/* narrow row: picture, then the number or a tick */}
              <Box component="span" aria-hidden="true" data-testid={`narrow-${f.key}`} sx={{ display: "none", flexDirection: "column", alignItems: "center", gap: "2px", [NARROW]: { display: "flex" } }}>
                <Icon name={f.icon} size={18} />
                {f.tick && <Icon name="ok" size={15} />}
                {f.narrow && <Box component="span" sx={{ fontSize: 13, fontWeight: 800, whiteSpace: "nowrap", lineHeight: 1.2 }}>{f.narrow}</Box>}
              </Box>
            </>
          );
          const label = [f.word, f.value, ...f.lines].filter(Boolean).join(", ");
          const shared = { "data-testid": `status-${f.key}`, "data-state": f.state, ...(big ? {} : { title: label }) };
          return press ? (
            <ButtonBase key={f.key} focusRipple onClick={press} {...shared} sx={{ ...sx, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" } }}>
              {inside}
            </ButtonBase>
          ) : (
            <Box key={f.key} role="group" aria-label={label} {...shared} sx={sx}>
              {inside}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
