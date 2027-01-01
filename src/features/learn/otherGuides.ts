import type { Guide } from "./types";

export const billsGuide: Guide = {
  id: "bills",
  icon: "list",
  title: ["බිල්පත් බලන හැටි", "How to use Bills"],
  say: [
    "බඩු ආපහු ගෙනාවද? සල්ලි දෙන්න ආවද? එහෙනම් මේ පාරේ යමු!",
    "Did they bring the machines back? Did they come to pay? Then take this road!",
  ],
  stations: [
    { icon: "find", colour: "#B45309", lesson: "find", title: ["බිල හොයන්න", "Find the bill"], text: ["නම හරි බිල් අංකය හරි ගහන්න", "Type the name or bill number"] },
    { icon: "list", colour: "#7C3AED", lesson: "boxes", title: ["කොටු තුන බලන්න", "See three boxes"], text: ["සල්ලි, මැෂින්, හැඳුනුම්පත", "Money, machines, ID card"] },
    { icon: "what", colour: "#C2410C", lesson: "back", title: ["ආපසු ගන්න", "Take back"], text: ["ආපු මැෂින් ගණන් කරන්න", "Count the machines"] },
    { icon: "cash", colour: "#047857", lesson: "pay", title: ["සල්ලි ගන්න", "Take money"], text: ["ඉතිරි සල්ලි ගන්න", "Take what is left to pay"] },
    { icon: "nic", colour: "#0F766E", lesson: "id", feature: "invoices.held_id", title: ["හැඳුනුම්පත දෙන්න", "Give the ID"], text: ["අතටම ආපහු දෙන්න", "Hand it back"] },
    { icon: "ok", colour: "#334155", lesson: "finish", title: ["බිල ඉවරයි", "Finish"], text: ["කොටු තුනම කොළ ද?", "Are all three green?"] },
  ],
  lessons: [
    {
      id: "find",
      icon: "find",
      title: ["බිල හොයමු", "Find the bill"],
      pose: "point",
      say: ["බිල්පත් දාහක් තිබුණත් තත්පර කීපෙන් හොයාගන්න පුළුවන්.", "Even with a thousand bills, you can find one in seconds."],
      blocks: [
        {
          kind: "picture",
          shot: "bl-list",
          steps: [
            { mark: 1, text: ["බිල් අංකය, නම, හරි දුරකථන අංකය මෙතන ගහන්න.", "Type the bill number, the name or the phone number here."] },
            { mark: 2, text: ["[[invoices.newBill.open]] ඔබුවම තාම ඉවර නැති බිල් විතරක් පේනවා.", "Press [[invoices.newBill.open]] to see only the bills that aren't finished."] },
            { mark: 3, text: ["බිල ඔබන්න. ඒක මැදින් ඇරෙනවා.", "Press the bill. It opens in the middle."] },
          ],
        },
        {
          kind: "picture",
          shot: "bl-screen",
          steps: [
            { mark: 1, text: ["[[invoices.newBill.whose]] බිල් ලැයිස්තුව.", "[[invoices.newBill.whose]] The list of bills."] },
            { mark: 2, text: ["[[invoices.newBill.what]] ගිය මැෂින්. යටින් [[invoices.pay.takeBack]] බොත්තම.", "[[invoices.newBill.what]] The machines that went out. The [[invoices.pay.takeBack]] button is at the bottom."] },
            { mark: 3, text: ["[[invoices.newBill.much]] සල්ලි ගන්නයි දෙන්නයි තැන.", "[[invoices.newBill.much]] The place to take or give money."] },
          ],
        },
      ],
    },
    {
      id: "boxes",
      icon: "list",
      title: ["පාට කොටු තුන", "The three coloured boxes"],
      pose: "think",
      say: ["කොටු තුන බැලුවම බිල ගැන ඔක්කොම දැනගන්න පුළුවන්!", "Look at three boxes and you know everything about a bill!"],
      blocks: [
        {
          kind: "picture",
          shot: "bl-boxes",
          steps: [
            { mark: 1, text: ["සල්ලි: තව 4,000ක් දෙන්න තියෙනවා.", "Money: 4,000 still to pay."] },
            { mark: 2, text: ["මැෂින්: එකක් එළියේ. දවසක් පරක්කුයි!", "Machines: one is outside. It is one day late!"] },
            { mark: 3, feature: "invoices.held_id", text: ["හැඳුනුම්පත: අපි ළඟ තියෙනවා.", "ID card: we have it."] },
          ],
        },
        { kind: "draw", draw: "boxes" },
        { kind: "picture", shot: "bl-boxes-done", steps: [{ text: ["තුනම කොළ පාට නම් මේ බිලේ වැඩ ඉවරයි. හරිම ලස්සනයි නේද?", "When all three are green, nothing is left to do. Nice, isn't it?"] }] },
        { kind: "quiz", ask: ["මැෂින් කොටුව රතු පාටයි. ඒ කියන්නේ?", "The machine box is red. What does it mean?"], right: ["මැෂින් එක පරක්කුයි", "The machine is late"], wrong: ["මැෂින් එක ආපහු ඇවිත්", "The machine came back"], why: ["රතු = හදිසියි. කෝල් එකක් දෙන්න.", "Red = hurry. Ring them."] },
      ],
    },
    {
      id: "back",
      icon: "what",
      title: ["මැෂින් ආපසු ගමු", "Take machines back"],
      pose: "stop",
      say: ["ඉස්සෙල්ලා මැෂින් එක දාලා බලන්න. වැඩ කරනවද? කැඩිලද? ඊට පස්සේ ඔබන්න.", "First switch the machine on. Does it work? Is it broken? Then press."],
      blocks: [
        {
          kind: "picture",
          shot: "bl-back",
          steps: [
            { mark: 1, text: ["[[invoices.billWindow.good]]: හොඳට ආපු ගණන. තාම නාපු ඒවා තියෙනවා නම් − ඔබලා අඩු කරන්න.", "[[invoices.billWindow.good]]: how many came back fine. If some didn't come yet, press − to make it less."] },
            { mark: 2, feature: "maintenance", text: ["[[invoices.billWindow.broken]]: කැඩිලා ආපු ගණන. ඒවා හදන ලැයිස්තුවට යනවා.", "[[invoices.billWindow.broken]]: how many came back broken. They go to the repair list."] },
            { mark: 3, text: ["එයා දැන් තව දෙන්න තියෙන ගාන.", "How much they still have to pay."] },
            { mark: 4, text: ["දැන් සල්ලි දෙනවා නම් ගාන ගහන්න. නැත්නම් හිස්ව තියන්න.", "If they pay now, type it. If not, leave it empty."] },
            { mark: 5, feature: "invoices.held_id", text: ["හැඳුනුම්පත තාම අපි ළඟ කියලා මතක් කරනවා. සල්ලි ඔක්කොම ගෙව්වම ඒක ආපහු දෙන්න.", "It reminds you the ID card is still with us. Give it back when everything is paid."] },
            { mark: 6, text: ["[[invoices.pay.takeBack]] ඔබන්න. ඉවරයි!", "Press [[invoices.pay.takeBack]]. Done!"] },
          ],
        },
        {
          kind: "picture",
          shot: "bl-back-id",
          feature: "invoices.held_id",
          steps: [
            { mark: 1, text: ["සල්ලි ඔක්කොම ගෙවලා නම් මේක එනවා. කාඩ් එක එයාගේ අතට දීලා, ඊට පස්සේ මේක ඔබන්න. දුන්නේ නැත්නම් ඔබන්න එපා.", "This shows when everything is paid. Put the card in their hand, then press this. If you didn't give it, don't press it."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["ටිකක් විතරක් ගෙනාවද? ඒ ගණන විතරක් දාන්න. ඉතුරු ටික එළියේ කියලා බිලේ තියෙනවා.", "Did only some come back? Put just that number. The rest stay on the bill as outside."] },
        { kind: "quiz", ask: ["පලංචි 4න් 3යි ගෙනාවේ. “හොඳයි” එකට දාන්නේ?", "3 of 4 scaffolds came back. What goes in “Good”?"], right: ["3", "3"], wrong: ["4", "4"], why: ["ආපු ගණනම දාන්න. ඉතුරු එක එළියේ කියලා පේනවා.", "Put what really came. The other one still shows as outside."] },
      ],
    },
    {
      id: "late",
      icon: "clock",
      title: ["පරක්කු වුණොත්", "When it is late"],
      pose: "think",
      say: ["පරක්කු වුණ දවස්වලට ගාන තනියම හැදෙනවා. ඔයා ගණන් හදන්න ඕන නෑ.", "The app works out the money for late days. You don't have to."],
      blocks: [
        {
          kind: "picture",
          shot: "bl-late",
          steps: [
            { mark: 1, text: ["රතු පාටින් පේන්නේ පරක්කු ගාන. ඒක බිලට එකතු වෙනවා.", "The red number is the late fee. It is added to the bill."] },
            { mark: 2, text: ["අයිතිකාරයා එපා කිව්වොත් විතරක් [[invoices.ReturnSettlementDialog.waiveLateFees]] ඔබන්න.", "Press [[invoices.ReturnSettlementDialog.waiveLateFees]] only if the owner tells you to."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["ගාන වැඩියි කියලා කිව්වොත්, ගෙනෙන්න ඕන දවසයි ගෙනාපු දවසයි පෙන්නන්න.", "If they say it is too much, show them the day it was due and the day it came."] },
      ],
    },
    {
      id: "pay",
      icon: "cash",
      title: ["සල්ලි ගමු, දෙමු", "Take or give money"],
      pose: "point",
      say: ["කොළ පාට = සල්ලි කඩේට එනවා. අනිත් එක = සල්ලි එයාට යනවා.", "Green = money comes to the shop. The other one = money goes to the customer."],
      blocks: [
        {
          kind: "picture",
          shot: "bl-pay",
          steps: [
            { mark: 1, text: ["සල්ලි ගන්නවා නම් [[invoices.pay.take]] තෝරන්න.", "To take money, choose [[invoices.pay.take]]."] },
            { mark: 2, text: ["එයාට සල්ලි ආපහු දෙනවා නම් [[invoices.pay.giveBack]] තෝරන්න.", "To give money back, choose [[invoices.pay.giveBack]]."] },
            { mark: 3, text: ["ගාන ගහන්න. නැත්නම් නෝට්ටු ඔබන්න.", "Type the amount, or press the notes."] },
            { mark: 4, text: ["සල්ලි ද, කාඩ් ද, බැංකුව ද, චෙක් ද?", "Cash, card, bank or cheque?"] },
            { mark: 5, text: ["කලින් දවසක ගත්ත සල්ලි නම් විතරක් දවස වෙනස් කරන්න. ඒකට හේතුවක් අහනවා.", "Change the day only if you took the money on an earlier day. It asks for a reason."] },
            { mark: 6, text: ["බොත්තමේ තියෙන ගාන හරිද බලලා ඔබන්න.", "Check the number on the button, then press."] },
          ],
        },
        { kind: "quiz", ask: ["එයා ඉතිරි 4,000 දෙනවා. තෝරන්නේ මොකක්ද?", "They pay the last 4,000. Which one do you choose?"], right: ["ගන්න", "Take"], wrong: ["දෙන්න", "Give back"], why: ["සල්ලි ඔයාගේ අතට එනවා. ඒ කියන්නේ “ගන්න”.", "The money comes to your hand. That is “Take”."] },
      ],
    },
    {
      id: "wrongpay",
      icon: "undo",
      title: ["වැරදි ගානක් ගැහුවද?", "Typed the wrong amount?"],
      pose: "happy",
      feature: "invoices.undo_payment",
      say: ["ඕන කෙනෙකුට වරදිනවා. හදන්න ලේසියි!", "Everyone makes mistakes. It is easy to fix!"],
      blocks: [
        { kind: "picture", shot: "bl-payment", steps: [{ mark: 1, text: ["වැරදි ගෙවීම ළඟ × ඔබන්න. හේතුව තෝරන්න. ඊට පස්සේ හරි ගාන ආයෙත් ගහන්න.", "Press × beside the wrong payment. Choose a reason. Then type the right amount again."] }] },
        { kind: "tip", tone: "good", text: ["× එක පේන්නේ නැත්නම් ඔයාට ඒකට අවසර නෑ. අයිතිකාරයාට කියන්න.", "If you can't see the ×, you aren't allowed to do it. Tell the owner."] },
      ],
    },
    {
      id: "fees",
      icon: "cut",
      title: ["පස්සේ වට්ටමක් දෙමු", "A discount later"],
      pose: "point",
      feature: "invoices.discount",
      say: ["බිල දුන්නට පස්සෙත් වට්ටම හරි ලොරි ගාන හරි හදන්න පුළුවන්.", "You can still change the discount or lorry charge after the bill is given."],
      blocks: [
        {
          kind: "picture",
          shot: "bl-fee",
          steps: [
            { mark: 1, text: ["[[invoices.feeLines.add]] ද [[invoices.feeLines.takeOff]] ද කියලා තෝරන්න.", "Choose [[invoices.feeLines.add]] or [[invoices.feeLines.takeOff]]."] },
            { mark: 2, text: ["වෙනස් වෙන ගාන විතරක් ගහන්න. යටින් කලින් ගානයි අලුත් ගානයි පේනවා.", "Type only the change. The old and new amounts show below."] },
            { mark: 3, text: ["හේතුව තෝරන්න.", "Choose the reason."] },
            { mark: 4, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["හැම වෙනසක්ම බිලේ ලියවෙනවා. කවුද කළේ කියලත් පේනවා.", "Every change is written on the bill, with who did it."] },
      ],
    },
    {
      id: "id",
      icon: "nic",
      title: ["හැඳුනුම්පත ආපහු දෙමු", "Give the ID card back"],
      pose: "happy",
      feature: "invoices.held_id",
      say: ["මැෂින් ඔක්කොම ආවද? සල්ලි හරිද? එහෙනම් හැඳුනුම්පත ආපහු දෙමු.", "Are all machines back? Is the money right? Then give the ID card back."],
      blocks: [
        { kind: "picture", shot: "bl-id", steps: [{ mark: 1, text: ["කාඩ් එක ඉස්සෙල්ලා එයාගේ අතට දෙන්න. ඊට පස්සේ මේක ඔබන්න.", "First put the card in their hand. Then press this."] }] },
        { kind: "tip", tone: "stop", text: ["ෆොටෝ එකයි මූණයි බලන්න. වැරදි කෙනෙකුට කාඩ් එක දෙන්න එපා.", "Look at the photo and the face. Don't give the card to the wrong person."] },
      ],
    },
    {
      id: "print",
      icon: "print",
      title: ["බිල ආයෙත් මුද්‍රණය", "Print it again"],
      pose: "point",
      say: ["බිල නැති වුණාද? ආයෙත් ගන්න පුළුවන්.", "Lost the bill? You can print it again."],
      blocks: [
        {
          kind: "picture",
          shot: "bl-buttons",
          steps: [
            { mark: 1, text: ["බිල මුද්‍රණය කරන්න.", "Print the bill."] },
            { mark: 2, feature: "invoices.signature", text: ["අත්සන් ගන්න.", "Get the signatures."] },
            { mark: 3, text: ["⋯ ඔබුවම තව දේවල් එනවා.", "Press ⋯ for more."] },
          ],
        },
        {
          kind: "picture",
          shot: "bl-menu",
          steps: [
            { mark: 1, text: ["මුද්‍රණය නොකර තිරයේම බිල බලන්න.", "See the bill on the screen without printing."] },
            { mark: 2, text: ["බිලේ පොඩි සටහනක් එක්ක මුද්‍රණය කරන්න.", "Print it with a small note on it."] },
            { mark: 3, text: ["මේ බිලට වුණ හැම දෙයක්ම බලන්න.", "See everything that happened to this bill."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["බිල් මකන්න එපා. වැරැද්දක් නම් අයිතිකාරයාට කියන්න.", "Don't delete bills. If something is wrong, tell the owner."] },
      ],
    },
    {
      id: "finish",
      icon: "ok",
      title: ["බිල ඉවර කරමු", "Finish the bill"],
      pose: "happy",
      say: ["ඔක්කොම ආපහු ඇවිත්, සල්ලිත් හරි නම්, බිල වහමු!", "Everything is back and paid? Let's close the bill!"],
      blocks: [
        {
          kind: "picture",
          shot: "bl-blocked",
          steps: [
            { mark: 1, text: ["බොත්තම අළු පාට ද? මේ අකුරුවලින් කියනවා තව මොනවද කරන්න ඕන කියලා.", "Is the button grey? These words say what is still to do."] },
            { mark: 2, text: ["ඒ ටික කළාම බොත්තම කහ පාට වෙනවා.", "When that is done, the button turns yellow."] },
          ],
        },
        { kind: "picture", shot: "bl-finish", steps: [{ mark: 1, text: ["කහ පාට වුණාම [[invoices.pay.finish]] ඔබන්න.", "When it is yellow, press [[invoices.pay.finish]]."] }] },
        { kind: "picture", shot: "bl-finish2", steps: [{ mark: 1, text: ["ආයෙත් අහනවා. කොළ බොත්තම ඔබන්න.", "It asks once more. Press the green button."] }] },
        { kind: "tip", tone: "stop", feature: "invoices.held_id", text: ["හැඳුනුම්පත තාම කඩේ නම්, මේ කොටුවේ ඒකට හරි ලකුණක් තියෙනවා. ඒ කියන්නේ “ආපහු දුන්නා” කියන එක. කාඩ් එක අතට දුන්නේ නැත්නම් ඒ ලකුණ අයින් කරන්න.", "If the ID card is still in the shop, this window has a tick for it. The tick means “given back”. If you didn't hand over the card, take the tick off."] },
        { kind: "picture", shot: "bl-reopen", feature: "invoices.reopen", steps: [{ mark: 1, text: ["වැරදිලා වැහුවද? [[invoices.pay.openAgain]] ඔබන්න.", "Closed it by mistake? Press [[invoices.pay.openAgain]]."] }] },
      ],
    },
    {
      id: "stuck",
      icon: "broke",
      title: ["හිර වුණාද?", "Are you stuck?"],
      pose: "think",
      say: ["හුස්මක් ගන්න. උත්තරේ මෙතන ඇති.", "Take a breath. The answer may be here."],
      blocks: [
        {
          kind: "help",
          items: [
            { ask: ["බිල ඉවර කරන්න බෑ", "I can't finish the bill"], answer: ["බොත්තමට උඩින් හේතුව ලියලා තියෙනවා. මැෂිනුයි සල්ලියි දෙකම හරි වෙන්න ඕන.", "The reason is written above the button. Both the machines and the money must be right."] },
            { ask: ["වැඩියෙන් සල්ලි ගත්තා", "I took too much money"], answer: ["[[invoices.pay.giveBack]] තෝරලා වැඩිපුර ගාන ආපහු දෙන්න.", "Choose [[invoices.pay.giveBack]] and give back the extra."] },
            { ask: ["මැෂින් එක ඊයේ ගෙනාවේ", "The machine came back yesterday"], answer: ["[[invoices.pay.takeBack]] කොටුවේ උඩ කැලැන්ඩරේ ඔබලා ඒ දවස තෝරන්න. හේතුවක් අහනවා.", "In [[invoices.pay.takeBack]], press the calendar at the top and choose that day. It asks for a reason."] },
            { ask: ["එයාට බිල් ගොඩක් තියෙනවා", "They have many bills"], feature: "invoices.settle", answer: ["උඩ [[invoices.newBill.settle]] ඔබන්න. ඔක්කොම එකට හදන්න පුළුවන්.", "Press [[invoices.newBill.settle]] at the top. You can do them all together."] },
            { ask: ["මට බොත්තමක් පේන්නේ නෑ", "I can't see a button"], answer: ["ඔයාට ඒකට අවසර නැතුව ඇති. අයිතිකාරයාගෙන් අහන්න.", "You may not be allowed to use it. Ask the owner."] },
          ],
        },
      ],
    },
  ],
};

export const settleGuide: Guide = {
  id: "settle",
  icon: "hand",
  feature: "invoices.settle",
  title: ["ගණන් බේරන හැටි", "How to settle"],
  say: [
    "එක කෙනෙකුට බිල් ගොඩක් තියෙනවද? ඔක්කොම එක පාර බේරමු. පියවර 5යි!",
    "Does one person have many bills? Let's settle them all at once. Just 5 steps!",
  ],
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
