// The drawn pages: how days become money, the traffic light, the grey button, and Nimal's story.
import type { ReactNode } from "react";
import { Box } from "@mui/material";
import { TONE } from "@/app/tones";
import { Icon, LetterFace, MachinePicture, type IconName } from "@/components/ui/pictures";
import { usePlanChecker } from "@/features/plan/usePlan";
import { Shot } from "./Picture";
import { say, Words } from "./words";
import type { Drawing, Lang, Txt } from "./types";

const num = { fontVariantNumeric: "tabular-nums" } as const;
const card = { borderRadius: "18px", border: "2px solid", borderColor: "divider", p: { xs: "12px", sm: "16px" } } as const;
const rs = (n: number) => n.toLocaleString("en-LK");

const Mixer = ({ size }: { size?: number }) => <MachinePicture name="Concrete Mixer" size={size} />;
const Scaffold = ({ size }: { size?: number }) => <MachinePicture name="Scaffold" seed={5} size={size} />;

/** Seven days of one scaffold: one price for five, then a little each day. */
function Days({ lang }: { lang: Lang }) {
  const box = { borderRadius: "10px", minHeight: 58, display: "grid", placeItems: "center", fontWeight: 900, fontSize: 18, ...num } as const;
  return (
    <Box sx={card}>
      <Box sx={{ display: "flex", alignItems: "center", gap: "12px", mb: "12px", fontSize: 18, fontWeight: 800 }}>
        <Scaffold size={48} />
        {say(["පලංචියක් දවස් 7කට ගත්තොත්?", "One scaffold for 7 days?"], lang)}
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: "6px" }}>
        {[1, 2, 3, 4, 5, 6, 7].map((d) => <Box key={d} sx={{ ...box, bgcolor: d < 6 ? TONE.goodSoft : TONE.warnSoft, color: d < 6 ? TONE.good : TONE.warn }}>{d}</Box>)}
        <Box sx={{ gridColumn: "1 / 6", textAlign: "center", borderTop: "4px solid", borderColor: TONE.good, color: TONE.good, pt: "6px", fontWeight: 900, fontSize: { xs: 15, sm: 18 }, ...num }}>
          {say(["මුල් දවස් 5ට", "First 5 days"], lang)}<br />{say(["රු.", "Rs."], lang)} 250
        </Box>
        {[6, 7].map((d) => <Box key={d} sx={{ textAlign: "center", borderTop: "4px solid", borderColor: TONE.warn, color: TONE.warn, pt: "6px", fontWeight: 900, fontSize: { xs: 15, sm: 18 }, ...num }}>+50</Box>)}
      </Box>
      <Box sx={{ mt: "12px", p: "10px", borderRadius: "12px", bgcolor: "surface.muted", textAlign: "center", fontSize: { xs: 20, sm: 26 }, fontWeight: 900, ...num }}>250 + 50 + 50 = {say(["රු.", "Rs."], lang)} 350</Box>
    </Box>
  );
}

const Part = ({ picture, name, amount, sign, tone }: { picture: ReactNode; name: string; amount: number; sign?: string; tone?: string }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: "12px", py: "7px", fontSize: { xs: 17, sm: 19 }, fontWeight: 700 }}>
    <Box sx={{ width: 50, display: "grid", placeItems: "center", color: tone }}>{picture}</Box>
    <Box sx={{ flex: 1, minWidth: 0 }}>{name}</Box>
    <Box sx={{ fontWeight: 900, fontSize: { xs: 20, sm: 23 }, color: tone, ...num }}>{sign}{rs(amount)}</Box>
  </Box>
);

/** Nimal's bill as a school sum. */
function Sum({ lang }: { lang: Lang }) {
  const allowed = usePlanChecker();
  const lorry = allowed("invoices.transport") ? 1500 : 0;
  const cut = allowed("invoices.discount") ? 500 : 0;
  const total = 8000 + lorry - cut;
  const line = { borderTop: "3px solid", borderColor: "text.primary" } as const;
  return (
    <Box sx={{ ...card, maxWidth: 560 }}>
      <Part picture={<Mixer size={44} />} name={say(["මික්සර් එක (3,500 × දවස් 2)", "Mixer (3,500 × 2 days)"], lang)} amount={7000} />
      <Part picture={<Scaffold size={44} />} name={say(["පලංචි 4 (250 × 4)", "4 scaffolds (250 × 4)"], lang)} amount={1000} sign="+ " />
      {lorry > 0 && <Part picture={<Icon name="truck" size={34} />} name={say(["ලොරි ගාන", "Lorry"], lang)} amount={lorry} sign="+ " />}
      {cut > 0 && <Part picture={<Icon name="cut" size={34} />} name={say(["වට්ටම", "Discount"], lang)} amount={cut} sign="− " />}
      <Box sx={line}><Part picture={<Icon name="list" size={34} />} name={say(["එකතුව", "Total"], lang)} amount={total} sign="= " /></Box>
      <Part picture={<Icon name="cash" size={34} />} name={say(["දැන් දුන්නා", "Paid now"], lang)} amount={5000} sign="− " tone={TONE.good} />
      <Box sx={line}><Part picture={<Icon name="clock" size={34} />} name={say(["තව දෙන්න තියෙනවා", "Still to pay"], lang)} amount={total - 5000} sign="= " tone={TONE.bad} /></Box>
    </Box>
  );
}

/** Green, yellow, red: what the app shows and what to do. */
function Lights({ lang }: { lang: Lang }) {
  const rows: { colour: string; shot: string; does: Txt; text: Txt }[] = [
    { colour: "#16A34A", shot: "risk-green", does: ["යන්න!", "Go!"], text: ["පරක්කු ණයක් නෑ. බඩු දෙන්න.", "No late money. Give the machines."] },
    { colour: "#FACC15", shot: "risk-yellow", does: ["පරිස්සමින්!", "Careful!"], text: ["පරණ සල්ලි තියෙනවා. ඒක ඉල්ලලා අරගෙන, පස්සේ දෙන්න.", "They owe old money. Ask for it first, then give."] },
    { colour: "#DC2626", shot: "risk-red", does: ["නවතින්න!", "Stop!"], text: ["දෙන්න එපා. ඉස්සෙල්ලා අයිතිකාරයාට කතා කරන්න.", "Don't give. Call the owner first."] },
  ];
  return (
    <Box sx={{ display: "grid", gap: "10px" }}>
      {rows.map((r, i) => (
        <Box key={r.shot} sx={{ ...card, display: "grid", gridTemplateColumns: { xs: "auto 1fr", md: "auto 1fr 250px" }, alignItems: "center", gap: "16px" }}>
          <Box aria-hidden sx={{ bgcolor: "#1F2937", borderRadius: "20px", p: "7px", display: "grid", gap: "5px" }}>
            {rows.map((x, n) => <Box key={x.shot} sx={{ width: 26, height: 26, borderRadius: "50%", bgcolor: n === 2 - i ? r.colour : "#4B5563", boxShadow: n === 2 - i ? `0 0 14px ${r.colour}` : "none" }} />)}
          </Box>
          <Box>
            <Box sx={{ fontSize: 22, fontWeight: 900 }}>{say(r.does, lang)}</Box>
            <Box sx={{ fontSize: 17, fontWeight: 600, lineHeight: 1.5 }}>{say(r.text, lang)}</Box>
          </Box>
          <Box sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}><Shot name={r.shot} lang={lang} alt={say(r.does, lang)} /></Box>
        </Box>
      ))}
    </Box>
  );
}

/** The word on the grey button, and what it wants. */
function Grey({ lang }: { lang: Lang }) {
  const allowed = usePlanChecker();
  const rows: { shot: string; text: Txt; feature?: string }[] = [
    { shot: "give-who", text: ["කෙනෙක් තෝරලා නෑ. වමේ කොටුවෙන් එයාව හොයන්න.", "No person yet. Find them in the left box."] },
    { shot: "give-what", text: ["මැෂින් එකක් නෑ. මැද කොටුවේ පින්තූරයක් ඔබන්න.", "No machine yet. Press a picture in the middle box."] },
    { shot: "give-day", feature: "invoices.return_day", text: ["ආපහු ගේන දවසක් අඩුයි. + දවස් ඔබන්න.", "A return day is missing. Press + days."] },
    { shot: "give-why", feature: "invoices.discount", text: ["වට්ටමට හේතුවක් නෑ. හේතුව තෝරන්න.", "The discount has no reason. Choose one."] },
    { shot: "give-ready", text: ["ඔක්කොම හරි! දැන් ඔබන්න.", "All ready! Press it now."] },
  ];
  return (
    <Box sx={{ display: "grid", gap: "8px" }}>
      {rows.filter((r) => !r.feature || allowed(r.feature)).map((r) => (
        <Box key={r.shot} sx={{ ...card, p: "10px 14px", display: "grid", gridTemplateColumns: { xs: "1fr", sm: "230px auto 1fr" }, alignItems: "center", gap: { xs: "8px", sm: "14px" } }}>
          <Shot name={r.shot} lang={lang} alt="" bare />
          <Box aria-hidden sx={{ display: { xs: "none", sm: "block" }, lineHeight: 0 }}><Icon name="go" size={26} /></Box>
          <Box sx={{ fontSize: 17.5, fontWeight: 700, lineHeight: 1.5 }}>{say(r.text, lang)}</Box>
        </Box>
      ))}
    </Box>
  );
}

/** What each colour of the three boxes means. */
function Boxes({ lang }: { lang: Lang }) {
  const rows: { bg: string; ink: string; icon: IconName; name: Txt; text: Txt }[] = [
    { bg: TONE.badSoft, ink: TONE.bad, icon: "broke", name: ["රතු", "Red"], text: ["දැන්ම බලන්න! සල්ලි අඩුයි, නැත්නම් මැෂින් එක පරක්කුයි.", "Look now! Money is missing or a machine is late."] },
    { bg: TONE.warnSoft, ink: TONE.warn, icon: "clock", name: ["කහ", "Yellow"], text: ["තාම තියෙනවා. මැෂින් එක එළියේ, නැත්නම් හැඳුනුම්පත අපි ළඟ.", "Not finished. A machine is outside, or we have the ID card."] },
    { bg: TONE.goodSoft, ink: TONE.good, icon: "ok", name: ["කොළ", "Green"], text: ["ඉවරයි. කරන්න දෙයක් නෑ.", "Done. Nothing to do."] },
  ];
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: "10px" }}>
      {rows.map((r) => (
        <Box key={r.name[1]} sx={{ borderRadius: "18px", p: "14px", bgcolor: r.bg, color: r.ink, textAlign: "center" }}>
          <Box sx={{ display: "grid", placeItems: "center" }}><Icon name={r.icon} size={36} /></Box>
          <Box sx={{ fontSize: 22, fontWeight: 900 }}>{say(r.name, lang)}</Box>
          <Box sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1.5 }}>{say(r.text, lang)}</Box>
        </Box>
      ))}
    </Box>
  );
}

const Bubble = ({ children }: { children: ReactNode }) => (
  <Box sx={{ borderRadius: "14px", bgcolor: "#fff", color: "#0F172A", p: "8px 12px", fontSize: 16, fontWeight: 700, lineHeight: 1.45, boxShadow: "0 2px 6px rgba(0,0,0,.14)" }}>{children}</Box>
);

/** One whole bill as a comic. */
function Story({ lang }: { lang: Lang }) {
  const allowed = usePlanChecker();
  const lorry = allowed("invoices.transport") ? 1500 : 0;
  const cut = allowed("invoices.discount") ? 500 : 0;
  const total = 8000 + lorry - cut;
  const face = <LetterFace name={lang === "si" ? "නිමල්" : "Nimal"} seed={31} size={60} />;
  const money = (n: number) => `${lang === "si" ? "රු." : "Rs."} ${rs(n)}`;
  const frames: { bg: string; art: ReactNode; words: Txt; does: Txt; sum?: number; show?: boolean }[] = [
    { bg: "#FFE9B8", art: face, words: ["“මට මික්සර් එකකුයි පලංචි 4කුයි ඕන!”", "“I need a mixer and 4 scaffolds!”"], does: ["නිමල්ගේ නම හොයලා තේරුවා. කොළ පාටයි!", "We found Nimal and pressed the name. Green!"] },
    { bg: "#E9DDFB", art: <><Mixer size={60} /><Scaffold size={60} /><b>×4</b></>, words: ["“මේ දෙක නේද?”", "“These two, right?”"], does: ["පින්තූර දෙක එබුවා. පලංචි 4ක් කළා.", "We pressed both pictures and made the scaffolds 4."] },
    { bg: "#FBD9E7", art: <><Icon name="cal" size={58} /><b>2</b></>, words: ["“දවස් දෙකකින් ගේනවා.”", "“I'll bring them in two days.”"], does: ["දෙකටම දවස් 2 දැම්මා.", "We put 2 days on both."], sum: 8000 },
    { bg: "#D5EFE9", art: <Icon name="truck" size={66} />, words: ["“ගෙදරටම එවන්න පුළුවන්ද?”", "“Can you send it to my house?”"], does: ["ලොරි ගාන 1,500 එකතු කළා.", "We added 1,500 for the lorry."], sum: 8000 + lorry, show: lorry > 0 },
    { bg: "#FDE2CC", art: <Icon name="cut" size={62} />, words: ["“මම හැමදාම එන කෙනෙක්නේ!”", "“I come here all the time!”"], does: ["500ක වට්ටමක් දුන්නා. හේතුවත් තේරුවා.", "We gave 500 off and chose the reason."], sum: total, show: cut > 0 },
    { bg: "#D3F0DC", art: <Icon name="cash" size={66} />, words: ["“දැන් 5,000ක් දෙන්නම්.”", "“I'll give 5,000 now.”"], does: [`5,000 නෝට්ටුව එබුවා. ඉතිරි ${rs(total - 5000)}යි.`, `We pressed the 5,000 note. ${rs(total - 5000)} is left.`], sum: total },
    { bg: "#DCE5F1", art: <Icon name="nic" size={62} />, words: ["“මෙන්න මගේ හැඳුනුම්පත.”", "“Here is my ID card.”"], does: ["ඒක කඩේ තියාගත්තා. කොටුව කළු පාටයි.", "We kept it in the shop. The box is dark."], show: allowed("invoices.held_id") },
    { bg: "#FFE08A", art: <>{face}<Icon name="ok" size={56} /></>, words: ["“ස්තූතියි! දවස් දෙකකින් හම්බෙමු!”", "“Thank you! See you in two days!”"], does: ["දෙන්න එබුවා. බිල මුද්‍රණය කළා. අත්සන් ගත්තා. ඉවරයි!", "We pressed Give, printed the bill and got it signed. Done!"] },
  ];
  return (
    <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "repeat(4, 1fr)" }, gap: "12px" }}>
      {frames.filter((f) => f.show !== false).map((f, i) => (
        <Box component="li" key={f.words[1]} sx={{ borderRadius: "18px", overflow: "hidden", border: "3px solid", borderColor: "text.primary", display: "flex", flexDirection: "column", bgcolor: "background.paper" }}>
          <Box sx={{ position: "relative", bgcolor: f.bg, color: "#0F172A", p: "12px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}>
            <Bubble>{say(f.words, lang)}</Bubble>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", fontSize: 30, fontWeight: 900, minHeight: 68, ...num }}>{f.art}</Box>
            {f.sum !== undefined && <Box sx={{ alignSelf: "center", px: "12px", py: "3px", borderRadius: "10px", bgcolor: "#0F172A", color: "#fff", fontWeight: 900, fontSize: 17, ...num }}>{money(f.sum)}</Box>}
          </Box>
          <Box sx={{ p: "10px 12px", display: "flex", gap: "10px", fontSize: 16, fontWeight: 700, lineHeight: 1.45 }}>
            <Box sx={{ flexShrink: 0, width: 28, height: 28, borderRadius: "50%", bgcolor: "primary.main", color: "primary.contrastText", display: "grid", placeItems: "center", fontWeight: 900, ...num }}>{i + 1}</Box>
            <Box><Words text={f.does} lang={lang} /></Box>
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** Why settling is needed: one person, three bills, and one that gets missed. */
function ManyBills({ lang }: { lang: Lang }) {
  const bills = [5000, 6000, 4000];
  const missed = bills[2];
  const total = bills.reduce((a, b) => a + b, 0);
  const paper = (n: number, lost = false) => (
    <Box key={n} sx={{ flex: "0 1 62px", py: "6px", borderRadius: "8px", textAlign: "center", bgcolor: lost ? "transparent" : "#fff", border: "2px", borderStyle: lost ? "dashed" : "solid", borderColor: lost ? "#B91C1C" : "#0F172A", color: lost ? "#B91C1C" : "#0F172A" }}>
      <Box sx={{ display: "grid", placeItems: "center" }}><Icon name={lost ? "x" : "list"} size={22} /></Box>
      <Box sx={{ fontSize: { xs: 12, sm: 14 }, fontWeight: 900, ...num }}>{rs(n)}</Box>
    </Box>
  );
  const sum = (n: number, bg: string) => <Box sx={{ px: "12px", py: "2px", borderRadius: "10px", bgcolor: bg, color: "#fff", fontSize: 18, fontWeight: 900, ...num }}>{say(["රු.", "Rs."], lang)} {rs(n)}</Box>;
  const row = { display: "flex", justifyContent: "center", alignItems: "center", gap: "6px", width: "100%" } as const;
  const frames: { bg: string; art: ReactNode; text: Txt }[] = [
    { bg: "#FFE9B8", art: <><LetterFace name={lang === "si" ? "සුනිල්" : "Sunil"} seed={31} size={46} /><Box sx={row}>{bills.map((n) => paper(n))}</Box></>, text: ["සුනිල් බිල් 3කට මැෂින් ගත්තා. අද ඔක්කොම ගෙනල්ලා අහනවා: “කීයක් දෙන්නද?”", "Sunil took machines on 3 bills. Today they all came back. “How much do I pay?”"] },
    { bg: "#FDE2CC", art: <><Box sx={row}>{paper(bills[0])}{paper(bills[1])}{paper(missed, true)}</Box>{sum(total - missed, "#0F172A")}</>, text: ["කැෂියර් බිල් එකින් එක ඇරලා එකතු කළා. එක බිලක් මඟ ඇරුණා!", "The cashier opened the bills one by one and added them. One bill was missed!"] },
    { bg: "#FBD5D5", art: <><Box sx={{ color: "#B91C1C", lineHeight: 0 }}><Icon name="broke" size={46} /></Box>{sum(missed, "#B91C1C")}</>, text: ["සුනිල් ගෙවලා ගියා. කඩේට රු. 4,000ක් අඩුයි. දැන් ඉල්ලන්නත් ලැජ්ජයි.", "Sunil paid and left. The shop is short by Rs. 4,000. Now it is hard to ask."] },
    { bg: "#CFEFDA", art: <><Box sx={row}>{bills.map((n) => paper(n))}</Box>{sum(total, "#047857")}</>, text: ["ගණන් බේරන්න එබුවා නම්? බිල් 3ම එකට, හරි ගාණ එක පාර. එකක්වත් මඟ ඇරෙන්නේ නෑ!", "And with Settle? All 3 bills together, the right total, paid once. Nothing is missed!"] },
  ];
  return (
    <Box data-testid="why-story">
      <Box component="h3" sx={{ m: "0 0 10px", fontSize: { xs: 19, sm: 22 }, fontWeight: 900, lineHeight: 1.4 }}>{say(["ඇයි මේක ඕන? සුනිල්ගේ කතාව", "Why do we need this? Sunil's story"], lang)}</Box>
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gridTemplateColumns: { xs: "1fr 1fr", lg: "repeat(4, 1fr)" }, gap: { xs: "8px", sm: "12px" } }}>
        {frames.map((f, i) => (
          <Box component="li" key={f.text[1]} sx={{ borderRadius: "18px", overflow: "hidden", border: "2px solid", borderColor: "divider", display: "flex", flexDirection: "column", minWidth: 0 }}>
            <Box aria-hidden sx={{ bgcolor: f.bg, color: "#0F172A", p: "12px 8px", minHeight: 132, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "10px" }}>{f.art}</Box>
            <Box sx={{ p: { xs: "8px 10px", sm: "10px 12px" }, fontSize: { xs: 14.5, sm: 16 }, fontWeight: 700, lineHeight: 1.5, color: "text.primary" }}>{i + 1}. {say(f.text, lang)}</Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

const ALL: Record<Drawing, (p: { lang: Lang }) => ReactNode> = { days: Days, sum: Sum, lights: Lights, grey: Grey, boxes: Boxes, story: Story, manyBills: ManyBills };

export function Draw({ draw, lang }: { draw: Drawing; lang: Lang }) {
  const One = ALL[draw];
  return <One lang={lang} />;
}
