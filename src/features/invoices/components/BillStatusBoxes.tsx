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
  word: string;
  value: string;
  lines: string[];
}

const figure = (n: number) => (Math.round(n * 100) / 100).toLocaleString("en-LK");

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
      shortWhen: word,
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
    shortWhen: id.state === "back" && id.returnedAt ? at(id.returnedAt) : idWord,
    word: idWord,
    value: "",
    lines: [id.state === "none" ? "" : idName, id.state === "back" ? at(id.returnedAt) : ""],
  };

  return [moneyFace, machineFace, idFace];
}

/** Money, machines, ID card: the whole bill in three coloured boxes. Always icon + word. */
export function BillStatusBoxes({ invoice, size, onPress }: Props) {
  const faces = useFaces(billStatus(invoice), size);
  const big = size === "big";
  return (
    <Box data-testid="bill-status" data-size={size} sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: big ? "8px" : "5px", width: "100%" }}>
      {faces.map((f) => {
        const press = big ? onPress?.[f.key] : undefined;
        const sx = {
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          gap: big ? "3px" : "1px",
          minWidth: 0,
          minHeight: big ? 92 : 46,
          px: big ? "6px" : "3px",
          py: big ? "10px" : "4px",
          borderRadius: big ? "12px" : "9px",
          textAlign: "center",
          fontVariantNumeric: "tabular-nums",
          overflowWrap: "anywhere",
          ...COLOURS[f.tone],
        } as const;
        const inside = big ? (
          <>
            <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <Icon name={f.icon} size={28} />
              {f.tick && <Icon name="ok" size={20} />}
            </Box>
            <Box component="span" sx={{ fontSize: 14, fontWeight: 800, lineHeight: 1.2 }}>{f.word}</Box>
            {f.value && <Box component="span" sx={{ fontSize: 20, fontWeight: 800, lineHeight: 1.15 }}>{f.value}</Box>}
            {f.lines.filter(Boolean).map((line) => (
              <Box component="span" key={line} sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3, color: "text.primary" }}>{line}</Box>
            ))}
          </>
        ) : (
          <>
            <Box component="span" sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "3px", flexWrap: "wrap", fontSize: 13, fontWeight: 800, lineHeight: 1.2 }}>
              <Icon name={f.icon} size={16} />
              {f.tick && <Icon name="ok" size={14} />}
              <span>{f.short}</span>
            </Box>
            {f.shortWhen && <Box component="span" sx={{ fontSize: 12, fontWeight: 600, lineHeight: 1.25 }}>{f.shortWhen}</Box>}
          </>
        );
        const label = [f.word, f.value, ...f.lines].filter(Boolean).join(", ");
        const shared = { "data-testid": `status-${f.key}`, "data-state": f.state };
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
  );
}
