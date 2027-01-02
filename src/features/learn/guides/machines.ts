import type { Guide } from "../types";

export const machinesGuide: Guide = {
  id: "machines",
  icon: "what",
  tab: "nav.allEquipment",
  group: "machines",
  can: "equipment:view",
  screens: [{ path: "/equipment" }],
  title: ["මැෂින් ලැයිස්තුව", "Your list of machines"],
  say: ["ලැයිස්තුව හරි නම් හැම බිලක්ම හරි!", "When this list is right, every bill is right!"],
  story: {
    title: ["ඇයි මේක ඕන? පරණ ගාණේ කතාව", "Why do we need this? The story of the old price"],
    frames: [
      { mood: "start", art: [{ machine: "Concrete Mixer" }, { money: 3000 }], text: ["මික්සර් එකේ කුලිය 3,000 ඉඳන් 3,500 කළා. අයිතිකාරයා කටින් විතරක් කිව්වා.", "The mixer's rent went from 3,000 to 3,500. The owner only said it aloud."] },
      { mood: "think", art: [{ icon: "list" }, { money: 3000 }], text: ["ලැයිස්තුවේ හැදුවේ නෑ. හැම බිලකටම පරණ ගාණම වැටුණා.", "Nobody changed it in the list. Every bill still used the old price."] },
      { mood: "bad", art: [{ icon: "broke" }, { money: 10000 }], text: ["බිල් 20යි. එකකට 500ක් අඩුයි. රු. 10,000ක් පාඩුයි!", "That was 20 bills, each Rs. 500 too low. Rs. 10,000 was lost!"] },
      { mood: "good", art: [{ icon: "what" }, { icon: "ok" }], text: ["ලැයිස්තුවේ එක පාරක් හැදුවා නම්? එදා ඉඳන් හැම බිලකටම හරි ගාණ!", "And if it was changed once in the list? Every bill from that day has the right price!"] },
    ],
  },
  stations: [
    { icon: "find", colour: "#B45309", lesson: "find", title: ["මැෂින් එක හොයන්න", "Find the machine"], text: ["කඩේද, පිට ද?", "Here, or out?"] },
    { icon: "cash", colour: "#7C3AED", lesson: "fix", title: ["ගාණ හදන්න", "Fix the price"], text: ["කුලියයි ගණනයි", "Rent and how many"], can: "equipment:edit" },
    { icon: "bin", colour: "#BE185D", lesson: "gone", title: ["විකුණුවද?", "Sold it?"], text: ["ලැයිස්තුවෙන් අයින් කරන්න", "Take it off the list"], can: "equipment:edit" },
  ],
  lessons: [
    {
      id: "find",
      icon: "find",
      title: ["මැෂින් එක කොහෙද?", "Where is the machine?"],
      pose: "point",
      say: ["කඩේ තියෙනවද, කස්ටමර් ළඟද, හදනවද? තත්පරෙන් බලන්න.", "In the shop, with a customer, or being fixed? See it in a second."],
      blocks: [
        {
          kind: "picture",
          shot: "ma-list",
          steps: [
            { mark: 1, text: ["නම හරි මැෂින් එකේ ලියලා තියෙන අංකය හරි ගහන්න.", "Type the name, or the number written on the machine."] },
            { mark: 2, text: ["[[equipment.inStock]] ඔබුවම කඩේ තියෙන ඒවා විතරයි. [[equipment.rented]] ඔබුවම පිට තියෙන ඒවා විතරයි.", "Press [[equipment.inStock]] to see only what is here. Press [[equipment.rented]] to see only what is out."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["මාසෙකට සැරයක් මේ ලැයිස්තුවයි කඩේ තියෙන මැෂිනුයි ගලපලා බලන්න.", "Once a month, compare this list with the machines in the shop."] },
      ],
    },
    {
      id: "fix",
      icon: "cash",
      can: "equipment:edit",
      title: ["ගාණයි ගණනයි හදමු", "Fix the price or how many"],
      pose: "happy",
      say: ["ගාණ මාරු කළ දවසේම මෙතන හදන්න.", "Change it here on the same day the price changes."],
      blocks: [
        {
          kind: "picture",
          shot: "ma-row",
          steps: [
            { mark: 1, text: ["මැෂින් එකේ පේළියේ දකුණු කෙළවරේ පෑන ඔබන්න. පේන්නේ නැත්නම් ලැයිස්තුව පැත්තට අදින්න.", "At the right end of the machine's row, press the pen. Can't see it? Slide the list sideways."] },
          ],
        },
        {
          kind: "picture",
          shot: "ma-edit",
          steps: [
            { mark: 1, text: ["කීයක් කස්ටමර්ලා ළඟද, කීයක් මෙතනද කියලා පේනවා.", "You see how many are with customers and how many are here."] },
            { mark: 2, text: ["එකක කුලියයි, ඒ ගාණ දවස් කීයකටද කියලයි හදන්න.", "Fix the rent for one, and how many days it covers."] },
            { mark: 3, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["පරණ බිල්වල පරණ ගාණ එහෙමම තියෙනවා. මාරු වෙන්නේ අලුත් බිල් විතරයි.", "Old bills keep the old price. Only new bills change."] },
        { kind: "quiz", ask: ["කුලිය වැඩි කළා. පිට තියෙන මැෂින්වල බිල් වෙනස් වෙනවද?", "You raised the rent. Do the bills of machines already out change?"], right: ["නෑ, අලුත් බිල් විතරයි", "No, only new bills"], wrong: ["ඔව්, ඔක්කොම", "Yes, all of them"], why: ["කස්ටමර්ට කිව්ව ගාණම බිලේ තියෙනවා. ඒක තමයි සාධාරණ.", "The bill keeps the price you told the customer. That is fair."] },
      ],
    },
    {
      id: "gone",
      icon: "bin",
      can: "equipment:edit",
      title: ["විකුණපු, නැති වුණ මැෂින්", "Sold or lost machines"],
      pose: "stop",
      say: ["නැති මැෂින් එකක් ලැයිස්තුවේ තිබ්බොත් කැෂියර් ඒක දෙන්න හදනවා!", "If a missing machine stays in the list, the cashier will try to rent it out!"],
      blocks: [
        {
          kind: "picture",
          shot: "ma-row",
          steps: [
            { mark: 2, text: ["මැෂින් එකේ පේළියේ මේක ඔබලා [[common.delete]] කරන්න.", "In its row, press this to [[common.delete]] it."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["කැඩුණු මැෂින් මකන්න එපා. හදලා ආයෙත් දෙන්න පුළුවන්. විකුණපු හරි නැති වුණ හරි ඒවා විතරක් මකන්න.", "Don't delete a broken machine. It can be fixed and rented again. Delete only what was sold or lost."] },
        { kind: "tip", tone: "good", text: ["පිට තියෙන එකක් මකන්න බෑ. මුලින් ඒ බිලේ ආපසු ගන්න. පරණ බිල්වල නම එහෙමම තියෙනවා.", "You can't delete one that is out. Take it back on its bill first. Old bills still show its name."] },
      ],
    },
  ],
};
