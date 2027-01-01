import { useState } from "react";
import { Box, ButtonBase, IconButton, Switch, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, MachinePicture, Stepper } from "@/components/ui/pictures";
import { EquipmentNumberBadge } from "@/features/equipment/components/EquipmentNumberBadge";
import { dayMonth } from "./days";
import { addDaysLocal, calculateLineMath, compareDateStr, todayLocalStr, type CartItem } from "../PosLedgerPanel";
import { focusRing, money, NUM } from "./shared";

interface Props {
  item: CartItem;
  onUpdate: (field: keyof CartItem, value: any) => void;
  onUpdateMany: (updates: Partial<CartItem>) => void;
  onRemove: () => void;
  onTogglePricing: () => void;
  onToggleLate: () => void;
}

const FIELD = { "& input": { fontWeight: 700, ...NUM } } as const;

/** One machine on the new bill: − + for how many and how long; a tap on the price shows the rest. */
export function RentalLine({ item, onUpdate, onUpdateMany, onRemove, onTogglePricing, onToggleLate }: Props) {
  const { t, i18n } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const { totalDays, lineCost, calculationText } = calculateLineMath(item);
  const daily = item.pricing_mode === "daily";
  const returnBeforeBorrow = item.track_overdue && compareDateStr(item.expected_return_date, item.borrow_date) < 0;
  const open = expanded || returnBeforeBorrow;
  const day = (value: string) => (value === todayLocalStr() ? t("time.today") : dayMonth(value, i18n.language));

  return (
    <Box data-testid="rental-line" sx={{ border: "1px solid", borderColor: "divider", borderRadius: "14px", bgcolor: "background.paper" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 10px", p: "10px" }}>
        <MachinePicture name={item.equipment_name} imageUrl={item.image_url} seed={item.equipment_id} size={56} />
        <Box sx={{ flex: "1 1 110px", minWidth: 0 }}>
          <Box sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1.25, overflowWrap: "anywhere" }}>
            {item.equipment_name}
            {item.equipment_name_si && (
              <Box component="span" sx={{ display: "block", fontSize: 13, fontWeight: 600, color: "text.secondary" }}>{item.equipment_name_si}</Box>
            )}
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", fontSize: 13, color: "text.secondary", ...NUM }}>
            {item.serial_number && <EquipmentNumberBadge value={item.serial_number} size="sm" />}
            <span>
              {day(item.borrow_date)} → {item.track_overdue ? day(item.expected_return_date) : t("invoices.newBill.noReturnDate")}
            </span>
          </Box>
        </Box>
        <ButtonBase
          aria-label={`${t("invoices.newBill.changePrice")}: ${money(lineCost)}`}
          aria-expanded={open}
          onClick={() => setExpanded(!expanded)}
          sx={{ ml: "auto", minHeight: 44, minWidth: 78, justifyContent: "flex-end", px: "2px", fontSize: 20, fontWeight: 800, borderBottom: "2px dotted var(--gg-grey, #94A3B8)", ...NUM, ...focusRing }}
        >
          {money(lineCost)}
        </ButtonBase>
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", width: "100%" }}>
          <Stepper
            label={t("common.qty")}
            value={item.borrow_quantity}
            typedMin={1}
            max={item.is_bulk_item ? item.available_qty : 1}
            onChange={(qty) => (qty < 1 ? onRemove() : onUpdate("borrow_quantity", qty))}
          />
          {item.track_overdue ? (
            <Stepper
              label={t("invoices.newBill.days")}
              unit={t(totalDays === 1 ? "invoices.newBill.day" : "invoices.newBill.days")}
              value={totalDays}
              min={1}
              max={999}
              onChange={(days) => onUpdate("expected_return_date", addDaysLocal(item.borrow_date, days))}
            />
          ) : (
            <ButtonBase
              onClick={onToggleLate}
              aria-label={t("invoices.newBill.addReturnDate")}
              sx={{ display: "flex", gap: "6px", height: 46, px: "12px", borderRadius: "10px", bgcolor: "surface.muted", fontSize: 14, fontWeight: 700, ...focusRing }}
            >
              <Icon name="cal" size={18} />
              <Icon name="plus" size={16} />
              {t("invoices.newBill.days")}
            </ButtonBase>
          )}
          <IconButton aria-label={t("common.remove")} onClick={onRemove} sx={{ ml: "auto", width: 44, height: 44, color: "text.secondary" }}>
            <Icon name="x" size={20} />
          </IconButton>
        </Box>
      </Box>

      {open && (
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(130px, 100%), 1fr))", gap: "10px", p: "12px 10px 10px", borderTop: "1px solid", borderColor: "divider", bgcolor: "surface.muted", borderRadius: "0 0 14px 14px", "& .MuiOutlinedInput-root": { bgcolor: "background.paper" } }}>
          <TextField
            type="date"
            size="small"
            label={t("invoices.newBill.givenOn")}
            value={item.borrow_date}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={FIELD}
            onChange={(e) => {
              const next = e.target.value;
              if (!item.track_overdue) {
                // Tracking off: Due Back follows Dispatch so cost stays a single-day base fee.
                onUpdateMany({ borrow_date: next, expected_return_date: next });
              } else if (compareDateStr(next, item.expected_return_date) > 0) {
                // Tracking on: pushing Dispatch past Due Back moves Due Back to Dispatch + 1.
                onUpdateMany({ borrow_date: next, expected_return_date: addDaysLocal(next, 1) });
              } else {
                onUpdate("borrow_date", next);
              }
            }}
          />
          {item.track_overdue && (
            <TextField
              type="date"
              size="small"
              label={t("invoices.PosLedgerPanel.dueBack")}
              value={item.expected_return_date}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: item.borrow_date } }}
              onChange={(e) => onUpdate("expected_return_date", e.target.value)}
              error={returnBeforeBorrow}
              helperText={returnBeforeBorrow ? t("invoices.PosLedgerPanel.mustBeOnOrAfter") : undefined}
              sx={FIELD}
            />
          )}
          <TextField
            type="number"
            size="small"
            label={daily ? t("invoices.PosLedgerPanel.rateDay") : t("invoices.newBill.base")}
            value={item.locked_base_price}
            sx={FIELD}
            onChange={(e) => {
              const val = parseFloat(e.target.value) || 0;
              if (daily) onUpdateMany({ locked_base_price: val, locked_extra_daily_rate: val, locked_minimum_days: 1 });
              else onUpdate("locked_base_price", val);
            }}
          />
          {!daily && (
            <>
              <TextField type="number" size="small" label={t("invoices.newBill.cover")} value={item.locked_minimum_days} sx={FIELD} onChange={(e) => onUpdate("locked_minimum_days", parseInt(e.target.value) || 1)} />
              <TextField type="number" size="small" label={t("invoices.newBill.extra")} value={item.locked_extra_daily_rate} sx={FIELD} onChange={(e) => onUpdate("locked_extra_daily_rate", parseFloat(e.target.value) || 0)} />
            </>
          )}
          <Box component="label" sx={{ display: "flex", alignItems: "center", gap: "4px", minHeight: 44, fontSize: 14, fontWeight: 700 }}>
            <Switch color="secondary" checked={item.track_overdue} onChange={onToggleLate} />
            {t("invoices.newBill.lateFee")}
          </Box>
          <ButtonBase onClick={onTogglePricing} sx={{ minHeight: 44, px: "8px", borderRadius: "8px", fontSize: 13, fontWeight: 700, textDecoration: "underline", ...focusRing }}>
            {daily ? t("invoices.PosLedgerPanel.switchToTiered") : t("invoices.PosLedgerPanel.switchToDaily")}
          </ButtonBase>
          <Box sx={{ gridColumn: "1 / -1", fontSize: 13, color: "text.secondary", ...NUM }}>
            {totalDays}d · {t("invoices.PosLedgerPanel.unitsCount", { count: item.borrow_quantity })} · {calculationText}
          </Box>
        </Box>
      )}
    </Box>
  );
}
