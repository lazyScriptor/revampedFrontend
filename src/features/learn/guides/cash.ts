import type { Guide } from "../types";

export const cashGuide: Guide = {
  id: "cash",
  tab: "nav.cashLocker",
  group: "money",
  screens: [{ path: "/locker" }],
  icon: "drawerIn",
  feature: "cash_locker",
  can: "locker:count",
  title: ["ලොකරයේ සල්ලි ගණන් කරමු", "Count the locker cash"],
  say: ["උදේ ගණන් කරන්න, දවල් ලියන්න, රෑට ආයෙත් ගණන් කරන්න. එච්චරයි!", "Count in the morning, write it down in the day, count again at night. That's all!"],
  story: {
    title: ["ඇයි මේක ඕන? තේ එකේ කතාව", "Why do we need this? The story of the tea"],
    frames: [
      { mood: "start", art: [{ icon: "drawerOut" }, { money: 200 }], text: ["දවල් තේ ගේන්න ලොකරයෙන් රු. 200ක් ගත්තා. කවුරුත් ලිව්වේ නෑ.", "At noon someone took Rs. 200 from the locker for tea. Nobody wrote it down."] },
      { mood: "think", art: [{ icon: "cash" }, { icon: "find" }], text: ["රෑ ගණන් කරද්දී රු. 200ක් අඩුයි. තේ එක කාටවත් මතක නෑ.", "At night the cash was Rs. 200 short. Nobody remembered the tea."] },
      { mood: "bad", art: [{ icon: "who" }, { icon: "broke" }], text: ["හැමෝම එකිනෙකා දිහා බැලුවා. කැෂියර් වැරැද්දක් නැතුව බැණුම් ඇහුවා.", "Everyone looked at each other. The cashier was blamed for nothing."] },
      { mood: "good", art: [{ icon: "drawerIn" }, { icon: "ok" }], text: ["ගත්ත වෙලේම ලිව්වා නම්? රෑට සල්ලි හරියටම ගැළපෙනවා. කාටවත් දොස් නෑ!", "And if it was written at once? The cash matches at night. Nobody is blamed!"] },
    ],
  },
  stations: [
    { icon: "drawerIn", colour: "#B45309", lesson: "open", title: ["උදේ ගණන", "Morning count"], text: ["ලොකරය අරිනකොට", "When you open the locker"] },
    { icon: "drawerOut", colour: "#BE185D", lesson: "out", title: ["දවල් ගන්න සල්ලි", "Cash you take out"], text: ["තේ, ඩීසල්, ලොරි", "Tea, diesel, lorry"] },
    { icon: "cash", colour: "#7C3AED", lesson: "count", title: ["රෑ ගණන", "Night count"], text: ["රෑ 12ට කලින්", "Before 12 midnight"] },
    { icon: "ok", colour: "#047857", lesson: "after", title: ["ගැළපෙනවද?", "Does it match?"], text: ["අඩු නම් හේතුව ලියන්න", "If short, write why"] },
    { icon: "clock", colour: "#334155", lesson: "late", title: ["රෑ වෙලා ආපු සල්ලි", "Money that comes late"], text: ["හෙට දාන්න", "Enter it tomorrow"] },
  ],
  lessons: [
    {
      id: "open",
      icon: "drawerIn",
      title: ["උදේ: ලොකරය අරිමු", "Morning: open the locker"],
      pose: "happy",
      say: ["සුබ උදෑසනක්! බිල් දාන්න කලින් ලොකරයේ සල්ලි ගණන් කරමු.", "Good morning! Let's count the locker before the first bill."],
      blocks: [
        {
          kind: "picture",
          shot: "lk-open",
          steps: [
            { mark: 1, text: ["ලොකරයේ තියෙන සල්ලි ඔක්කොම ගණන් කරලා ගාණ ගහන්න.", "Count all the cash in the locker and type the total."] },
            { mark: 2, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "picture", shot: "lk-sure", steps: [{ mark: 1, text: ["ගාණ හරි නම් [[locker.blind.yes]] ඔබන්න. සැක නම් [[locker.blind.again]] ඔබන්න.", "If the amount is right, press [[locker.blind.yes]]. Not sure? Press [[locker.blind.again]]."] }] },
        { kind: "picture", shot: "lk-send", steps: [{ mark: 1, text: ["[[locker.opening.sendToOwner]] ඔබන්න. WhatsApp එක ඇරුණම එතනින් යවන්න.", "Press [[locker.opening.sendToOwner]]. When WhatsApp opens, send it from there."] }] },
        { kind: "tip", tone: "stop", text: ["උදේ ගණන් කළේ නැත්නම් රෑට [[locker.closeDay]] බොත්තම එන්නේ නෑ. එතන [[locker.openDay]] තියෙනවා. මුලින් ඒක කරන්න.", "If nobody counted in the morning, you won't see [[locker.closeDay]] at night. You see [[locker.openDay]]. Do that first."] },
      ],
    },
    {
      id: "out",
      icon: "drawerOut",
      title: ["දවල්: ලොකරයෙන් සල්ලි ගනිමු", "Daytime: take cash out"],
      pose: "point",
      say: ["තේ එකකට ගත්තත් ලියන්න. නැත්නම් රෑට සල්ලි අඩු වෙනවා!", "Even for a cup of tea, write it down. If not, the cash is short at night!"],
      blocks: [
        {
          kind: "picture",
          shot: "lk-out",
          steps: [
            { mark: 1, text: ["[[nav.cashLocker]] ඔබන්න.", "Press [[nav.cashLocker]]."] },
            { mark: 2, text: ["රතු [[locker.cash.out]] එක තෝරන්න.", "Choose the red [[locker.cash.out]]."] },
            { mark: 3, text: ["මොකටද කියලා ඔබන්න. උදා: [[locker.tile.tea]].", "Press what it is for, such as [[locker.tile.tea]]."] },
            { mark: 4, text: ["ගාණ ගහන්න.", "Type the amount."] },
            { mark: 5, text: ["යට රතු බොත්තම ඔබන්න.", "Press the red button at the bottom."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["වැරදුණාද? එවෙලේම [[locker.cash.undo]] ඔබන්න. නැත්නම් විනාඩි 10ක් ඇතුළත ඒ පේළියේ X ඔබන්න.", "Made a mistake? Press [[locker.cash.undo]] straight away, or press the X on that line within 10 minutes."] },
      ],
    },
    {
      id: "count",
      icon: "cash",
      title: ["රෑ: සල්ලි ගණන් කරමු", "Night: count the cash"],
      pose: "point",
      say: ["හැමදාම කඩේ වහන්න කලින්, රෑ 12ට කලින් ඉවර කරන්න.", "Do this every night before you close the shop, and before 12 midnight."],
      blocks: [
        {
          kind: "pair",
          yes: [
            ["අද බිලුයි ගෙවීමුයි ඔක්කොම මුලින් දාන්න.", "First put in all of today's bills and payments."],
            ["ලොකරයෙන් ගත්ත සල්ලිත් දාන්න.", "Put in the cash you took out too."],
          ],
          no: [["ඔයාගේම සල්ලි ලොකරයේ තියන්න එපා.", "Don't keep your own money in the locker."]],
        },
        {
          kind: "picture",
          shot: "lk-close",
          steps: [
            { mark: 1, text: ["වමේ [[nav.cashLocker]] ඔබන්න.", "On the left, press [[nav.cashLocker]]."] },
            { mark: 2, text: ["උඩ [[locker.closeDay]] ඔබන්න.", "At the top, press [[locker.closeDay]]."] },
          ],
        },
        {
          kind: "picture",
          shot: "lk-count",
          steps: [
            { mark: 1, text: ["නෝට්ටුයි කාසියි ඔක්කොම ගණන් කරලා මුළු ගාණ ගහන්න.", "Count all the notes and coins. Type the total."] },
            { mark: 2, text: ["[[locker.close.stays]] = ලොකරයේ තියන ගාණ. [[locker.close.goesHome]] = ගෙදර යවන ගාණ.", "[[locker.close.stays]] is the money that stays in the locker. [[locker.close.goesHome]] is the money that goes home."] },
            { mark: 3, text: ["[[locker.close.save]] ඔබන්න. ගාණ හරි නම් [[locker.blind.yes]] ඔබන්න.", "Press [[locker.close.save]]. If the amount is right, press [[locker.blind.yes]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["පාට බොත්තම් නෝට්ටු වගේ. 5,000 දෙපාරක් ඔබුවම 10,000යි.", "The colour buttons are like notes. Press 5,000 twice and you get 10,000."] },
      ],
    },
    {
      id: "after",
      icon: "ok",
      title: ["ගැළපෙනවද?", "Does it match?"],
      pose: "think",
      say: ["සල්ලි අඩු වුණාට බය වෙන්න එපා. ඇත්ත හේතුව ලියන්න.", "If the cash is short, don't be scared. Write the true reason."],
      blocks: [
        { kind: "picture", shot: "lk-match", steps: [
          { text: ["ගැළපෙනවා නම් [[common.close]] ඔබන්න.", "If it matches, press [[common.close]]."] },
          { text: ["[[locker.close.goesHome]] කියපු ගාණ අරන් වෙනම තියන්න. ඉතුරු ටික ලොකරයේම තියන්න.", "Take out the [[locker.close.goesHome]] amount and keep it apart. Leave the rest in the locker."] },
        ] },
        {
          kind: "picture",
          shot: "lk-short",
          steps: [
            { mark: 1, text: ["කීයක් අඩුද, වැඩිද කියලා මෙතන පේනවා.", "Here you see how much is missing or extra."] },
            { mark: 2, text: ["ඇත්ත හේතුව ලියන්න. දන්නේ නැත්නම් “දන්නේ නෑ” කියලා ලියන්න.", "Write the true reason. If you don't know, write “I don't know”."] },
            { mark: 3, text: ["[[common.save]] ඔබන්න. ඊට පස්සේ ගෙදර යවන ගාණ අරන් වෙනම තියන්න.", "Press [[common.save]]. Then take out the money that goes home and keep it apart."] },
          ],
        },
        {
          kind: "pair",
          yes: [
            ["වැරදි ගාණක් ගැහුවද? එවෙලේම අයිතිකාරයාට කියන්න. සේව් කරපු ගණනක් වෙනස් කරන්න බෑ.", "Typed the wrong amount? Tell the owner straight away. You can't change a saved count."],
          ],
          no: [
            ["හේතුව ලියන්න කලින් X ඔබන්න එපා. පස්සේ ලියන්න බෑ.", "Don't press X before you write the reason. You can't write it later."],
            ["ගාණ හරියන්න කියලා ඔයාගේ සල්ලි දාන්න එපා.", "Don't add your own money to make it match."],
            ["රෑට ගෙදර යවන සල්ලිවලට [[locker.tile.home]] බොත්තම ආයෙත් ඔබන්න එපා. දෙපාරක් අඩු වෙනවා.", "Don't press the [[locker.tile.home]] button again for tonight's money. It is taken off twice."],
          ],
        },
        { kind: "quiz", ask: ["රු. 300ක් අඩුයි. මොකද කරන්නේ?", "The cash is Rs. 300 short. What do you do?"], right: ["ඇත්ත හේතුව ලියනවා", "Write the true reason"], wrong: ["මගේ සල්ලි 300ක් දානවා", "Add 300 of my own"], why: ["අයිතිකාරයාට ගණනයි හේතුවයි දෙකම පේනවා.", "The owner sees both the count and the reason."] },
      ],
    },
    {
      id: "late",
      icon: "clock",
      title: ["රෑ වෙලා සල්ලි ආවොත්", "If a customer pays late"],
      pose: "stop",
      say: ["දවස වැහුවට පස්සේ සල්ලි ආවද? හෙට දාන්න පුළුවන්. හැබැයි පිළිවෙළට කරන්න.", "Did money come after you closed the day? You can enter it tomorrow. Just do it in this order."],
      blocks: [
        {
          kind: "help",
          items: [
            { ask: ["1. අද රෑ", "1. Tonight"], answer: ["ඒ සල්ලි ලොකරයට දාන්න එපා. කස්ටමර්ගේ නමයි බිල් අංකයයි ලියලා වෙනම තියන්න.", "Don't put it in the locker. Keep it apart with the customer's name and bill number."] },
            { ask: ["2. හෙට උදේ", "2. Tomorrow morning"], answer: ["මුලින්ම [[locker.openDay]] ගණන කරන්න.", "Do the [[locker.openDay]] count first."] },
            { ask: ["3. ඊට පස්සේ", "3. After that"], answer: ["ගෙවීම බිලට දාන්න. දවස අද කියලම තියන්න.", "Enter the payment on the bill. Leave the date as today."] },
            { ask: ["4. අන්තිමට", "4. Last"], answer: ["දැන් සල්ලි ලොකරයට දාන්න.", "Now put the money in the locker."] },
          ],
        },
        { kind: "quiz", ask: ["ඊයේ රෑ ආපු සල්ලි බිලට දාද්දී දවස මොකක්ද?", "You enter last night's money on the bill. Which date?"], right: ["අද", "Today"], wrong: ["ඊයේ", "Yesterday"], why: ["ඊයේ දැම්මොත් අද ලොකරයේ ගාණට ඒක එකතු වෙන්නේ නෑ.", "With yesterday's date, today's locker total leaves it out."] },
      ],
    },
  ],
};
