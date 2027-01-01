import type { Guide } from "./types";

export const newBillGuide: Guide = {
  id: "new",
  icon: "plus",
  title: ["අලුත් බිලක් දාන හැටි", "How to make a new bill"],
  say: [
    "ආයුබෝවන්! අපි එකට බිලක් දාමු. පාර දිගේ අංක 1 ඉඳන් යමු. පොඩ්ඩක්වත් අමාරු නෑ!",
    "Hello! Let's make a bill together. Follow the road from number 1. It is easy!",
  ],
  stations: [
    { icon: "who", colour: "#B45309", lesson: "find", title: ["කාටද?", "Who?"], text: ["බඩු ගන්න කෙනා හොයන්න", "Find the customer"] },
    { icon: "what", colour: "#7C3AED", lesson: "pick", title: ["මොනවද?", "What?"], text: ["මැෂින් එකේ පින්තූරය ඔබන්න", "Press the machine's picture"] },
    { icon: "cal", colour: "#BE185D", lesson: "day", title: ["කවදද?", "Which day?"], text: ["ආපහු ගේන දවස දාන්න", "Put the day it comes back"] },
    { icon: "cash", colour: "#047857", lesson: "money", title: ["කීයද?", "How much?"], text: ["ගත්ත සල්ලි ගහන්න", "Type the money you took"] },
    { icon: "nic", colour: "#0F766E", lesson: "kept", feature: "invoices.held_id", title: ["තියාගත්තද?", "Kept it?"], text: ["හැඳුනුම්පත තියාගත්තද කියන්න", "Say if you kept the ID card"] },
    { icon: "ok", colour: "#C2410C", lesson: "give", title: ["දෙන්න", "Give"], text: ["ලොකු කහ බොත්තම ඔබන්න", "Press the big yellow button"] },
    { icon: "print", colour: "#334155", lesson: "after", title: ["බිල දෙන්න", "Hand the bill"], text: ["මුද්‍රණය කරලා අත්සන් ගන්න", "Print it and get it signed"] },
  ],
  lessons: [
    {
      id: "screen",
      icon: "home",
      title: ["තිරය අඳුනගමු", "Meet the screen"],
      pose: "point",
      say: [
        "තිරයේ කොටු තුනයි තියෙන්නේ. වමේ ඉඳන් දකුණට යන්න. ඒ විතරයි!",
        "The screen has only three boxes. Go from left to right. That is all!",
      ],
      blocks: [
        {
          kind: "picture",
          shot: "nb-screen",
          steps: [
            { mark: 1, text: ["උඩ බොත්තම්: [[invoices.newBill.newBill]] අලුත් බිලකට. [[invoices.newBill.bills]] පරණ බිල් බලන්න.", "Top buttons: [[invoices.newBill.newBill]] for a new bill. [[invoices.newBill.bills]] to see old bills."] },
            { mark: 2, text: ["[[invoices.newBill.who]] බඩු ගන්නේ කවුද?", "[[invoices.newBill.who]] Who is taking the machines?"] },
            { mark: 3, text: ["[[invoices.newBill.what]] ගන්නේ මොන මැෂින්ද?", "[[invoices.newBill.what]] Which machines?"] },
            { mark: 4, text: ["[[invoices.newBill.much]] සල්ලි කීයද? යට තියෙන ලොකු බොත්තමෙන් බිල ඉවරයි.", "[[invoices.newBill.much]] How much money? The big button at the bottom finishes the bill."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["කහ පාට ඔළුව තියෙන කොටුව තමයි දැන් කරන්න ඕන එක. කොළ පාට හරි ලකුණ ආවොත් ඒක ඉවරයි.", "The box with the yellow top is the one to do now. A green tick means that box is done."] },
        {
          kind: "picture",
          shot: "nb-phone",
          steps: [
            { mark: 1, text: ["ෆෝන් එකේ පේන්නේ එක කොටුවයි. මාරු වෙන්න යට බොත්තම් ඔබන්න. මේ [[invoices.newBill.who]]", "A phone shows one box at a time. Use the buttons at the bottom to change. This is [[invoices.newBill.who]]"] },
            { mark: 2, text: ["මේ [[invoices.newBill.what]]", "This is [[invoices.newBill.what]]"] },
            { mark: 3, text: ["මේ [[invoices.newBill.much]]", "This is [[invoices.newBill.much]]"] },
          ],
        },
        { kind: "quiz", ask: ["දැන් කරන්න ඕන කොටුව අඳුනගන්නේ කොහොමද?", "How do you know which box to do now?"], right: ["එහි ඔළුව කහ පාටයි", "Its top is yellow"], wrong: ["එහි කොළ හරි ලකුණක් තියෙනවා", "It has a green tick"], why: ["කහ = දැන් කරන්න. කොළ හරි ලකුණ = ඉවරයි.", "Yellow = do it now. Green tick = done."] },
      ],
    },
    {
      id: "find",
      icon: "find",
      title: ["කෙනා හොයමු", "Find the customer"],
      pose: "point",
      say: ["ඉස්සෙල්ලාම හොයලා බලන්න. කලින් ආපු කෙනෙක් නම් දැනටමත් ඉන්නවා!", "Always search first. If they came before, they are already here!"],
      blocks: [
        {
          kind: "picture",
          shot: "nb-find",
          steps: [
            { mark: 1, text: ["මෙතන ඔබලා නම හරි, දුරකථන අංකය හරි, හැඳුනුම්පත් අංකය හරි ගහන්න.", "Press here. Type the name, the phone number or the ID number."] },
            { mark: 2, text: ["යටින් එයාව පේනවා. දුරකථන අංකයත් බලලා එයාව ඔබන්න.", "They show up below. Check the phone number too, then press them."] },
            { mark: 3, text: ["කොහෙත්ම නැත්නම් විතරක් [[invoices.newBill.newPerson]] ඔබන්න.", "Only when they are not there, press [[invoices.newBill.newPerson]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["එකම නම තියෙන අය දෙන්නෙක් ඉන්න පුළුවන්. “ඔයාගේ දුරකථන අංකය කීයද?” කියලා අහන්න.", "Two people can have the same name. Ask: “What is your phone number?”"] },
        { kind: "quiz", ask: ["කෙනෙක් ආවම මුලින්ම මොකද කරන්නේ?", "Someone walks in. What do you do first?"], right: ["එයාව හොයලා බලනවා", "Search for them"], wrong: ["අලුත් කෙනෙක් විදිහට දානවා", "Add them as a new person"], why: ["එකම කෙනා දෙපාරක් දැම්මොත්, එයාගේ පරණ ණය පේන්නේ නෑ.", "If you add the same person twice, you can't see their old debts."] },
      ],
    },
    {
      id: "new",
      icon: "nic",
      title: ["අලුත් කෙනෙක් දාමු", "Add a new person"],
      pose: "happy",
      say: ["හැඳුනුම්පත අතට ගන්න. ඒකේ තියෙන විදිහටම ගහන්න.", "Hold their ID card. Type it just as it is written."],
      blocks: [
        {
          kind: "picture",
          shot: "nb-new",
          steps: [
            { mark: 1, feature: "customers.id_photos", text: ["මෙතන ඔබලා හැඳුනුම්පතේ ඉස්සරහයි පිටිපස්සයි ෆොටෝ ගන්න.", "Press here. Take a photo of the front and back of the ID card."] },
            { mark: 2, text: ["[[customerForm.person]] ද [[customerForm.company]] ද කියලා තෝරන්න.", "Choose [[customerForm.person]] or [[customerForm.company]]."] },
            { mark: 3, text: ["හැඳුනුම්පත් අංකය ගහන්න.", "Type the ID number."] },
            { mark: 4, text: ["මුල් නමයි වාසගමයි ගහන්න.", "Type the first name and the last name."] },
            { mark: 5, text: ["දුරකථන අංකය ගහන්න. එවෙලේම කෝල් එකක් දීලා බලන්න.", "Type the phone number. Ring it right then to check it."] },
            { mark: 6, text: ["ඉන්න තැන ගහන්න.", "Type where they live."] },
            { mark: 7, text: ["[[common.save]] ඔබන්න. එයා බිලට එනවා.", "Press [[common.save]]. They go on the bill."] },
          ],
        },
        {
          kind: "picture",
          shot: "nb-taken",
          steps: [
            { mark: 1, text: ["අංකය ගැහුවම රතු කොටුවක් ආවද? ඒ කියන්නේ එයා දැනටමත් ඉන්නවා.", "Did a red box come after you typed the number? That means they are already here."] },
            { mark: 2, text: ["ආයෙත් දාන්න එපා. [[customerForm.useThis]] ඔබන්න.", "Don't add them again. Press [[customerForm.useThis]]."] },
          ],
        },
        { kind: "quiz", ask: ["“දැනටමත් ඉන්නවා” කියලා රතු කොටුවක් ආවා. මොකද කරන්නේ?", "A red box says “Already here”. What do you do?"], right: ["“මේ කෙනා ගන්න” ඔබනවා", "Press “Use this person”"], wrong: ["අංකය ටිකක් වෙනස් කරලා ගහනවා", "Change the number a little"], why: ["වැරදි අංකයක් ගැහුවොත් පස්සේ එයාව හොයාගන්න බෑ.", "With a wrong number you can't find them later."] },
      ],
    },
    {
      id: "check",
      icon: "shield",
      title: ["දෙන්න පුළුවන්ද බලමු", "Check before you give"],
      pose: "stop",
      say: ["පාරේ ලයිට් වගේම තමයි! කොළ නම් යන්න. කහ නම් පරිස්සමින්. රතු නම් නවතින්න.", "It is just like a traffic light! Green, go. Yellow, be careful. Red, stop."],
      blocks: [
        { kind: "draw", draw: "lights", feature: "customers.risk" },
        {
          kind: "picture",
          shot: "nb-person",
          steps: [
            { mark: 1, text: ["වැරදි කෙනෙක් ද? මේ × එක ඔබලා ආයෙත් හොයන්න.", "Wrong person? Press this × and search again."] },
            { mark: 2, feature: "customers.risk", text: ["එයාගේ පාට මෙතන. කොළ, කහ, නැත්නම් රතු.", "Their colour is here: green, yellow or red."] },
            { mark: 3, text: ["බිල් කීයක් තියෙනවද, තාම ඉවර නැති ඒවා කීයද කියලා මෙතන.", "How many bills they have, and how many are still open."] },
            { mark: 4, text: ["පරණ බිල් මෙතන. සල්ලි, මැෂින්, හැඳුනුම්පත කියලා පොඩි කොටු තුනක් තියෙනවා. ඔක්කොම කොළ නම් හරි.", "Old bills are here. Each has three small boxes: money, machines, ID card. All green means fine."] },
          ],
        },
        {
          kind: "tip",
          tone: "stop",
          text: ["[[invoices.newBill.doNotGive]] කියලා ආවොත් බඩු දෙන්න එපා. අයිතිකාරයාට කතා කරන්න.", "If it says [[invoices.newBill.doNotGive]], don't give anything. Call the owner."],
        },
        { kind: "quiz", feature: "customers.risk", ask: ["එයාගේ කොටුව කහ පාටයි. මොකද කරන්නේ?", "Their box is yellow. What do you do?"], right: ["පරණ සල්ලි ඉල්ලලා, පස්සේ දෙනවා", "Take the old money, then give"], wrong: ["එහෙම්මම බඩු දෙනවා", "Just give the machines"], why: ["කහ කියන්නේ පරණ සල්ලි තියෙනවා කියන එක.", "Yellow means they still owe old money."] },
      ],
    },
    {
      id: "pick",
      icon: "what",
      title: ["මැෂින් තෝරමු", "Pick the machines"],
      pose: "point",
      say: ["කඩේක බඩු කූඩෙට දානවා වගේ. පින්තූරය එක පාරක් ඔබන්න, එක මැෂින් එකක් බිලට එනවා.", "It is like filling a shopping basket. Press the picture once and one machine goes on the bill."],
      blocks: [
        {
          kind: "picture",
          shot: "nb-pick",
          steps: [
            { mark: 1, text: ["මැෂින් එකේ නම මෙතන ගැහුවම ඉක්මනට හොයාගන්න පුළුවන්.", "Type the machine's name here to find it fast."] },
            { mark: 2, text: ["වර්ගය අනුව බලන්නත් පුළුවන්. උදාහරණයක්: බ්‍රේකර් විතරක්.", "You can also look by type. For example: only breakers."] },
            { mark: 3, text: ["පින්තූරය ඔබන්න. මැෂින් එක බිලට එනවා!", "Press the picture. The machine goes on the bill!"] },
            { mark: 4, text: ["මේ අංකයෙන් කියන්නේ කඩේ කීයක් තියෙනවද කියලා.", "This number shows how many are in the shop."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["පලංචි වගේ ගොඩක් තියෙන බඩු නම් ආයෙ ආයෙත් ඔබන්න පුළුවන්. තමන්ගේම අංකයක් තියෙන මැෂින් එකක් දාන්න පුළුවන් එක පාරයි.", "Things you have many of, like scaffolds, can be pressed again and again. A machine with its own number can be added only once."] },
        { kind: "tip", tone: "stop", text: ["තමන්ගේ අංකයක් තියෙනවා නම්, මැෂින් එකේ ගහලා තියෙන අංකයයි තිරයේ අංකයයි එකමද බලන්න.", "If the machine has a number, check that it matches the number on the screen."] },
      ],
    },
    {
      id: "count",
      icon: "basket",
      title: ["ගණන හදමු", "Fix how many"],
      pose: "point",
      say: ["− එකෙන් අඩු වෙනවා. + එකෙන් වැඩි වෙනවා. හරිම ලේසියි!", "− makes it less. + makes it more. So easy!"],
      blocks: [
        {
          kind: "picture",
          shot: "nb-lines",
          steps: [
            { mark: 1, text: ["පලංචි 4ක් ඕනද? + ඔබලා 4 කරන්න. අංකය උඩ ඔබලා ගහන්නත් පුළුවන්.", "Want 4 scaffolds? Press + until it says 4. You can also press the number and type."] },
            { mark: 2, text: ["මේ පේළියේ සල්ලි ගාන. ගණන වෙනස් කරද්දි මේකත් වෙනස් වෙනවා.", "The money for this row. It changes when you change the count."] },
            { mark: 3, text: ["වැරදි එකක් ද? × ඔබලා අයින් කරන්න.", "Wrong one? Press × to take it off."] },
          ],
        },
        { kind: "quiz", ask: ["ඩ්‍රිල් එකක් වැරදිලා බිලට ආවා. මොකද කරන්නේ?", "A drill went on the bill by mistake. What do you do?"], right: ["ඒ පේළියේ × ඔබනවා", "Press × on its row"], wrong: ["ගාන 0 කරලා තියනවා", "Make its price 0 and leave it"], why: ["× ඔබුවම ඒක බිලෙන් යනවා. නැත්නම් මැෂින් එක එළියේ කියලා පේනවා.", "× takes it off the bill. If not, the app thinks the machine went out."] },
      ],
    },
    {
      id: "day",
      icon: "cal",
      title: ["ආපහු ගේන දවස", "The day it comes back"],
      pose: "think",
      feature: "invoices.return_day",
      say: ["අහන්න: “කවදද ආපහු ගේන්නේ?” පුස්තකාලෙන් පොතක් ගන්නවා වගේ තමයි.", "Ask: “When will you bring it back?” It is like borrowing a library book."],
      blocks: [
        { kind: "picture", shot: "nb-day1", steps: [{ mark: 1, text: ["මැෂින් එකේ පේළියේ කැලැන්ඩරේ තියෙන **+ දවස්** බොත්තම ඔබන්න.", "On the machine's row, press the **+ days** button with the calendar."] }] },
        { kind: "picture", shot: "nb-day2", steps: [{ mark: 1, text: ["දවස් 2කට නම් + ඔබලා 2 කරන්න. ආපහු ගේන දිනයත් ගානත් තනියම හැදෙනවා!", "For 2 days, press + until it says 2. The return date and the price fix themselves!"] }] },
        { kind: "tip", tone: "stop", text: ["හැම මැෂින් එකකටම දවස දාන්න ඕන. එකක් හරි මඟ ඇරුණොත් යට බොත්තමේ [[risk.returnDay]] කියලා වැටෙනවා.", "Every machine needs a day. If you miss one, the button at the bottom says [[risk.returnDay]]."] },
        { kind: "quiz", ask: ["පලංචිත් මික්සර් එකත් දෙකම දෙනවා. දවස දාන්නේ කීයකටද?", "You give a mixer and scaffolds. How many rows need a day?"], right: ["දෙකටම", "Both"], wrong: ["මික්සර් එකට විතරයි", "Only the mixer"], why: ["දවසක් නැති මැෂින් එකක් පරක්කුද කියලා දැනගන්න බෑ.", "Without a day, nobody knows if a machine is late."] },
      ],
    },
    {
      id: "price",
      icon: "cut",
      title: ["ගාන හැදෙන හැටි", "How the price works"],
      pose: "think",
      say: ["සමහර බඩුවලට මුල් දවස් ටිකට එක ගානයි. ඊට පස්සේ දවසකට තව ටිකක් එකතු වෙනවා.", "Some things have one price for the first few days. After that, each day adds a little."],
      blocks: [
        { kind: "draw", draw: "days" },
        {
          kind: "picture",
          shot: "nb-price",
          steps: [
            { mark: 1, text: ["ගාන වෙනස් කරන්න ඕනද? ගාන උඩ ඔබන්න. මේ කොටුව ඇරෙනවා.", "Need to change the price? Press the price. This part opens."] },
            { mark: 2, text: ["[[invoices.newBill.base]]: මුල් දවස් ටිකට ගන්න ගාන.", "[[invoices.newBill.base]]: the price for the first days."] },
            { mark: 3, text: ["[[invoices.newBill.cover]]: ඒ ගානට දවස් කීයක් දෙනවද?", "[[invoices.newBill.cover]]: how many days that price covers."] },
            { mark: 4, text: ["[[invoices.newBill.extra]]: ඊට පස්සේ දවසකට කීයද?", "[[invoices.newBill.extra]]: how much for each day after that."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["අයිතිකාරයා කිව්වොත් විතරක් ගාන වෙනස් කරන්න.", "Change a price only when the owner says so."] },
        { kind: "quiz", ask: ["පලංචියක් රු. 250යි, දවස් 5කට. දවස් 3කින් ගෙනාවොත් කීයද?", "A scaffold is Rs. 250 for 5 days. It comes back after 3 days. How much?"], right: ["රු. 250", "Rs. 250"], wrong: ["රු. 150", "Rs. 150"], why: ["මුල් දවස් 5ටම එකම ගානයි. ඉක්මනට ගෙනාවත් අඩු වෙන්නේ නෑ.", "The first 5 days have one price. Coming back early doesn't make it less."] },
      ],
    },
    {
      id: "hardware",
      icon: "nut",
      title: ["ඇණ, කම්බි වගේ දේවල්", "Nails, wire and other items"],
      pose: "happy",
      feature: "invoices.hardware",
      say: ["විකුණන පොඩි බඩු ආපහු ගේන්නේ නෑ. ඒවා දාන්නේ වෙන තැනකින්.", "Small things you sell don't come back. They go in from a different place."],
      blocks: [
        { kind: "picture", shot: "nb-hwbar", steps: [{ text: ["මැෂින් යට තියෙන [[invoices.hardware.title]] ඔබන්න.", "Press [[invoices.hardware.title]] under the machines."] }] },
        {
          kind: "picture",
          shot: "nb-hardware",
          steps: [
            { mark: 1, text: ["බඩුවේ නම ගහන්න. උදාහරණයක්: ඇණ 1kg.", "Type the name. For example: Nails 1kg."] },
            { mark: 2, text: ["මුළු ගාන ගහන්න.", "Type the full price."] },
            { mark: 3, text: ["එක් කරන්න ඔබන්න. තව බඩු තියෙනවා නම් ආයෙත් එහෙමම කරන්න.", "Press the add button. Do the same again for more items."] },
            { mark: 4, text: ["ඔක්කොම දැම්මම [[invoices.hardware.done]] ඔබන්න.", "When all are in, press [[invoices.hardware.done]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["බිලේ එක මැෂින් එකක් හරි තියෙන්න ඕන. හාඩ්වෙයාර් විතරක් දාලා බිලක් දෙන්න බෑ.", "The bill needs at least one machine. You can't give a bill with only hardware on it."] },
      ],
    },
    {
      id: "fees",
      icon: "truck",
      title: ["ප්‍රවාහනයයි වට්ටමයි", "Transport and discount"],
      pose: "point",
      feature: ["invoices.transport", "invoices.discount"],
      say: ["ලොරියෙන් යවනවා නම් ගාන එකතු වෙනවා. වට්ටමක් දුන්නොත් ගාන අඩු වෙනවා.", "Sending it by lorry adds money. A discount takes money off."],
      blocks: [
        {
          kind: "picture",
          shot: "nb-fees",
          steps: [
            { mark: 1, feature: "invoices.transport", text: ["ලොරි ගානක් තියෙනවා නම් [[invoices.transport]] ඔබලා ගාන ගහන්න.", "If there is a lorry charge, press [[invoices.transport]] and type it."] },
            { mark: 2, feature: "invoices.discount", text: ["ගාන අඩු කරනවා නම් [[common.discount]] ඔබන්න.", "To take money off, press [[common.discount]]."] },
            { mark: 3, text: ["ගාන ගහන්න. පාට නෝට්ටු ඔබලා එකතු කරන්නත් පුළුවන්.", "Type the amount. You can also press the coloured notes to add."] },
            { mark: 4, feature: "invoices.discount", text: ["වට්ටමක් දුන්නොත් හේතුව තෝරන්නම ඕන. [[invoices.newBill.why]]", "A discount must have a reason. Choose one. [[invoices.newBill.why]]"] },
          ],
        },
        { kind: "tip", tone: "stop", feature: "invoices.discount", text: ["හේතුවක් නැතුව වට්ටමක් දෙන්න බෑ. බොත්තම අළු පාට වෙලා [[invoices.newBill.why]] කියලා අහනවා.", "You can't give a discount without a reason. The button goes grey and asks [[invoices.newBill.why]]"] },
      ],
    },
    {
      id: "sum",
      icon: "list",
      title: ["එකතුව කියවමු", "Read the total"],
      pose: "think",
      say: ["මේක ඉස්කෝලේ කරන එකතු කිරීමක් විතරයි. එකට හදමු!", "This is just a school sum. Let's do it together!"],
      blocks: [
        { kind: "draw", draw: "sum" },
        {
          kind: "picture",
          shot: "nb-sum",
          steps: [
            { mark: 1, text: ["මැෂින් ඔක්කොගෙම ගාන.", "The price of all the machines."] },
            { mark: 2, feature: "invoices.transport", text: ["ලොරි ගාන එකතු වෙනවා.", "The lorry charge is added."] },
            { mark: 3, feature: "invoices.discount", text: ["වට්ටම අඩු වෙනවා.", "The discount is taken off."] },
            { mark: 4, text: ["[[invoices.newBill.total]]: එයා ගෙවන්න ඕන මුළු ගාන.", "[[invoices.newBill.total]]: all they must pay."] },
            { mark: 5, text: ["කොළ පාටින්: දැන් ගත්ත සල්ලි.", "In green: the money you took now."] },
            { mark: 6, text: ["රතු පාටින්: තව දෙන්න තියෙන සල්ලි.", "In red: the money they still have to pay."] },
          ],
        },
      ],
    },
    {
      id: "money",
      icon: "cash",
      title: ["සල්ලි ගමු", "Take the money"],
      pose: "happy",
      say: ["ඉස්සෙල්ලා සල්ලි අතට ගන්න. ගණන් කරන්න. ඊට පස්සේ ගහන්න.", "First take the money in your hand. Count it. Then type it."],
      blocks: [
        {
          kind: "picture",
          shot: "nb-money",
          steps: [
            { mark: 1, text: ["[[invoices.newBill.paidNow]] යටින් ගත්ත ගාන ගහන්න.", "Under [[invoices.newBill.paidNow]], type how much you took."] },
            { mark: 2, text: ["නැත්නම් නෝට්ටු ඔබන්න. 5,000 නෝට්ටුවක් ගත්තා නම් 5,000 එක පාරක් ඔබන්න.", "Or press the notes. Got one 5,000 note? Press 5,000 once."] },
            { mark: 3, text: ["දුන්නේ සල්ලි ද, කාඩ් ද, බැංකුවට ද, චෙක් ද කියලා තෝරන්න.", "Choose how they paid: cash, card, bank or cheque."] },
          ],
        },
        { kind: "pair", yes: [["අතට ගත්ත ගානම ගහන්න", "Type exactly what you took"], ["සල්ලි ගත්තේ නැත්නම් හිස්ව තියන්න", "Leave it empty if you took nothing"]], no: [["“හෙට දෙන්නම්” කියපු සල්ලි ගහන්න එපා", "Don't type money promised for tomorrow"], ["දළ ගානක් ගහන්න එපා", "Don't type a guess"]] },
        { kind: "quiz", ask: ["එකතුව 9,000යි. එයා 5,000ක් දුන්නා. ගහන්නේ කීයද?", "The total is 9,000. They gave 5,000. What do you type?"], right: ["5,000", "5,000"], wrong: ["9,000", "9,000"], why: ["ගත්ත ගානම ගහන්න. ඉතිරි 4,000 තනියම රතුවෙන් පෙන්නනවා.", "Type what you took. The other 4,000 shows in red by itself."] },
      ],
    },
    {
      id: "kept",
      icon: "nic",
      title: ["හැඳුනුම්පත තියාගත්තද?", "Did you keep the ID card?"],
      pose: "stop",
      feature: "invoices.held_id",
      say: ["පරිස්සමින්! හැම අලුත් බිලකම හැඳුනුම්පත තියාගත්තා කියලයි පටන් ගන්නේ.", "Careful! Every new bill starts by saying you kept the ID card."],
      blocks: [
        { kind: "picture", shot: "nb-kept", steps: [{ mark: 1, text: ["කළු පාට = කඩේ තියාගත්තා. තියාගත්තේ නැත්නම් ඒක ඔබලා අළු පාට කරන්න.", "Dark = you kept it in the shop. If you didn't keep it, press it to turn it light."] }] },
        { kind: "pair", yes: [["තියාගත්ත එක කළු පාට කරන්න", "Make the one you kept dark"], ["බලපත්‍රය ගත්තා නම් ඒක තෝරන්න", "Choose the licence if you kept that"]], no: [["අතේ නැති එකක් කළු පාට කරලා තියන්න එපා", "Don't leave one dark if you don't have it"]] },
        { kind: "quiz", ask: ["එයා හැඳුනුම්පත දුන්නේ නෑ. මොකද කරන්නේ?", "They did not leave an ID card. What do you do?"], right: ["කළු කොටුව ඔබලා අළු කරනවා", "Press the dark box to turn it off"], wrong: ["එහෙම්මම තියනවා", "Leave it as it is"], why: ["නැත්නම් පස්සේ එයා ඇවිත් “මගේ හැඳුනුම්පත කෝ?” කියලා අහයි!", "If not, they may come back and ask, “Where is my ID card?”"] },
      ],
    },
    {
      id: "give",
      icon: "ok",
      title: ["දැන් දෙමු!", "Now give it!"],
      pose: "happy",
      say: ["බොත්තම කහ පාට නම් ඔක්කොම හරි. අළු පාට නම් මොකක් හරි අඩුයි. ඒකම කියනවා මොකක්ද අඩු කියලා!", "A yellow button means all is ready. Grey means something is missing, and it tells you what!"],
      blocks: [
        { kind: "draw", draw: "grey" },
        {
          kind: "picture",
          shot: "nb-confirm",
          steps: [
            { mark: 1, text: ["[[invoices.newBill.give]] එබුවම මේක එනවා. කෙනා හරිද?", "This opens when you press [[invoices.newBill.give]]. Is it the right person?"] },
            { mark: 2, text: ["මැෂිනුයි, ගණනයි, දවසුයි හරිද?", "Are the machines, the counts and the days right?"] },
            { mark: 3, text: ["සල්ලි හරිද? මේ ටික එයාටත් කියන්න.", "Is the money right? Read it out to them too."] },
            { mark: 4, text: ["[[invoices.newBill.give]]: බිල හදනවා, මුද්‍රණය වෙන්නේ නෑ.", "[[invoices.newBill.give]]: makes the bill and doesn't print."] },
            { mark: 5, text: ["[[invoices.newBill.givePrint]]: බිල හදලා එවෙලේම මුද්‍රණය කරනවා.", "[[invoices.newBill.givePrint]]: makes the bill and prints it right away."] },
          ],
        },
        {
          kind: "picture",
          shot: "nb-nopay",
          steps: [{ mark: 1, text: ["සල්ලි ගත්තේ නැත්නම් මේ කහ පාට කොටුව එනවා. අමතක වුණා නම් ආපස්සට ගිහින් ගාන ගහන්න. පස්සේ දෙනවා නම් එහෙම්මම දෙන්න පුළුවන්.", "This yellow box shows when you took no money. If you forgot, go back and type it. If they pay later, you can still give."] }],
        },
        { kind: "tip", tone: "stop", text: ["මෙතනින් ඔබපු ගමන් බිල හැදෙනවා. ඒ නිසා ඔබන්න කලින් ආයෙත් එක පාරක් බලන්න.", "The bill is made as soon as you press. So look once more before you press."] },
      ],
    },
    {
      id: "after",
      icon: "sign",
      title: ["අත්සනයි බිලයි", "Sign and print"],
      pose: "happy",
      say: ["නියමයි! බිල හැදුවා. තව පොඩි වැඩ දෙකයි.", "Well done! The bill is made. Just two small things left."],
      blocks: [
        {
          kind: "picture",
          shot: "nb-after",
          steps: [
            { mark: 1, feature: "invoices.signature", text: ["[[invoices.billPrint.sign]] ඔබලා අත්සන් ගන්න.", "Press [[invoices.billPrint.sign]] to get it signed."] },
            { mark: 2, text: ["[[invoices.billWindow.printBill]] ඔබලා බිල අතට දෙන්න.", "Press [[invoices.billWindow.printBill]] and hand over the bill."] },
            { mark: 3, text: ["ඉවරද? [[invoices.newBill.next]] ඔබන්න. හිස් බිලක් එනවා.", "All done? Press [[invoices.newBill.next]]. You get a fresh, empty bill."] },
          ],
        },
        {
          kind: "picture",
          shot: "nb-sign",
          feature: "invoices.signature",
          steps: [
            { mark: 1, text: ["ෆෝන් එකක කැමරාව මේ කොටුවට අල්ලන්න. අත්සන් කරන තැන ෆෝන් එකේ ඇරෙනවා.", "Point a phone's camera at this square. The place to sign opens on the phone."] },
            { mark: 2, text: ["එයයි කඩේ කෙනයි දෙන්නම අත්සන් කරන්න ඕන.", "The customer and the shop person both sign."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["බඩු දෙන්න කලින් මැෂින් එක වැඩ කරනවද කියලා එයාට පෙන්නන්න.", "Before they leave, show them that the machine works."] },
      ],
    },
    {
      id: "story",
      icon: "star",
      title: ["නිමල්ගේ කතාව", "Nimal's story"],
      pose: "happy",
      say: ["දැන් මුල ඉඳන් අගට එක බිලක් බලමු. මේ නිමල්. එයා ගෙයක් හදනවා.", "Now let's watch one bill from start to end. This is Nimal. Nimal is building a house."],
      blocks: [
        { kind: "draw", draw: "story" },
        { kind: "picture", shot: "nb-full", steps: [{ text: ["නිමල්ගේ බිල ඉවර වුණාම තිරය පේන්නේ මෙහෙමයි.", "This is how the screen looks when Nimal's bill is ready."] }] },
        { kind: "quiz", ask: ["නිමල් තව දෙන්න ඕන කීයද?", "How much does Nimal still have to pay?"], right: ["රු. 4,000", "Rs. 4,000"], wrong: ["රු. 9,000", "Rs. 9,000"], why: ["9,000න් 5,000ක් දුන්නා. 9,000 − 5,000 = 4,000.", "Nimal paid 5,000 of the 9,000. 9,000 − 5,000 = 4,000."] },
      ],
    },
    {
      id: "stuck",
      icon: "broke",
      title: ["හිර වුණාද?", "Are you stuck?"],
      pose: "think",
      say: ["බය වෙන්න එපා! මේකෙන් උත්තරේ හොයමු.", "Don't worry! Let's find the answer here."],
      blocks: [
        {
          kind: "help",
          items: [
            { ask: ["ලොකු බොත්තම අළු පාටයි", "The big button is grey"], answer: ["ඒකේ තියෙන වචනේ කියවන්න. ඔබන්න. අඩු තැනට තිරයම යනවා.", "Read the word on it. Press it. The screen takes you to what is missing."] },
            { ask: ["වැරදි කෙනෙක් තෝරලා", "I picked the wrong person"], answer: ["එයාගේ නම ළඟ × ඔබන්න. ආයෙත් හොයන්න. මැෂින් ටික එහෙම්මම තියෙනවා.", "Press × beside their name and search again. The machines stay."] },
            { ask: ["මැෂින් එක පේන්නේ නෑ", "I can't see the machine"], answer: ["කඩේ තියෙන ඒවා විතරයි පේන්නේ. එළියේ ගිහින් ඇති. [[invoices.newBill.bills]] එකේ බලන්න.", "Only machines in the shop show. It may be out. Look in [[invoices.newBill.bills]]."] },
            { ask: ["බිල මුද්‍රණය වුණේ නෑ", "The bill did not print"], answer: ["ප්‍රින්ටරේ දාලද, කඩදාසි තියෙනවද බලන්න. බිල හැදිලා තියෙන්නේ. ආයෙත් බිලක් දාන්න එපා. [[invoices.newBill.bills]] එකට ගිහින් [[invoices.billWindow.printBill]] ඔබන්න.", "Check that the printer is on and has paper. The bill is already made, so don't make it again. Go to [[invoices.newBill.bills]] and press [[invoices.billWindow.printBill]]."] },
            { ask: ["ගාන විතරක් ලියලා දෙන්න කියනවා", "They only want the price on paper"], feature: "invoices.price_slip", answer: ["[[invoices.newBill.give]] බොත්තම ළඟ පොඩි ප්‍රින්ටර් බොත්තම ඔබන්න. ඒකෙන් බිලක් හැදෙන්නේ නෑ.", "Press the small printer button beside [[invoices.newBill.give]]. It doesn't make a bill."] },
            { ask: ["ඊයේ දුන්න එකක් අද දාන්නේ", "I gave it yesterday and add it today"], feature: "invoices.bill_date", answer: ["[[invoices.newBill.much]] කොටුවේ උඩ කැලැන්ඩරේ ඔබන්න. දුන්න දවස තෝරන්න. පහළ පින්තූරේ බලන්න.", "Press the calendar at the top of [[invoices.newBill.much]]. Choose the day you gave it. See the picture below."] },
            { ask: ["බිල දුන්නට පස්සේ වැරැද්දක් දැක්කා", "I saw a mistake after giving"], answer: ["බය වෙන්න එපා. බිල මකන්නත් එපා. අයිතිකාරයාට කියන්න. ගොඩක් දේවල් [[invoices.newBill.bills]] එකෙන් හදන්න පුළුවන්.", "Don't worry, and don't delete the bill. Tell the owner. Many things can be fixed in [[invoices.newBill.bills]]."] },
          ],
        },
        {
          kind: "picture",
          shot: "nb-date",
          feature: "invoices.bill_date",
          steps: [
            { mark: 1, text: ["බඩු දුන්න දවසයි වෙලාවයි මෙතන තෝරන්න.", "Choose the day and time you gave the machines."] },
            { mark: 2, text: ["ආයෙත් අද දවසටම හරවන්න මේක ඔබන්න.", "Press this to go back to now."] },
          ],
        },
      ],
    },
  ],
};
