import type { Guide } from "../types";

export const callsGuide: Guide = {
  id: "calls",
  icon: "tel",
  tab: "nav.callToday",
  group: "people",
  feature: "customers.call_today",
  can: "customer:view",
  screens: [{ path: "/call-today" }],
  title: ["අද කතා කරන්න ඕන අය", "Who to call today"],
  say: ["හැමදාම උදේ විනාඩි 10ක්. පරණ සල්ලි ටික ටික එනවා!", "Ten minutes each morning. Old money comes back bit by bit!"],
  story: {
    title: ["ඇයි මේක ඕන? “සිකුරාදා දෙන්නම්”", "Why do we need this? “I'll pay on Friday”"],
    frames: [
      { mood: "start", art: [{ face: ["ලලිත්", "Lalith"] }, { money: 5000 }], text: ["ලලිත් රු. 5,000ක් දෙන්න ඕන. කැෂියර් කෝල් කළා. “සිකුරාදා දෙන්නම්!”", "Lalith owes Rs. 5,000. The cashier called. “I'll pay on Friday!”"] },
      { mood: "think", art: [{ icon: "cal" }, { icon: "find" }], text: ["කවුරුත් ඒක ලිව්වේ නෑ. සිකුරාදා ගියා. කාටවත් මතක නෑ.", "Nobody wrote it down. Friday went by. Nobody remembered."] },
      { mood: "bad", art: [{ icon: "clock" }, { icon: "broke" }], text: ["මාස දෙකක් ගියා. දැන් ලලිත් කියනවා: “මම ඒක දුන්නනේ!”", "Two months went by. Now Lalith says: “But I paid that!”"] },
      { mood: "good", art: [{ icon: "tel" }, { icon: "ok" }], text: ["ඇමතුම සටහන් කළා නම්? කිව්ව දවසයි ගාණයි දෙකම තියෙනවා. දුන්නේ නැත්නම් රතු පාටින් කියනවා!", "And if the call was written down? The day and the amount are both there. If they don't pay, it shows in red!"] },
    ],
  },
  stations: [
    { icon: "list", colour: "#B45309", lesson: "who", title: ["ලැයිස්තුව බලන්න", "See the list"], text: ["වැඩිම පරක්කු අය උඩින්", "The latest ones on top"] },
    { icon: "tel", colour: "#7C3AED", lesson: "talk", title: ["කතා කරන්න", "Call"], text: ["හොඳින් කතා කරන්න", "Speak nicely"] },
    { icon: "letters", colour: "#BE185D", lesson: "write", title: ["ලියන්න", "Write it down"], text: ["කිව්ව දේ එවෙලේම", "What they said, at once"] },
  ],
  lessons: [
    {
      id: "who",
      icon: "tel",
      title: ["කාටද කතා කරන්නේ?", "Who do I call?"],
      pose: "point",
      say: ["හොයන්න ඕන නෑ. කතා කරන්න ඕන අය ඔක්කොම මෙතන ඉන්නවා.", "You don't have to search. Everyone you need to call is here."],
      blocks: [
        {
          kind: "picture",
          shot: "ca-list",
          steps: [
            { mark: 1, text: ["නමයි දුරකථන අංකයයි. දෙන්න තියෙන බිල් ළඟින්ම තියෙනවා.", "The name and phone. The bills they owe are right beside it."] },
            { mark: 2, text: ["[[collections.call.call]] ඔබලා කතා කරන්න.", "Press [[collections.call.call]] to ring."] },
            { mark: 3, text: ["කතා කළාට පස්සේ [[collections.callCard.logCall]] ඔබන්න.", "After the call, press [[collections.callCard.logCall]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["රතු කොටස මුලින් කරන්න. එයාලා තමයි පරණම. අයිතිකාරයාටත් කියන්න.", "Do the red part first. Those are the oldest. Tell the owner too."] },
        { kind: "tip", tone: "stop", text: ["කෝල් කරන්න කලින් රෑ වෙලා ආපු සල්ලි වෙනම තියලා තියෙනවද බලන්න. එයා ගෙවලා ඇති!", "Before you ring, check for money that came late and is kept apart. They may have paid!"] },
      ],
    },
    {
      id: "talk",
      icon: "phone",
      title: ["කතා කරන්නේ කොහොමද?", "How to talk to them"],
      pose: "think",
      say: ["තරහෙන් කතා කළාම සල්ලි එන්නේ නෑ. හොඳින් අහන්න, දවසක් ගන්න.", "Anger doesn't bring money. Ask nicely and get a day."],
      blocks: [
        {
          kind: "pair",
          yes: [
            ["ඔයාගේ නමයි කඩේ නමයි මුලින් කියන්න.", "Say your name and the shop's name first."],
            ["බිලයි ගාණයි කියන්න: “5,000ක් තියෙනවා නේද?”", "Say the bill and the amount: “There is 5,000 left, right?”"],
            ["දවසක් අහන්න: “කවදද දෙන්න පුළුවන්?”", "Ask for a day: “When can you pay?”"],
            ["මැෂින් එක පිට නම් ඒක ගැනත් අහන්න.", "If the machine is still out, ask about that too."],
          ],
          no: [
            ["කෑගහන්න හරි තර්ජනය කරන්න හරි එපා.", "Don't shout or threaten."],
            ["රෑට කෝල් කරන්න එපා.", "Don't call at night."],
            ["වෙන කෙනෙක් ෆෝන් එක ගත්තොත් ණය ගැන කියන්න එපා.", "If someone else answers, don't tell them about the debt."],
          ],
        },
        { kind: "quiz", ask: ["“පස්සේ දෙන්නම්” කිව්වොත්?", "They say “I'll pay later”. What now?"], right: ["“කවදද?” කියලා දවසක් අහනවා", "Ask “Which day?”"], wrong: ["“හරි” කියලා තියනවා", "Say “OK” and hang up"], why: ["දවසක් කිව්වම එයාටත් ඒක මතකයි. ඔයාට ලියන්නත් පුළුවන්.", "When they name a day, they remember it too. And you can write it down."] },
      ],
    },
    {
      id: "write",
      icon: "letters",
      title: ["කිව්ව දේ ලියමු", "Write what they said"],
      pose: "happy",
      say: ["ෆෝන් එක තියපු ගමන් ලියන්න. හෙට මතක නෑ!", "Write it as soon as you hang up. Tomorrow you'll forget!"],
      blocks: [
        {
          kind: "picture",
          shot: "ca-log",
          steps: [
            { mark: 1, text: ["ගත්තද, ගත්තේ නැද්ද, අංකය වැරදිද?", "Did they answer? No answer? Wrong number?"] },
            { mark: 2, text: ["මොනවද කිව්වේ? උදා: දිනයක ගෙවනවා.", "What did they say? For example: they will pay on a date."] },
            { mark: 3, text: ["කීයක්ද, කවදද කියලා දාන්න.", "Put how much and which day."] },
            { mark: 4, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["කිව්ව දවසට දුන්නේ නැත්නම්, එයාගේ නම යටින් රතු පාටින් ඒක පේනවා.", "If they don't pay on that day, it shows in red under their name."] },
        { kind: "quiz", ask: ["එයා ෆෝන් එක ගත්තේ නෑ. මොකද කරන්නේ?", "They didn't answer. What do you do?"], right: ["ඒකත් සටහන් කරනවා", "Write that down too"], wrong: ["මොකුත් කරන්නේ නෑ", "Do nothing"], why: ["කීප පාරක් ගත්තේ නැත්නම් අයිතිකාරයාට ඒක පේනවා.", "If they don't answer many times, the owner can see it."] },
      ],
    },
  ],
};
