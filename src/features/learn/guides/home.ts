import type { Guide } from "../types";

export const homeGuide: Guide = {
  id: "home",
  icon: "home",
  tab: "nav.dashboard",
  group: "money",
  screens: [{ path: "/dashboard" }],
  title: ["මුල් පිටුව කියවමු", "Read the first page"],
  say: ["කඩේ කොහොමද කියලා එක බැල්මකින් දැනගන්න.", "See how the shop is doing in one look."],
  story: {
    title: ["ඇයි මේක ඕන? දවස් තුනේ කතාව", "Why do we need this? The story of three days"],
    frames: [
      { mood: "start", art: [{ icon: "crown" }, { icon: "phone" }], text: ["අයිතිකාරයා දවස් 3ක් ගමේ ගියා. හැම පැයකටම කැෂියර්ට කෝල් කළා: “කොහොමද?”", "The owner went home to the village for 3 days, and rang the cashier every hour: “How is it?”"] },
      { mood: "think", art: [{ icon: "who" }, { icon: "clock" }], text: ["කැෂියර් කෝල් එකේ. කස්ටමර්ලා පෝලිමේ. හරි ගාණ කියාගන්නත් බෑ.", "The cashier was on the phone, the customers were waiting, and the numbers were only guesses."] },
      { mood: "bad", art: [{ icon: "truck" }, { icon: "broke" }], text: ["පරක්කු මැෂින් 3ක් ගැන කවුරුත් කිව්වේ නෑ. එනකොට සතියක් පරක්කුයි.", "Nobody spoke of 3 late machines. By the time the owner was back, they were a week late."] },
      { mood: "good", art: [{ icon: "home" }, { icon: "ok" }], text: ["මුල් පිටුව බැලුවා නම්? ෆෝන් එකෙන්ම තත්පර 10න් ඔක්කොම පේනවා!", "And with the first page? It is all there in 10 seconds, even on a phone!"] },
    ],
  },
  stations: [
    { icon: "cash", colour: "#B45309", lesson: "money", title: ["සල්ලි කොටු", "The money boxes"], text: ["ආවා, ඉතිරි, ණය", "In, left, owed"] },
    { icon: "what", colour: "#7C3AED", lesson: "work", title: ["මැෂින් වැඩද?", "Are they working?"], text: ["නිදන ඒවාට සල්ලි නෑ", "Sleeping ones earn nothing"], feature: "dashboard.utilization_sparkline" },
    { icon: "more", colour: "#BE185D", lesson: "pick", title: ["ඔයාට ඕන ඒවා", "What you want"], text: ["කොටු තෝරන්න", "Choose the boxes"] },
  ],
  lessons: [
    {
      id: "money",
      icon: "cash",
      title: ["සල්ලි කොටු කියවමු", "Read the money boxes"],
      pose: "point",
      say: ["එක එක කොටුවෙන් එක ප්‍රශ්නයකට උත්තරේ.", "Each box answers one question."],
      blocks: [
        {
          kind: "picture",
          shot: "ho-top",
          steps: [
            { mark: 1, text: ["[[dashboard.simple.moneyIn]]: මේ මාසේ කීයක් ආවද?", "[[dashboard.simple.moneyIn]]: how much came in this month?"] },
            { mark: 2, text: ["[[dashboard.simple.left]]: වියදම් අඩු කළාම කීයක් ඉතුරුද?", "[[dashboard.simple.left]]: how much is left after the costs?"] },
            { mark: 3, text: ["[[dashboard.simple.theyOwe]]: කස්ටමර්ලා තව කීයක් දෙන්න ඕනද?", "[[dashboard.simple.theyOwe]]: how much do customers still have to pay?"] },
            { mark: 4, text: ["[[dashboard.simple.billsOpen]]: තාම ඉවර නැති බිල් කීයද?", "[[dashboard.simple.billsOpen]]: how many bills are not finished?"] },
          ],
        },
        { kind: "tip", tone: "good", text: ["කොටුවේ උඩ කෙළවරේ ඊතල දෙක ඔබුවම ඒක ලොකුවට පේනවා.", "Press the two arrows in the corner of a box to see it big."] },
        { kind: "tip", tone: "good", text: ["උඩින් [[dashboard.simple.thisMonth]], දින 7, දින 30 කියලා දවස් මාරු කරන්න පුළුවන්.", "At the top you can change the days: [[dashboard.simple.thisMonth]], 7 days or 30 days."] },
        { kind: "tip", tone: "stop", text: ["මේ කොටු ඔක්කොම ඔයාට නොපෙනෙන්න පුළුවන්. කඩේ පැකේජ් එකයි ඔයාගේ භූමිකාවයි අනුව වෙනස් වෙනවා.", "You may not see all of these boxes. It depends on the shop's plan and your role."] },
      ],
    },
    {
      id: "work",
      icon: "what",
      feature: "dashboard.utilization_sparkline",
      title: ["මැෂින් වැඩද, නින්දෙද?", "Working or sleeping?"],
      pose: "think",
      say: ["රාක්කේ තියෙන මැෂින් එකකින් සල්ලි එන්නේ නෑ.", "A machine on the shelf earns no money."],
      blocks: [
        {
          kind: "picture",
          shot: "ho-work",
          steps: [
            { text: ["මැෂින් 10න් 3ක් පාට නම්, 10න් 3ක් කුලියට ගිහින්. යට තියෙන්නේ දවසින් දවස.", "If 3 of the 10 pictures are coloured, 3 of every 10 machines are out. Below it shows each day."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["හැමදාම අඩු නම්? ඒ මැෂින් ගැන කස්ටමර්ලාට කියන්න. නැත්නම් අලුත් ඒවා ගන්න කලින් හිතන්න.", "Always low? Tell customers about those machines. And think twice before you buy more."] },
      ],
    },
    {
      id: "pick",
      icon: "more",
      title: ["ඔයාට ඕන කොටු තෝරමු", "Choose your own boxes"],
      pose: "happy",
      say: ["ඕන නැති ඒවා අයින් කරලා, ඕන ඒවා විතරක් තියාගන්න.", "Take away what you don't need and keep what you do."],
      blocks: [
        {
          kind: "picture",
          shot: "ho-pick",
          steps: [
            { mark: 1, text: ["උඩ [[dashboard.customize]] ඔබන්න. මෙතනින් කොටුවක් දාන්න හරි අයින් කරන්න හරි පුළුවන්.", "Press [[dashboard.customize]] at the top. Switch each box on or off here."] },
            { mark: 2, text: ["[[dashboard.doneEditing]] ඔබන්න.", "Press [[dashboard.doneEditing]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["බය වෙන්න එපා. මේකෙන් වෙනස් වෙන්නේ ඔයාගේ පිටුව විතරයි. බිල් මොකුත් වෙනස් වෙන්නේ නෑ.", "Don't worry. Only your own page changes. No bill changes."] },
      ],
    },
  ],
};
