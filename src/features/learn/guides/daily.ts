import type { Guide } from "../types";

export const dailyGuide: Guide = {
  id: "daily",
  tab: ["දවසේ චෙක් එක", "Daily check"],
  group: "money",
  screens: [{ path: "/activity" }, { path: "/dashboard" }],
  icon: "crown",
  feature: "activity",
  can: "activity:check",
  title: ["අයිතිකාරයාගේ දවසේ චෙක් එක", "The owner's daily check"],
  say: ["හැමදාම රෑට, සල්ලි ගණන් කළාට පස්සේ මේ හතර බලන්න.", "Look at these four every night, after the cash is counted."],
  story: {
    title: ["ඇයි මේක ඕන? පොඩි වට්ටමේ කතාව", "Why do we need this? The story of a small discount"],
    frames: [
      { mood: "start", art: [{ icon: "cut" }, { money: 500 }], text: ["කැෂියර් කෙනෙක් යාළුවන්ට හැමදාම රු. 500ක් අඩු කළා.", "A cashier took Rs. 500 off for friends every day."] },
      { mood: "think", art: [{ icon: "cal" }], text: ["අයිතිකාරයා බැලුවේ නෑ. “500ක් නේ” කියලා හිතුවා.", "The owner never looked. “It is only 500,” they thought."] },
      { mood: "bad", art: [{ icon: "broke" }, { money: 15000 }], text: ["මාසයක් ගියා. 500 × 30 = 15,000යි! ඒ සල්ලි ආපහු ගන්න බෑ.", "A month went by. 500 × 30 = 15,000! That money can't come back."] },
      { mood: "good", art: [{ icon: "crown" }, { icon: "ok" }], text: ["රෑට විනාඩි 5ක් බැලුවා නම්? පළමු දවසේම දකිනවා. එදාම අහන්න පුළුවන්!", "And with 5 minutes each night? You see it on the first day, and ask that same day!"] },
    ],
  },
  stations: [
    { icon: "cash", colour: "#B45309", lesson: "cash", feature: "cash_locker", can: "locker:manage", title: ["සල්ලි හරිද?", "Is the cash right?"], text: ["අඩු වැඩි, හේතුව", "Short, over, and why"] },
    { icon: "cut", colour: "#7C3AED", lesson: "discounts", title: ["වට්ටම් හරිද?", "Are discounts right?"], text: ["කවුද දුන්නේ, ඇයි", "Who gave them, and why"] },
    { icon: "clock", colour: "#BE185D", lesson: "late", title: ["පරක්කු මැෂින්", "Late machines"], text: ["කෝල් එකක් දෙන්න", "Give them a call"] },
    { icon: "wallet", colour: "#047857", lesson: "owed", title: ["සල්ලි දෙන්න ඉන්න අය", "Who owes you"], text: ["මතක් කරන්න", "Remind them"] },
  ],
  lessons: [
    {
      id: "cash",
      icon: "cash",
      feature: "cash_locker",
      can: "locker:manage",
      title: ["සල්ලි හරිද?", "Is the cash right?"],
      pose: "think",
      say: ["කහ පාට නම් සල්ලි ගැළපිලා නෑ. හේතුව බලමු.", "Yellow means the cash did not match. Let's see why."],
      blocks: [
        {
          kind: "picture",
          shot: "dc-cash",
          steps: [
            { mark: 1, text: ["[[nav.cashLocker]] ගිහින් මේ ඔරලෝසුව ඔබන්න.", "Go to [[nav.cashLocker]] and press this clock."] },
            { mark: 2, text: ["හේතුව කියවලා කැෂියර්ගෙන් අහන්න. හරි නම් [[locker.history.accept]] ඔබන්න.", "Read the reason and ask the cashier. If you are happy, press [[locker.history.accept]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["අද රෑ ගණන මෙතන නැත්නම්, කවුරුත් ගණන් කරලා නෑ.", "If tonight's count is not here, nobody counted."] },
      ],
    },
    {
      id: "discounts",
      icon: "cut",
      title: ["වට්ටම් හරිද?", "Are the discounts right?"],
      pose: "point",
      say: ["හැම වට්ටමක්ම මෙතන තියෙනවා: කවුද දුන්නේ, ඇයි.", "Every discount is here: who gave it and why."],
      blocks: [
        {
          kind: "picture",
          shot: "dc-tiles",
          steps: [
            { mark: 1, text: ["[[nav.activity]] ගිහින් [[time.today]] ඔබන්න. උදේට බලනවා නම් [[time.yesterday]].", "Go to [[nav.activity]] and press [[time.today]]. Checking in the morning? Press [[time.yesterday]]."] },
            { mark: 2, text: ["[[activity.types.discount]] කොටුව ඔබන්න. වට්ටම් ටික යටින් එනවා.", "Press the [[activity.types.discount]] box. The discounts show below."] },
          ],
        },
        { kind: "picture", shot: "dc-list", steps: [{ mark: 1, text: ["හරි නම් මේ රවුම ඔබන්න. ඒක කොළ පාට වෙනවා. වැරදි නම් කැෂියර්ගෙන් අහන්න.", "If it is fine, press this circle. It turns green. If not, ask the cashier."] }] },
        { kind: "tip", tone: "good", text: ["ඊට පස්සේ [[activity.types.discount]] කොටුව ආයෙත් ඔබලා අයින් කරලා, පහළ [[activity.filters.highOnly]] ඔබන්න. මකපු බිල්, අවලංගු කරපු ගෙවීම් වගේ බලන්නම ඕන දේවල් එනවා.", "Then press the [[activity.types.discount]] box again to clear it, and press [[activity.filters.highOnly]] further down. It shows what you must look at, such as deleted bills and cancelled payments."] },
        { kind: "tip", tone: "stop", text: ["පොඩි වට්ටම් [[activity.filters.highOnly]] එකේ එන්නේ නෑ. ඒ නිසා [[activity.types.discount]] කොටුවත් බලන්න.", "Small discounts don't show under [[activity.filters.highOnly]]. So look in the [[activity.types.discount]] box too."] },
      ],
    },
    {
      id: "late",
      icon: "clock",
      title: ["පරක්කු මැෂින්", "Late machines"],
      pose: "point",
      say: ["පරක්කු වෙන්න වෙන්න හොයාගන්න අමාරුයි. අදම කතා කරන්න.", "The later it gets, the harder it is to find. Call today."],
      blocks: [
        { kind: "picture", shot: "dc-late", steps: [{ mark: 1, text: ["[[nav.dashboard]] එකේ [[dashboard.simple.comingBack]] කොටුව බලන්න. පරක්කු අයට මේ ෆෝන් එක ඔබලා කතා කරන්න.", "On the [[nav.dashboard]], look at [[dashboard.simple.comingBack]]. For anyone late, press this phone to call."] }] },
      ],
    },
    {
      id: "owed",
      icon: "wallet",
      title: ["සල්ලි දෙන්න ඉන්න අය", "Who owes you money"],
      pose: "happy",
      say: ["හොඳින් මතක් කරන්න. ගොඩක් අයට අමතක වෙලා විතරයි!", "Remind them nicely. Most people just forgot!"],
      blocks: [
        {
          kind: "picture",
          shot: "dc-owed",
          steps: [
            { mark: 1, text: ["[[nav.dashboard]] එකේ [[dashboard.simple.owed]] කොටුව බලන්න. මෙතනින් WhatsApp එකෙන් මතක් කරන්න, නැත්නම් කතා කරන්න.", "On the [[nav.dashboard]], look at [[dashboard.simple.owed]]. Remind them on WhatsApp here, or call them."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["කතා කරන්න කලින්, රෑ වෙලා ආපු සල්ලි වෙනම තියලා තියෙනවද බලන්න. එයා ගෙවලා ඇති!", "Before you call, check the money that came late and is kept apart. They may have paid already!"] },
      ],
    },
  ],
};
