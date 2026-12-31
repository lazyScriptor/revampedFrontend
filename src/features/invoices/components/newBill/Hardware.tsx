import { useRef, useState, type ReactNode } from "react";
import { Box, ButtonBase, Dialog, IconButton, InputBase, Typography, useMediaQuery, useTheme } from "@mui/material";
import { useTranslation } from "react-i18next";
import { BigAction, DialogHead, dialogPaper, Icon } from "@/components/ui/pictures";
import { TouchNumberPad } from "@/features/retail/pos/TouchNumberPad";
import { usePosCartStore } from "../../store/posCartStore";
import { hardwareTotal } from "../../lib/hardware";
import { focusRing, money, NUM, RED } from "./shared";

/** Digits with at most one point and two decimals. */
const clean = (raw: string) => {
  const [whole = "", ...rest] = raw.replace(/[^\d.]/g, "").split(".");
  return whole.slice(0, 7) + (rest.length ? `.${rest.join("").slice(0, 2)}` : "");
};

/** "Item 1": what the customer's bill calls it. */
export function ItemTag({ n }: { n: number }) {
  const { t } = useTranslation();
  return (
    <Box component="span" sx={{ flexShrink: 0, px: "8px", py: "3px", borderRadius: "7px", bgcolor: "surface.muted", color: "text.secondary", fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", ...NUM }}>
      {t("invoices.hardware.item", { n })}
    </Box>
  );
}

function Field({ label, missing, children }: { label: string; missing: boolean; children: ReactNode }) {
  return (
    <Box component="label" sx={{ display: "block" }}>
      <Box component="span" sx={{ display: "block", mb: "5px", fontSize: 14, fontWeight: 700, color: missing ? RED : "text.primary" }}>{label}</Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, height: 56, px: "12px", border: "2px solid", borderColor: missing ? RED : "divider", borderRadius: "12px", bgcolor: "background.paper", color: "text.secondary", fontWeight: 700, "&:focus-within": { borderColor: missing ? RED : "text.primary" } }}>
        {children}
      </Box>
    </Box>
  );
}

function HardwareDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const phone = useMediaQuery(useTheme().breakpoints.down("sm"));
  const items = usePosCartStore((s) => s.hardware);
  const add = usePosCartStore((s) => s.addHardware);
  const remove = usePosCartStore((s) => s.removeHardware);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [tried, setTried] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const noName = !name.trim();
  const noAmount = !(Number(amount) > 0);

  /** Puts what is typed on the bill. False when something is missing (it is then marked). */
  const addTyped = () => {
    if (noName || noAmount) {
      setTried(true);
      (noName ? nameRef : amountRef).current?.focus();
      return false;
    }
    add({ name: name.trim(), amount: Number(amount) });
    setName("");
    setAmount("");
    setTried(false);
    nameRef.current?.focus();
    return true;
  };

  const done = () => {
    // Something typed but not added yet still counts.
    if ((!noName || amount) && !addTyped()) return;
    onClose();
  };

  return (
    <Dialog open onClose={onClose} fullScreen={phone} maxWidth="md" fullWidth aria-labelledby="hardware-title" slotProps={phone ? undefined : { paper: dialogPaper }}>
      <DialogHead id="hardware-title" picture={<Icon name="nut" size={30} />} title={t("invoices.hardware.title")} onClose={onClose} closeLabel={t("common.close")} />
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: "16px", pb: "16px", display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) minmax(0, 1fr)" }, gap: "20px", alignContent: "start" }}>
        <Box component="form" noValidate onSubmit={(e) => { e.preventDefault(); addTyped(); }} sx={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <Field label={t("invoices.hardware.name")} missing={tried && noName}>
            <InputBase
              autoFocus
              fullWidth
              inputRef={nameRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || !noAmount) return;
                e.preventDefault();
                if (!noName) amountRef.current?.focus();
              }}
              slotProps={{ input: { maxLength: 80, autoComplete: "off", enterKeyHint: "next" } }}
              sx={{ fontSize: 18, fontWeight: 700, color: "text.primary" }}
            />
          </Field>
          <Field label={t("invoices.hardware.amount")} missing={tried && noAmount}>
            <span aria-hidden="true">Rs.</span>
            <InputBase
              fullWidth
              inputRef={amountRef}
              value={amount}
              placeholder="0"
              onChange={(e) => setAmount(clean(e.target.value))}
              slotProps={{ input: { inputMode: "decimal", autoComplete: "off", enterKeyHint: "done" } }}
              sx={{ "& input": { p: 0, textAlign: "right", fontSize: 27, fontWeight: 800, color: "text.primary", ...NUM } }}
            />
          </Field>
          {!phone && <TouchNumberPad value={amount} onChange={(v) => setAmount(clean(v))} />}
          <BigAction type="submit" tone="soft" icons={[<Icon key="plus" name="plus" size={24} />]} label={t("common.add")} sx={{ flex: "none" }} />
        </Box>

        <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          <Typography component="h3" sx={{ fontSize: 14, fontWeight: 700, mb: "5px" }}>{t("invoices.hardware.onBill")}</Typography>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, flex: 1 }}>
            {items.length === 0 && (
              <Box component="li" sx={{ py: "20px", textAlign: "center", color: "text.secondary", fontSize: 14, border: "2px dashed", borderColor: "divider", borderRadius: "12px" }}>{t("invoices.hardware.none")}</Box>
            )}
            {items.map((item, i) => (
              <Box component="li" key={item.id} data-testid="hardware-line" sx={{ display: "flex", alignItems: "center", gap: "10px", minHeight: 52, borderBottom: "1px solid", borderColor: "divider" }}>
                <ItemTag n={i + 1} />
                <Box sx={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 700, overflowWrap: "anywhere" }}>{item.name}</Box>
                <Box component="b" sx={{ fontSize: 17, ...NUM }}>{money(item.amount)}</Box>
                <IconButton aria-label={`${t("common.remove")} ${item.name}`} onClick={() => remove(item.id)} sx={{ width: 44, height: 44, mr: "-6px" }}>
                  <Icon name="bin" size={20} />
                </IconButton>
              </Box>
            ))}
          </Box>
          <Typography sx={{ mt: "12px", fontSize: 13, color: "text.secondary" }}>{t("invoices.hardware.nameStays")}</Typography>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", my: "10px", fontWeight: 700, color: "text.secondary" }}>
            {t("invoices.newBill.total")}
            <Box component="b" data-testid="hardware-total" sx={{ fontSize: 28, lineHeight: 1.15, color: "text.primary", ...NUM }}>{money(hardwareTotal(items))}</Box>
          </Box>
          <BigAction label={t("invoices.hardware.done")} icons={[<Icon key="ok" name="ok" size={26} />]} onClick={done} sx={{ flex: "none" }} />
        </Box>
      </Box>
    </Dialog>
  );
}

/** The strip under the machines: opens the small screen where hardware is typed. */
export function HardwareBar() {
  const { t } = useTranslation();
  const items = usePosCartStore((s) => s.hardware);
  const [open, setOpen] = useState(false);
  return (
    <>
      <ButtonBase
        focusRipple
        data-testid="hardware-bar"
        onClick={() => setOpen(true)}
        sx={{ flexShrink: 0, minHeight: 58, px: "14px", gap: "10px", justifyContent: "flex-start", borderTop: "1px solid", borderColor: "divider", bgcolor: "background.paper", fontSize: 16, fontWeight: 800, textAlign: "left", "&:hover": { bgcolor: "surface.muted" }, ...focusRing, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "-3px" } }}
      >
        <Icon name="nut" size={26} />
        <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{t(items.length > 0 ? "invoices.hardware.short" : "invoices.hardware.title")}</Box>
        {items.length > 0 && (
          <>
            <Box component="span" sx={{ minWidth: 26, height: 26, px: "7px", borderRadius: "13px", bgcolor: "secondary.main", color: "secondary.contrastText", fontSize: 14, lineHeight: "26px", textAlign: "center", ...NUM }}>{items.length}</Box>
            <Box component="span" sx={{ fontSize: 18, ...NUM }}>{money(hardwareTotal(items))}</Box>
          </>
        )}
        {items.length === 0 && (
          <Box component="span" sx={{ width: 38, height: 38, borderRadius: "10px", display: "grid", placeItems: "center", bgcolor: "surface.muted" }}>
            <Icon name="plus" size={20} />
          </Box>
        )}
      </ButtonBase>
      {open && <HardwareDialog onClose={() => setOpen(false)} />}
    </>
  );
}
