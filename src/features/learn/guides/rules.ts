import type { Guide } from "../types";

export const rulesGuide: Guide = {
  id: "rules",
  icon: "shield",
  tab: ["කඩේ නීති", "Rules"],
  group: "setup",
  can: "config:manage",
  feature: ["customers.risk", "activity"],
  screens: [{ path: "/settings/new-bill", stop: "late" }, { path: "/settings/activity", stop: "reasons" }],
  title: ["කඩේ නීති හදමු", "Set the shop's rules"],
  say: ["නීති එක පාරක් හදන්න. ඊට පස්සේ සිස්ටම් එක බලාගන්නවා.", "Set the rules once. Then the system looks after them."],
  story: {
    title: ["ඇයි මේක ඕන? “බෑ” කියන්න බැරි කැෂියර්", "Why do we need this? The cashier who couldn't say no"],
    frames: [
      { mood: "start", art: [{ face: ["රුවන්", "Ruwan"] }, { money: 10000 }], text: ["රුවන් මාසයක් තිස්සේ රු. 10,000ක් දෙන්න ඕන. අදත් ආවා: “තව ඩ්‍රිල් එකක් දෙන්නකෝ!”", "Ruwan has owed Rs. 10,000 for a month. Today: “Give me one more drill!”"] },
      { mood: "think", art: [{ icon: "who" }, { machine: "Drill" }], text: ["කැෂියර්ට “බෑ” කියන්න ලැජ්ජයි. ඩ්‍රිල් එකත් දුන්නා.", "The cashier was too shy to say no, and gave the drill too."] },
      { mood: "bad", art: [{ icon: "broke" }, { money: 25000 }], text: ["දැන් සල්ලිත් නෑ, ඩ්‍රිල් එකත් නෑ. රු. 25,000ක් පාඩුයි.", "Now the money is gone and the drill is gone. Rs. 25,000 lost."] },
      { mood: "good", art: [{ icon: "shield" }, { icon: "ok" }], text: ["නීතියක් තිබුණා නම්? “සිස්ටම් එක දෙන්නේ නෑ” කියනවා. කැෂියර්ට ලැජ්ජ වෙන්න ඕන නෑ!", "And with a rule? “The system won't let me.” The cashier doesn't have to be shy!"] },
    ],
  },
  stations: [
    { icon: "clock", colour: "#B45309", lesson: "late", title: ["පරක්කු අය", "Late payers"], text: ["කියනවද, නවත්තනවද?", "Warn, or stop?"], feature: "customers.risk" },
    { icon: "shield", colour: "#7C3AED", lesson: "code", title: ["ඔයාගේ කෝඩ් එක", "Your code"], text: ["ඔයා විතරක් දන්න එකක්", "Only you know it"], feature: "customers.risk" },
    { icon: "cut", colour: "#BE185D", lesson: "reasons", title: ["හේතු", "Reasons"], text: ["වට්ටමට හේතුවක්", "A reason for a discount"], feature: "activity" },
    { icon: "star", colour: "#047857", lesson: "high", title: ["ලොකු දේවල්", "Big things"], text: ["ඔයාට පෙන්නන ඒවා", "What you get told"], feature: "activity" },
  ],
  lessons: [
    {
      id: "late",
      icon: "clock",
      feature: "customers.risk",
      title: ["පරක්කු අයට මොකද කරන්නේ?", "What about late payers?"],
      pose: "stop",
      say: ["පාරේ ලයිට් වගේ: කොළ, කහ, රතු. කවදද කහ වෙන්නේ කියලා ඔයා කියනවා.", "Like a traffic light: green, yellow, red. You say when it turns yellow."],
      blocks: [
        {
          kind: "picture",
          shot: "ru-late",
          steps: [
            { mark: 1, text: ["[[risk.modeWarn]]: පාට පෙන්නනවා. ඒත් බිල දෙන්න පුළුවන්. මුලින් මේක තියන්න.", "[[risk.modeWarn]]: it shows the colour, but the bill can still be given. Start with this."] },
            { mark: 2, text: ["[[risk.modeBlock]]: පරණ සල්ලි හරි ඔයාගේ කෝඩ් එක හරි නැතුව බිල දෙන්න බෑ.", "[[risk.modeBlock]]: no bill without the old money or your code."] },
          ],
        },
        {
          kind: "picture",
          shot: "ru-days",
          steps: [
            { text: ["දවස් කීයකින් කහද, කීයකින් රතුද? කීයක් වෙනකන් ණය දෙනවද? දාලා [[risk.save]] ඔබන්න.", "After how many days yellow, and how many red? How much may they owe? Fill it in and press [[risk.save]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["සතියක් [[risk.modeWarn]] තියලා බලන්න. ඔක්කොම හරි නම් [[risk.modeBlock]] දාන්න.", "Keep [[risk.modeWarn]] for a week. If all goes well, change to [[risk.modeBlock]]."] },
      ],
    },
    {
      id: "code",
      icon: "shield",
      feature: "customers.risk",
      title: ["අයිතිකාරයාගේ කෝඩ් එක", "The owner's code"],
      pose: "think",
      say: ["හොඳ කෙනෙක් රතු වුණොත්? ඔයාට කෝඩ් එක ගහලා ඉඩ දෙන්න පුළුවන්.", "What if a good customer turns red? You can allow it with your code."],
      blocks: [
        {
          kind: "picture",
          shot: "ru-code",
          steps: [
            { mark: 1, text: ["ඔයාගේ login මුරපදය ගහන්න. ඊට පස්සේ ඉලක්කම් 4ක් ඉඳන් 6ක් දෙපාරක් ගහලා [[approvalPin.save]] ඔබන්න.", "Type your own login password. Then type 4 to 6 numbers twice and press [[approvalPin.save]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["මේ කෝඩ් එක කැෂියර්ට කියන්න එපා. කිව්වොත් නීතියක් නෑ වගේ.", "Don't tell the cashier this code. If you do, there is no rule at all."] },
        { kind: "quiz", ask: ["කෝඩ් එක විදිහට හොඳ මොකක්ද?", "Which one is a good code?"], right: ["කාටවත් හිතාගන්න බැරි එකක්", "One that nobody can guess"], wrong: ["1234", "1234"], why: ["1234 වගේ එකක් ඕනම කෙනෙක් මුලින්ම ගහලා බලනවා.", "1234 is the first one anybody would try."] },
      ],
    },
    {
      id: "reasons",
      icon: "cut",
      feature: "activity",
      title: ["හේතු ලැයිස්තුව", "The list of reasons"],
      pose: "point",
      say: ["වට්ටමක් දෙද්දී කැෂියර් හේතුවක් තෝරන්න ඕන. ඒ ලැයිස්තුව හදන්නේ ඔයා.", "The cashier must choose a reason for a discount. You make that list."],
      blocks: [
        {
          kind: "picture",
          shot: "ru-reasons",
          steps: [
            { mark: 1, text: ["[[nav.userConfig]] → [[nav.activitySettings]] ගිහින් [[activity.settings.tabReasons]] ඔබන්න.", "Go to [[nav.userConfig]] → [[nav.activitySettings]] and press [[activity.settings.tabReasons]]."] },
            { mark: 2, text: ["ඕන නැති හේතුවක් මෙතනින් වහන්න. අලුත් එකක් යටින් දාන්න. ඊට පස්සේ [[common.save]] ඔබන්න.", "Switch off a reason you don't want. Add a new one at the bottom. Then press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["හේතු 5ක් විතර ඇති. වැඩි වුණොත් කැෂියර් මුලින්ම තියෙන එක ඔබනවා.", "About 5 reasons is enough. With too many, the cashier just presses the first one."] },
      ],
    },
    {
      id: "high",
      icon: "star",
      feature: "activity",
      title: ["ඔයාට පෙන්නන ලොකු දේවල්", "The big things you get told"],
      pose: "happy",
      say: ["හැම පොඩි දෙයක්ම බලන්න බෑ. ලොකු දේවල් විතරක් ලකුණු කරමු.", "You can't check every little thing. Let's mark only the big ones."],
      blocks: [
        {
          kind: "picture",
          shot: "ru-high",
          steps: [
            { mark: 1, text: ["[[activity.settings.tabThresholds]] ඔබන්න. කීයට වඩා වැඩි වට්ටමක් ලොකුද කියලා ගහන්න.", "Press [[activity.settings.tabThresholds]]. Type how big a discount must be before it counts as high."] },
            { mark: 2, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["ඒ ගාණ පහු කළාම [[nav.activity]] පිටුවේ රතු ලකුණක් එනවා. රෑට ඒවා බලන්න.", "Anything over that gets a red mark on the [[nav.activity]] page. Look at those each night."] },
      ],
    },
  ],
};
