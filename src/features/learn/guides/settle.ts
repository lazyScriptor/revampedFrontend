import type { Guide } from "../types";

export const settleGuide: Guide = {
  id: "settle",
  tab: "invoices.newBill.settle",
  group: "bills",
  screens: [{ path: "/invoices", search: { mode: "settle" } }],
  icon: "hand",
  feature: "invoices.settle",
  title: ["ගණන් බේරන හැටි", "How to settle"],
  say: [
    "එක කෙනෙකුට බිල් ගොඩක් තියෙනවද? ඔක්කොම එක පාර බේරමු. පියවර 5යි!",
    "Does one person have many bills? Let's settle them all at once. Just 5 steps!",
  ],
  story: {
    title: ["ඇයි මේක ඕන? සුනිල්ගේ කතාව", "Why do we need this? Sunil's story"],
    frames: [
      { mood: "start", art: [{ face: ["සුනිල්", "Sunil"] }, { papers: [5000, 6000, 4000] }], text: ["සුනිල් බිල් 3කට මැෂින් ගත්තා. අද ඔක්කොම ගෙනල්ලා අහනවා: “කීයක් දෙන්නද?”", "Sunil took machines on 3 bills. Today they all came back. “How much do I pay?”"] },
      { mood: "think", art: [{ papers: [5000, 6000, 4000], lost: 2 }, { money: 11000 }], text: ["කැෂියර් බිල් එකින් එක ඇරලා එකතු කළා. එක බිලක් මඟ ඇරුණා!", "The cashier opened the bills one by one and added them. One bill was missed!"] },
      { mood: "bad", art: [{ icon: "broke" }, { money: 4000 }], text: ["සුනිල් ගෙවලා ගියා. කඩේට රු. 4,000ක් අඩුයි. දැන් ඉල්ලන්නත් ලැජ්ජයි.", "Sunil paid and left. The shop is short by Rs. 4,000. Now it is hard to ask."] },
      { mood: "good", art: [{ papers: [5000, 6000, 4000] }, { money: 15000 }], text: ["ගණන් බේරන්න එබුවා නම්? බිල් 3ම එකට, හරි ගාණ එක පාර. එකක්වත් මඟ ඇරෙන්නේ නෑ!", "And with Settle? All 3 bills together, the right total, paid once. Nothing is missed!"] },
    ],
  },
  stations: [
    { icon: "who", colour: "#B45309", lesson: "customer", title: ["පාරිභෝගිකයා", "Customer"], text: ["කෙනා හොයන්න", "Find the person"] },
    { icon: "list", colour: "#7C3AED", lesson: "bills", title: ["බිල්පත්", "Bills"], text: ["බේරන බිල් බලන්න", "See the bills"] },
    { icon: "what", colour: "#C2410C", lesson: "machines", title: ["ආපසු යන්ත්‍ර", "Machines back"], text: ["ආපු මැෂින් දාන්න", "Mark what came back"] },
    { icon: "cash", colour: "#047857", lesson: "money", title: ["ගෙවීම", "Payment"], text: ["ගත්ත සල්ලි ගහන්න", "Type the money"] },
    { icon: "ok", colour: "#334155", lesson: "save", title: ["බලලා සුරකින්න", "Check and save"], text: ["හරිද බලලා ඉවර කරන්න", "Look, then finish"] },
  ],
  lessons: [
    {
      id: "customer",
      icon: "who",
      title: ["1. කෙනා හොයමු", "1. Find the person"],
      pose: "point",
      say: ["උඩ අංක 1 ඉඳන් 5 ට තියෙනවා. කොහෙද ඉන්නේ කියලා ඒකෙන් පේනවා.", "The numbers 1 to 5 at the top show where you are."],
      blocks: [
        {
          kind: "picture",
          shot: "st-find",
          steps: [
            { mark: 2, text: ["නම හරි දුරකථන අංකය හරි ගහන්න.", "Type the name or the phone number."] },
            { mark: 3, text: ["එයාව ඔබන්න.", "Press the person."] },
          ],
        },
        { kind: "picture", shot: "st-customer", steps: [{ mark: 1, text: ["මෙතන මුළු හිඟයයි, එළියේ තියෙන මැෂින් ගණනයි, පරණම බිලයි පේනවා.", "Here you see all they owe, how many machines are out, and the oldest bill."] }] },
      ],
    },
    {
      id: "bills",
      icon: "list",
      title: ["2. බිල් බලමු", "2. See the bills"],
      pose: "think",
      say: ["එක බිලක් එක කොළයක් වගේ පේනවා.", "Each bill looks like a piece of paper."],
      blocks: [
        {
          kind: "picture",
          shot: "st-bills",
          steps: [
            { mark: 1, text: ["එක බිලක්වත් තේරුවේ නැත්නම් නොගෙවූ බිල් ඔක්කොම ගන්නවා. ටිකක් විතරක් ඕන නම් ඒ බිල් ඔබන්න.", "If you choose none, all unpaid bills are used. To do only some, press those bills."] },
            { mark: 2, text: ["[[settlement.bills.toMachines]] ඔබන්න.", "Press [[settlement.bills.toMachines]]."] },
          ],
        },
      ],
    },
    {
      id: "machines",
      icon: "what",
      title: ["3. ආපු මැෂින්", "3. Machines that came back"],
      pose: "stop",
      say: ["මැෂින් ඇස් දෙකෙන්ම දැකලා විතරක් ඔබන්න!", "Press only after you have seen the machines with your own eyes!"],
      blocks: [
        {
          kind: "picture",
          shot: "st-machines",
          steps: [
            { mark: 1, text: ["ඔක්කොම ගෙනාවා නම් [[settlement.machines.allBack]] ඔබන්න.", "If everything came, press [[settlement.machines.allBack]]."] },
            { mark: 2, text: ["ටිකක් විතරක් නම් + ඔබලා ආපු ගණන දාන්න.", "If only some came, press + to put the number."] },
            { mark: 3, text: ["[[settlement.machines.toPayment]] ඔබන්න. මොකුත් ගෙනාවේ නැත්නම් එහෙම්මම යන්න.", "Press [[settlement.machines.toPayment]]. If nothing came back, just go on."] },
          ],
        },
      ],
    },
    {
      id: "money",
      icon: "cash",
      title: ["4. සල්ලි", "4. Money"],
      pose: "happy",
      say: ["ගත්ත ගාන එක පාරක් ගහන්න. බිල්වලට බෙදන්නේ ඇප් එකයි!", "Type the money once. The app shares it between the bills!"],
      blocks: [
        {
          kind: "picture",
          shot: "st-pay",
          steps: [
            { mark: 1, text: ["අද ගත්ත මුළු ගාන ගහන්න.", "Type all the money you took today."] },
            { mark: 2, text: ["ඔක්කොම ගෙව්වා නම් මේක ඔබන්න. ගාන තනියම වැටෙනවා.", "If they paid it all, press this. It fills the amount for you."] },
            { mark: 3, text: ["සල්ලි ද, කාඩ් ද, බැංකුව ද, චෙක් ද?", "Cash, card, bank or cheque?"] },
            { mark: 4, text: ["[[settlement.payment.check]] ඔබන්න.", "Press [[settlement.payment.check]]."] },
          ],
        },
      ],
    },
    {
      id: "save",
      icon: "ok",
      title: ["5. බලලා සුරකිමු", "5. Check and save"],
      pose: "stop",
      say: ["මේක අන්තිම එක. තාම මොකුත් සේව් වෙලා නෑ. හොඳට බලන්න.", "This is the last step. Nothing is saved yet. Look carefully."],
      blocks: [
        {
          kind: "picture",
          shot: "st-save",
          steps: [
            { mark: 1, text: ["කලින් හිඟයයි දැන් හිඟයයි. ගත්ත සල්ලියි. ආපු මැෂිනුයි.", "What they owed before and now, the money taken, and the machines back."] },
            { mark: 2, text: ["හරි නම් [[settlement.review.save]] ඔබන්න. ඔක්කොම බිල් එක පාර හැදෙනවා.", "If it is right, press [[settlement.review.save]]. All the bills are fixed at once."] },
          ],
        },
        { kind: "quiz", ask: ["ගාන වැරදියි කියලා දැක්කා. තාම සුරැකුවේ නෑ. මොකද කරන්නේ?", "You see the amount is wrong. You didn't save yet. What do you do?"], right: ["උඩ අංක 4 ඔබලා හදනවා", "Press number 4 at the top and fix it"], wrong: ["සුරකලා පස්සේ හදනවා", "Save and fix it later"], why: ["සුරකින්න කලින් හදන එක හරිම ලේසියි.", "It is much easier to fix before you save."] },
      ],
    },
  ],
};
