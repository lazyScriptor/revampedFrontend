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
    { icon: "repeat", colour: "#047857", lesson: "parts", title: ["කොටස් වශයෙන්", "In parts"], text: ["ටිකෙන් ටික", "A little at a time"], can: "calls:view" },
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
    {
      id: "parts",
      icon: "repeat",
      can: "calls:view",
      title: ["කොටස් වශයෙන් ගෙවනවා", "Paying in parts"],
      pose: "happy",
      say: ["20,000ක් එකපාර දෙන්න අමාරුයි. 5,000 ගානේ දෙන්න පුළුවන්! දවසක් හදාගමු.", "It is hard to pay 20,000 at once. 5,000 at a time is easy! Let's agree a day."],
      blocks: [
        {
          kind: "story",
          story: {
            title: ["සුනිල්ගේ සිකුරාදාවල්", "Sunil's Fridays"],
            frames: [
              { mood: "start", art: [{ face: ["සුනිල්", "Sunil"] }, { money: 20000 }], text: ["සුනිල් රු. 20,000ක් දෙන්න ඕන. “සිකුරාදා ගානේ 5,000ක් දෙන්නම්!” ඒක සිස්ටම් එකට දැම්මා.", "Sunil owes Rs. 20,000. “I'll give 5,000 every Friday!” The cashier put that in the system."] },
              { mood: "good", art: [{ icon: "cal" }, { money: 5000 }], text: ["සිකුරාදා ආවා, 5,000ක් දුන්නා. සුනිල් රතු වෙන්නේ නෑ. කෝල් කරන්නත් ඕන නෑ.", "Friday came and Sunil paid 5,000. Sunil doesn't turn red, and nobody has to call."] },
              { mood: "bad", art: [{ icon: "tel" }, { icon: "broke" }], text: ["එක සිකුරාදාවක් සල්ලි ආවේ නෑ. පහුවදා උදේම රතු පාටයි, ලැයිස්තුවේ උඩින්ම! කෝල් එකක් දුන්නා.", "One Friday no money came. The next morning Sunil was red and first in the list! The cashier called."] },
              { mood: "good", art: [{ icon: "repeat" }, { icon: "ok" }], text: ["එදාම 5,000 දුන්නා. ආයෙත් හරි! අන්තිම ගාණත් දුන්නම ඒක තනියම ඉවර වුණා.", "Sunil paid the 5,000 that day. All right again! After the last payment it ended by itself."] },
            ],
          },
        },
        {
          kind: "picture",
          shot: "pp-button",
          steps: [
            { mark: 1, text: ["එයාගේ නම ළඟ [[plan.title]] ඔබන්න.", "Beside their name, press [[plan.title]]."] },
          ],
        },
        {
          kind: "picture",
          shot: "pp-agree",
          steps: [
            { mark: 1, text: ["සැරේකට කීයක් දෙනවද? ගාණ ගහන්න, නැත්නම් නෝට්ටු ඔබන්න.", "How much each time? Type it, or press the notes."] },
            { mark: 2, text: ["කීදාට සැරයක්ද කියලා තෝරන්න.", "Choose how often."] },
            { mark: 3, text: ["මුලින්ම ගෙවන දවස දාන්න. ඊට පස්සේ දවස් තනියම හැදෙනවා.", "Put the first payment day. The days after that follow by themselves."] },
            { mark: 4, text: ["මේක කස්ටමර්ට කියවලා දෙන්න.", "Read this out to the customer."] },
            { mark: 5, text: ["දෙන්නම කැමති නම් [[plan.agree]] ඔබන්න.", "If you both agree, press [[plan.agree]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["ඇත්තටම දෙන්න පුළුවන් ගාණක් ගන්න. 10,000ක් පොරොන්දු වෙලා නොදෙනවට වඩා 3,000ක් දෙන එක හොඳයි.", "Agree on what they can really pay. 3,000 that comes is better than a promise of 10,000 that doesn't."] },
        { kind: "tip", tone: "good", feature: "customers.risk", text: ["අලුත් බිලක් දාද්දී කහ හරි රතු හරි කාඩ් එකක් ආවොත්, ඒකෙත් මේ බොත්තම තියෙනවා.", "When you make a new bill and a yellow or red card shows, this button is on it too."] },
      ],
    },
    {
      id: "partdays",
      icon: "cal",
      can: "calls:view",
      title: ["ගෙවන දවස බලමු", "Watch the payment day"],
      pose: "point",
      say: ["හරි ලකුණු දාන්න ඕන නෑ. සල්ලි ගත්තම සිස්ටම් එක තනියම ගණන් කරනවා.", "You don't tick anything. When you take the money, the system counts it by itself."],
      blocks: [
        { kind: "picture", shot: "pp-kept", steps: [{ mark: 1, text: ["[[callToday.stepPaying]]: කොළ පාට, පහළින්ම. කතා කරගත්ත විදිහට ගෙවනවා. කෝල් කරන්න එපා.", "[[callToday.stepPaying]]: green, at the bottom. They pay as agreed. Don't call."] }] },
        { kind: "picture", shot: "pp-today", steps: [{ mark: 1, text: ["[[callToday.stepToday]]: අද ගෙවන්න ඕන ගාණ මෙතන. හොඳින් මතක් කරන්න.", "[[callToday.stepToday]]: what they pay today is here. Remind them kindly."] }] },
        { kind: "picture", shot: "pp-missed", steps: [{ mark: 1, text: ["[[callToday.stepMissed]]: රතු පාට, උඩින්ම. දැන් දෙන්න ඕන ගාණ මෙතන. මුලින්ම එයාට කෝල් කරන්න.", "[[callToday.stepMissed]]: red, at the top. What they must pay now is here. Call them first."] }] },
        { kind: "tip", tone: "good", text: ["සල්ලි ගන්නේ හැමදාම වගේ බිලෙන් හරි [[invoices.newBill.settle]] එකෙන් හරි. පරක්කු ගාණ දුන්න ගමන් ආයෙත් හරි.", "Take the money as always, on the bill or in [[invoices.newBill.settle]]. As soon as they pay what was missed, it is right again."] },
        { kind: "tip", tone: "stop", feature: "customers.risk", text: ["කොටස් වශයෙන් ගෙවන කෙනා තාම කහ පාටයි. අලුත් බිලක් දෙන්න කලින් පරණ සල්ලි ඉල්ලන්න.", "Someone paying in parts is still yellow. Ask for the old money before you give a new bill."] },
        {
          kind: "help",
          items: [
            { ask: ["එයාට ගාණ වැඩිද?", "Is it too much for them?"], answer: ["[[plan.change]] ඔබලා අලුත් ගාණක් කතා කරගන්න.", "Press [[plan.change]] and agree a new amount."] },
            { ask: ["නවත්තන්න ඕනද?", "Want to end it?"], answer: ["එතනම [[plan.stop]] ඔබන්න.", "Press [[plan.stop]] in the same window."] },
            { ask: ["මැෂින් එක තාම පිටද?", "Is a machine still out?"], answer: ["ගේන්න ඕන දවස පහු වෙලා නම්, කොටස් වශයෙන් ගෙව්වත් එයා ලැයිස්තුවේ ඉන්නවා. මැෂින් එක ගැන කෝල් කරන්න.", "If its return day has passed, they stay in the list even when they pay in parts. Call about the machine."] },
            { ask: ["අලුත් බිලක් ගත්තොත්?", "What if they get a new bill?"], answer: ["මේකට අයිති එදා තිබුණ බිල් විතරයි. අලුත් බිල වෙනම බලන්න.", "This covers only the bills from the day you agreed. Look at the new bill on its own."] },
          ],
        },
        { kind: "quiz", ask: ["සුනිල් 5,000ක් දෙන්න ඕන දවස පැන්නුවා. අද 1,000ක් දුන්නා. දැන් හරිද?", "Sunil missed a 5,000 day. Today Sunil gives 1,000. Is it right now?"], right: ["නෑ, තව 4,000ක් ඕන", "No, 4,000 more is needed"], wrong: ["ඔව්, මොනවා හරි දුන්නනේ", "Yes, they gave something"], why: ["තව කීයක් ඕනද කියලා රතු කොටුවෙම ලියලා තියෙනවා.", "The red line itself says how much is still needed."] },
      ],
    },
  ],
};
