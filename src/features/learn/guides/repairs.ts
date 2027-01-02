import type { Guide } from "../types";

export const repairsGuide: Guide = {
  id: "repairs",
  icon: "broke",
  tab: "nav.maintenance",
  group: "machines",
  feature: "maintenance",
  can: "equipment:view",
  screens: [{ path: "/maintenance" }],
  title: ["කැඩුණු මැෂින් හදමු", "Fixing broken machines"],
  say: ["කැඩුණු එකක් රාක්කෙට දැම්මොත් කඩේ නම කැඩෙනවා!", "Put a broken one back on the shelf and you break the shop's name!"],
  story: {
    title: ["ඇයි මේක ඕන? රත් වුණ බ්‍රේකර් එක", "Why do we need this? The hot breaker"],
    frames: [
      { mood: "start", art: [{ machine: "Breaker" }, { icon: "broke" }], text: ["බ්‍රේකර් එක ආපහු ආවේ රත් වෙලා. කැෂියර් කාටවත් කිව්වේ නෑ. රාක්කෙට දැම්මා.", "The breaker came back hot. The cashier told nobody and put it on the shelf."] },
      { mood: "think", art: [{ face: ["කමල්", "Kamal"] }, { machine: "Breaker" }], text: ["පහුවදා කමල් ඒක අරන් ගියා. වැඩේ මැදදී නැවතුණා!", "The next day Kamal took it. It stopped in the middle of the job!"] },
      { mood: "bad", art: [{ icon: "who" }, { money: 2500 }], text: ["මිනිස්සු 5කගේ වැඩ නැවතුණා. කමල්ට සල්ලි ආපහු දුන්නා. ආයෙත් එන්නේ නෑ කිව්වා.", "Five workers stood idle. Kamal got the money back, and said “never again”."] },
      { mood: "good", art: [{ icon: "what" }, { icon: "ok" }], text: ["කැඩිලා කියලා දැම්මා නම්? හදනකල් කාටවත් දෙන්න බෑ. හැදුවම තනියම ආයෙත් එනවා!", "And if it was marked as broken? Nobody can rent it until it is fixed. Then it comes back by itself!"] },
    ],
  },
  stations: [
    { icon: "broke", colour: "#B45309", lesson: "mark", title: ["කැඩිලා කියන්න", "Say it is broken"], text: ["ආපහු ගන්නකොටම", "As you take it back"] },
    { icon: "who", colour: "#7C3AED", lesson: "give", title: ["හදන කෙනාට දෙන්න", "Give it to a fixer"], text: ["කවුද හදන්නේ?", "Who will fix it?"] },
    { icon: "ok", colour: "#BE185D", lesson: "done", title: ["හැදුවා!", "Fixed!"], text: ["ආයෙත් දෙන්න පුළුවන්", "Ready to rent again"] },
  ],
  lessons: [
    {
      id: "mark",
      icon: "broke",
      title: ["කැඩිලා කියලා දාමු", "Mark it as broken"],
      pose: "stop",
      say: ["ආපහු ගන්නකොට දාලා බලන්න. වැඩ කරන්නේ නැත්නම් මෙතනට එවන්න.", "Switch it on as you take it back. If it does not work, send it here."],
      blocks: [
        { kind: "tip", tone: "good", text: ["බිලේ [[invoices.pay.takeBack]] කරද්දී [[invoices.billWindow.broken]] ගණන දාන්න. මැෂින් එක තනියම මේ ලැයිස්තුවට එනවා.", "On the bill, when you press [[invoices.pay.takeBack]], put the number under [[invoices.billWindow.broken]]. The machine comes to this list by itself."] },
        {
          kind: "picture",
          shot: "re-list",
          steps: [
            { mark: 1, text: ["බලා ඉන්න ඒවා, හදන ඒවා, හදලා ඉවර ඒවා.", "The ones waiting, the ones being fixed, and the ones done."] },
            { mark: 2, text: ["හදන්න දෙන්න මේක ඔබන්න.", "Press this to give it to someone to fix."] },
          ],
        },
        { kind: "quiz", ask: ["මැෂින් එක වැඩ කරනවා, ඒත් අමුතු සද්දයක් එනවා. මොකද කරන්නේ?", "The machine works but makes a strange noise. What do you do?"], right: ["කැඩිලා කියලා දානවා", "Mark it as broken"], wrong: ["රාක්කෙට දානවා", "Put it on the shelf"], why: ["පොඩි දේ දැන් හැදුවොත් ලොකු වියදමක් වෙන්නේ නෑ.", "Fix the small thing now and it won't cost a lot later."] },
      ],
    },
    {
      id: "give",
      icon: "who",
      title: ["හදන කෙනාට දෙමු", "Give it to a fixer"],
      pose: "point",
      say: ["කවුද හදන්නේ කියලා දැම්මම, කාගෙන් අහන්නද කියලා දන්නවා.", "When you say who fixes it, you know who to ask."],
      blocks: [
        {
          kind: "picture",
          shot: "re-who",
          steps: [
            { mark: 1, text: ["හදන කෙනා තෝරන්න.", "Choose who will fix it."] },
            { mark: 2, text: ["කීයක් දෙනවද ගහන්න.", "Type how many you give."] },
            { mark: 3, text: ["[[pages.Maintenance.confirmAssignment]] ඔබන්න.", "Press [[pages.Maintenance.confirmAssignment]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["නම් නැද්ද? හදන කෙනාට login එකක් හදලා Technician භූමිකාව දෙන්න. එතකොට මෙතන එනවා.", "No names there? Make a login for the fixer and give the Technician role. Then they show here."] },
      ],
    },
    {
      id: "done",
      icon: "ok",
      title: ["හැදුවා! ආයෙත් රාක්කෙට", "Fixed! Back on the shelf"],
      pose: "happy",
      say: ["දාලා බලලා, හොඳට වැඩ නම් විතරක් මේක කරන්න.", "Switch it on first. Do this only if it works well."],
      blocks: [
        {
          kind: "picture",
          shot: "re-done",
          steps: [
            { mark: 1, text: ["අද කීයක් හැදුවද ගහන්න.", "Type how many were fixed today."] },
            { mark: 2, text: ["[[pages.Maintenance.commitToInventory]] ඔබන්න. ආයෙත් කුලියට දෙන්න පුළුවන්!", "Press [[pages.Maintenance.commitToInventory]]. It can be rented again!"] },
          ],
        },
        { kind: "tip", tone: "good", text: ["මේ බොත්තම එන්නේ [[pages.Maintenance.activeInWorkshop]] කොටුව ඔබුවම. එතන [[pages.Maintenance.logRepair]] ඔබන්න.", "To get here, press the [[pages.Maintenance.activeInWorkshop]] box, then [[pages.Maintenance.logRepair]]."] },
        { kind: "tip", tone: "good", text: ["කෑලි ගත්තද? ඒ ගාණ [[nav.expenses]] එකෙත් දාන්න.", "Did you buy parts? Put that money in [[nav.expenses]] too."], feature: "accounting.expenses" },
      ],
    },
  ],
};
