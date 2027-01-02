import type { Guide } from "../types";

export const customersGuide: Guide = {
  id: "customers",
  icon: "who",
  tab: "nav.customers",
  group: "people",
  can: "customer:view",
  screens: [{ path: "/customers" }],
  title: ["කස්ටමර්ලාගේ විස්තර", "Your customers' details"],
  say: ["හරි දුරකථන අංකයක් රු. ලක්ෂයක් බේරගන්න පුළුවන්!", "The right phone number can save you a hundred thousand rupees!"],
  story: {
    title: ["ඇයි මේක ඕන? වැරදි අංකයේ කතාව", "Why do we need this? The story of the wrong number"],
    frames: [
      { mood: "start", art: [{ face: ["රුවන්", "Ruwan"] }, { machine: "Generator" }], text: ["රුවන් ජෙනරේටර් එකක් ගත්තා. දුරකථන අංකයේ එක ඉලක්කමක් වැරදිලා ලියවුණා.", "Ruwan took a generator. One number of the phone was typed wrong."] },
      { mood: "think", art: [{ icon: "clock" }, { icon: "phone" }], text: ["සතියක් පරක්කුයි. කැෂියර් කෝල් කළා. ගත්තේ වෙන කෙනෙක්!", "It was a week late. The cashier rang. A stranger answered!"] },
      { mood: "bad", art: [{ machine: "Generator", count: 0 }, { icon: "broke" }], text: ["ලිපිනයත් හිස්. රුවන්ව හොයාගන්න විදිහක් නෑ. ජෙනරේටර් එක නැති වුණා.", "The address was empty too. There was no way to find Ruwan. The generator was lost."] },
      { mood: "good", art: [{ icon: "phone" }, { icon: "ok" }], text: ["එදාම කෝල් එකක් දීලා බැලුවා නම්? වැරැද්ද තත්පර 10න් හදනවා!", "And with one test call that day? You fix the mistake in 10 seconds!"] },
    ],
  },
  stations: [
    { icon: "find", colour: "#B45309", lesson: "find", title: ["කෙනා හොයන්න", "Find the person"], text: ["නම හරි අංකය හරි", "By name or number"] },
    { icon: "phone", colour: "#7C3AED", lesson: "fix", title: ["විස්තර හදන්න", "Fix the details"], text: ["දුරකථනය, ලිපිනය", "Phone and address"], can: "customer:edit" },
    { icon: "wallet", colour: "#BE185D", lesson: "owes", title: ["දෙන්න තියෙන ගාන", "What they owe"], text: ["බිල් ඔක්කොම එකට", "All the bills together"], feature: "invoices.settle" },
    { icon: "broke", colour: "#047857", lesson: "stop", title: ["දෙන්න එපා", "Do not give"], text: ["කරදර කරන අයට", "For troublemakers"], can: "customer:edit" },
  ],
  lessons: [
    {
      id: "find",
      icon: "find",
      title: ["කෙනා හොයමු", "Find the person"],
      pose: "point",
      say: ["නම මතක නැද්ද? දුරකථන අංකයෙන් හරි හැඳුනුම්පතෙන් හරි හොයන්න.", "Forgot the name? Search by the phone or the ID number."],
      blocks: [
        {
          kind: "picture",
          shot: "cu-list",
          steps: [
            { mark: 1, text: ["නම, දුරකථන අංකය, හැඳුනුම්පත් අංකය. ඕනම එකක් ගහන්න.", "Type the name, the phone number or the ID number. Any one of them."] },
            { mark: 2, text: ["දුරකථන අංකය මෙතන. කොළ පාට ලකුණ ඔබුවම WhatsApp එක ඇරෙනවා.", "The phone number is here. Press the green sign to open WhatsApp."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["එකම නම තියෙන අය දෙන්නෙක් ඉන්න පුළුවන්. හැඳුනුම්පත් අංකයත් බලන්න.", "Two people can have the same name. Check the ID number too."] },
      ],
    },
    {
      id: "fix",
      icon: "phone",
      can: "customer:edit",
      title: ["විස්තර හදමු", "Fix the details"],
      pose: "point",
      say: ["අංකය මාරු කළාද? ගෙදර මාරු කළාද? දැනගත්ත ගමන් හදන්න.", "New phone? New house? Fix it as soon as you hear."],
      blocks: [
        {
          kind: "picture",
          shot: "cu-row",
          steps: [
            { mark: 1, text: ["එයාගේ පේළියේ දකුණු කෙළවරේ මේ පෑන ඔබන්න. පේන්නේ නැත්නම් ලැයිස්තුව පැත්තට අදින්න.", "At the right end of their row, press this pen. Can't see it? Slide the list sideways."] },
          ],
        },
        {
          kind: "picture",
          shot: "cu-edit",
          steps: [
            { mark: 1, text: ["දුරකථන අංකය හදන්න. එවෙලේම කෝල් එකක් දීලා බලන්න.", "Fix the phone number. Ring it right then to check."] },
            { mark: 2, text: ["ලිපිනය හදන්න.", "Fix the address."] },
            { mark: 3, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["හැඳුනුම්පතේ ෆොටෝ නැද්ද? මේ කොටුවේම උඩින් ඉස්සරහයි පිටිපස්සයි ෆොටෝ ගන්න.", "No ID photo yet? Take the front and back at the top of this same window."], feature: "customers.id_photos" },
        { kind: "quiz", ask: ["අලුත් දුරකථන අංකයක් ගැහුවා. ඊළඟට?", "You typed a new phone number. What next?"], right: ["එවෙලේම කෝල් කරලා බලනවා", "Ring it right then"], wrong: ["පස්සේ බලනවා", "Check it later"], why: ["එයා ඉස්සරහ ඉන්නකොට හදන එක ලේසියි.", "It is easy to fix while they stand in front of you."] },
      ],
    },
    {
      id: "owes",
      icon: "wallet",
      feature: "invoices.settle",
      title: ["කීයක් දෙන්න තියෙනවද?", "How much do they owe?"],
      pose: "happy",
      say: ["එක බොත්තමයි. එයාගේ බිල් ඔක්කොම එක පාර පේනවා.", "One button. All their bills show at once."],
      blocks: [
        {
          kind: "picture",
          shot: "cu-row",
          steps: [
            { mark: 2, text: ["අත් දෙක තියෙන කොළ බොත්තම ඔබන්න. දෙන්න තියෙන ඔක්කොම පේනවා. සල්ලි ගන්නත් පුළුවන්.", "Press the green button with the hands. You see all they owe, and you can take the money too."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["සල්ලි ගන්න හැටි ඉගෙන ගන්න උඩ [[invoices.newBill.bills]] පාඩම් වල [[invoices.newBill.settle]] බලන්න.", "To learn how to take the money, see [[invoices.newBill.settle]] next to the [[invoices.newBill.bills]] lessons."] },
      ],
    },
    {
      id: "stop",
      icon: "broke",
      can: "customer:edit",
      title: ["මෙයාට දෙන්න එපා", "Do not give to them"],
      pose: "stop",
      say: ["මැෂින් කඩපු, සල්ලි නොදුන්න කෙනෙක්ද? ලකුණු කරලා තියන්න. හැමෝම දැනගන්නවා.", "Someone who breaks machines or never pays? Mark them. Then everyone knows."],
      blocks: [
        {
          kind: "picture",
          shot: "cu-stop",
          steps: [
            { mark: 1, text: ["එයාගේ විස්තර ඇරලා [[customerForm.more]] ඔබන්න.", "Open their details and press [[customerForm.more]]."] },
            { mark: 2, text: ["[[customerForm.blocked]] දාන්න.", "Switch on [[customerForm.blocked]]."] },
            { mark: 3, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["මේක අයිතිකාරයාගෙන් අහලා විතරක් කරන්න. එයා හරි ගැස්සුවම ඒක ආයෙත් අයින් කරන්න පුළුවන්.", "Do this only after asking the owner. You can switch it off again when things are put right."] },
        { kind: "quiz", ask: ["ලකුණු කරපු කෙනෙක් අලුත් බිලකට ආවොත්?", "What happens when a marked person comes for a new bill?"], right: ["“දෙන්න එපා” කියලා පේනවා", "It says “Do not give”"], wrong: ["එයාව හොයාගන්න බෑ", "They can't be found"], why: ["පරණ බිල් ඔක්කොම එහෙමම තියෙනවා. අලුත් එකක් දෙන්න කලින් කියනවා.", "All the old bills stay. It warns you before a new one."] },
      ],
    },
  ],
};
