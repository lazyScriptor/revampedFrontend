import type { Guide } from "../types";

export const expensesGuide: Guide = {
  id: "expenses",
  icon: "drawerOut",
  tab: "nav.expenses",
  group: "money",
  feature: "accounting.expenses",
  can: "accounting:view",
  screens: [{ path: "/accounting" }],
  title: ["යන සල්ලි ලියමු", "Write down money that goes out"],
  say: ["එන සල්ලි විතරක් බැලුවොත් ලාභයක් වගේ පේනවා. ඇත්ත බලමු!", "Look only at money coming in and it looks like profit. Let's see the truth!"],
  story: {
    title: ["ඇයි මේක ඕන? නැති වුණ ලාභය", "Why do we need this? The missing profit"],
    frames: [
      { mood: "start", art: [{ icon: "cash" }, { money: 150000 }], text: ["මේ මාසේ රු. 150,000ක් ආවා! අයිතිකාරයාට හරිම සතුටුයි.", "Rs. 150,000 came in this month! The owner was very happy."] },
      { mood: "think", art: [{ icon: "truck" }, { icon: "what" }], text: ["ඩීසල්, කෑලි, පඩි, ලයිට් බිල. කවුරුත් ඒවා ලිව්වේ නෑ.", "Diesel, parts, pay, the electricity bill. Nobody wrote them down."] },
      { mood: "bad", art: [{ icon: "wallet" }, { icon: "broke" }], text: ["මාසේ අන්තිමට අතේ රු. 20,000යි. ඉතුරු ටික කොහෙද ගියේ?", "At the end of the month there was Rs. 20,000. Where did the rest go?"] },
      { mood: "good", art: [{ icon: "drawerOut" }, { icon: "ok" }], text: ["එක එක දාලා තිබුණා නම්? වැඩිම වියදම මොකක්ද කියලා පේනවා. ඒක අඩු කරන්න පුළුවන්!", "And if each one was written? You see what costs the most, and you can cut it!"] },
    ],
  },
  stations: [
    { icon: "plus", colour: "#B45309", lesson: "add", title: ["වියදමක් දාන්න", "Add a cost"], text: ["ගෙව්ව දවසේම", "On the day you pay"] },
    { icon: "wallet", colour: "#7C3AED", lesson: "left", title: ["ඉතිරි කීයද?", "What is left?"], text: ["ආවා − ගියා", "In − out"], feature: "accounting.overview" },
  ],
  lessons: [
    {
      id: "add",
      icon: "plus",
      title: ["වියදමක් දාමු", "Add a cost"],
      pose: "point",
      say: ["රසීදුව අතේ තියෙද්දීම දාන්න. විනාඩියක්වත් යන්නේ නෑ.", "Add it while the receipt is in your hand. It takes less than a minute."],
      blocks: [
        {
          kind: "picture",
          shot: "ex-list",
          steps: [
            { mark: 1, text: ["වමේ [[nav.accounting]] ඔබලා [[nav.expenses]] ඔබන්න. ඊට පස්සේ මේක ඔබන්න.", "On the left, press [[nav.accounting]], then [[nav.expenses]]. Then press this."] },
          ],
        },
        {
          kind: "picture",
          shot: "ex-new",
          steps: [
            { mark: 1, text: ["මොන වගේ වියදමක්ද? උදා: ඉන්ධන, අලුත්වැඩියා, පඩි.", "What kind of cost? For example: fuel, repair, pay."] },
            { mark: 2, text: ["ගාණ ගහන්න.", "Type the amount."] },
            { mark: 3, text: ["මොකටද කියලා කෙටියෙන් ලියන්න.", "Write what it was for, in a few words."] },
            { mark: 4, text: ["කඩේ ලොකරයෙන් ගත්ත සල්ලි නම් මේක දාන්න.", "Switch this on if the cash came from the shop's locker."], feature: "cash_locker" },
            { mark: 5, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["ලොකර පිටුවෙන් දැනටමත් ලිව්ව එකක් මෙතන ආයෙත් දාන්න එපා. දෙපාරක් අඩු වෙනවා.", "If you already wrote it on the locker page, don't add it here again. It would count twice."], feature: "cash_locker" },
        { kind: "quiz", ask: ["ඩීසල් ගත්තේ ඔයාගේ සාක්කුවේ සල්ලිවලින්. ලොකර ස්විච් එක?", "You paid for diesel from your own pocket. The locker switch?"], right: ["දාන්නේ නෑ", "Leave it off"], wrong: ["දානවා", "Switch it on"], why: ["ලොකරයෙන් සල්ලි ගියේ නෑ. දැම්මොත් රෑට ගැළපෙන්නේ නෑ.", "No cash left the locker. If you switch it on, it won't match at night."] },
      ],
    },
    {
      id: "left",
      icon: "wallet",
      feature: "accounting.overview",
      title: ["ඇත්තටම ඉතිරි කීයද?", "What is really left?"],
      pose: "happy",
      say: ["ආපු සල්ලිවලින් ගිය සල්ලි අඩු කරමු. එච්චරයි!", "Take what went out from what came in. That's all!"],
      blocks: [
        {
          kind: "picture",
          shot: "ex-left",
          steps: [
            { mark: 1, text: ["තෝරගත්ත දවස්වල ආපු සල්ලි.", "The money that came in on the days you chose."] },
            { mark: 2, text: ["ගිය සල්ලි.", "The money that went out."] },
            { mark: 3, text: ["ඉතිරි වුණ සල්ලි. මේක තමයි ඇත්ත!", "What is left. This is the truth!"] },
          ],
        },
        { kind: "tip", tone: "good", text: ["මාසේ අන්තිමට [[nav.accounting]] → [[nav.overview]] බලන්න. කලින් මාසෙත් එක්ක ගලපන්න.", "At the end of the month, open [[nav.accounting]] → [[nav.overview]]. Compare it with the month before."] },
        { kind: "tip", tone: "stop", text: ["වියදම් දැම්මේ නැත්නම් මේ ගාණ බොරු. ලාභය වැඩියි වගේ පේනවා.", "If the costs are not added, this number is wrong. The profit looks too big."] },
      ],
    },
  ],
};
