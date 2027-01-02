import type { Guide } from "../types";

export const startGuide: Guide = {
  id: "start",
  tab: ["පටන් ගමු", "Start"],
  group: "setup",
  screens: [{ path: "/admin/users", stop: "staff" }, { path: "/settings/bill", stop: "bill" }],
  icon: "home",
  can: "config:manage",
  title: ["කඩේ පටන් ගමු", "Start your shop"],
  say: ["පළමු බිලට කලින් මේ පාරේ යමු. එක පාරක් කළාම ඇති.", "Take this road before your first bill. You only do it once."],
  story: {
    title: ["ඇයි මේක ඕන? ඩ්‍රිල් දෙකේ කතාව", "Why do we need this? The story of two drills"],
    frames: [
      { mood: "start", art: [{ machine: "Drill", count: 2 }], text: ["අලුත් කඩේක එකම පාට ඩ්‍රිල් දෙකක් තිබුණා. එකක් අලුත්, එකක් පරණයි.", "A new shop had two drills that looked the same. One was new and one was old."] },
      { mood: "think", art: [{ face: ["රුවන්", "Ruwan"] }, { machine: "Drill", count: 1 }], text: ["රුවන් අලුත් එක අරන් ගියා. අංකයක් ලියලා තිබුණේ නෑ.", "Ruwan took the new one. No number was written on it."] },
      { mood: "bad", art: [{ icon: "broke" }, { money: 15000 }], text: ["ආපහු ආවේ වෙන පරණ ඩ්‍රිල් එකක්! ඔප්පු කරන්න විදිහක් නෑ. රු. 15,000ක් පාඩුයි.", "A different old drill came back! There was no way to prove it. Rs. 15,000 was lost."] },
      { mood: "good", art: [{ icon: "barcode" }, { icon: "ok" }], text: ["පටන් ගන්නකොටම අංක දැම්මා නම්? බිලේ අංකයයි මැෂින් එකේ අංකයයි බැලුවම ඉවරයි!", "And with numbers from the start? Just compare the number on the bill and on the machine!"] },
    ],
  },
  stations: [
    { icon: "barcode", colour: "#B45309", lesson: "machine", title: ["මැෂින් දාන්න", "Add machines"], text: ["නම, ගාණ, කුලිය", "Name, how many, rent"] },
    { icon: "who", colour: "#7C3AED", lesson: "customer", title: ["කස්ටමර් දාන්න", "Add a customer"], text: ["හැඳුනුම්පත, නම, දුරකථනය", "ID card, name, phone"] },
    { icon: "pass", colour: "#047857", lesson: "staff", title: ["වැඩ කරන අය", "Add your staff"], text: ["වෙනම login එකක්", "A login for each"] },
    { icon: "print", colour: "#BE185D", lesson: "bill", title: ["බිල හදන්න", "Set up the bill"], text: ["පෙනුම, විස්තර, ප්‍රින්ටරය", "Look, details, printer"] },
    { icon: "ok", colour: "#334155", lesson: "ready", title: ["ලෑස්තිද?", "Ready?"], text: ["අන්තිමට බලන්න ඕන දේවල්", "The last things to check"] },
  ],
  lessons: [
    {
      id: "machine",
      icon: "barcode",
      title: ["මැෂින් එකක් දාමු", "Add a machine"],
      pose: "point",
      say: ["මුලින් මැෂින් ඔක්කොම කොළයක ලියාගන්න. එතකොට එකක්වත් මඟ ඇරෙන්නේ නෑ.", "First write all your machines on paper. Then you won't miss one."],
      blocks: [
        {
          kind: "picture",
          shot: "ss-machines",
          steps: [
            { mark: 1, text: ["වමේ [[nav.inventory]] ඔබලා [[nav.allEquipment]] ඔබන්න.", "On the left, press [[nav.inventory]], then [[nav.allEquipment]]."] },
            { mark: 2, text: ["[[equipment.addEquipment]] ඔබන්න.", "Press [[equipment.addEquipment]]."] },
          ],
        },
        {
          kind: "picture",
          shot: "ss-machine1",
          steps: [
            { mark: 1, text: ["මැෂින් එකේ නම ගහන්න. [[machineForm.photo]] ඔබලා ෆොටෝ එකකුත් දාන්න.", "Type the name. Press [[machineForm.photo]] to add a photo too."] },
            { mark: 2, text: ["කීයක් තියෙනවද? ඩ්‍රිල් වගේ මැෂින් නම් [[machineForm.own]] ඔබන්න.", "How many? For machines like drills, press [[machineForm.own]]."] },
            { mark: 3, text: ["වර්ගය ගහන්න. උදා: ඩ්‍රිල්.", "Type the group, such as Drills."] },
          ],
        },
        {
          kind: "picture",
          shot: "ss-machine2",
          steps: [
            { mark: 1, text: ["එකක කුලිය ගහන්න. කොළ පාට කොටුවෙන් කස්ටමර් ගෙවන ගාණ හරිද බලන්න.", "Type the rent for one. The green box shows what the customer pays. Is it right?"] },
            { mark: 2, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["එකම ඩ්‍රිල් එක 5ක් තියෙනවද? ගාණට 5 ගහන්න. පහටම වෙන වෙනම අංක එනවා.", "Have 5 of the same drill? Type 5. Each one gets its own number."] },
      ],
    },
    {
      id: "many",
      icon: "basket",
      title: ["පලංචි, ලෑලි වගේ දේවල්", "Scaffolds, planks and props"],
      pose: "think",
      say: ["ගොඩක් තියෙන දේවල් එකට ගණන් කරන්න පුළුවන්.", "Things you have many of can be counted together."],
      blocks: [
        {
          kind: "picture",
          shot: "ss-many",
          steps: [
            { mark: 1, text: ["[[machineForm.together]] ඔබන්න.", "Press [[machineForm.together]]."] },
            { mark: 2, text: ["කීයක් තියෙනවද ගහන්න.", "Type how many you have."] },
            { mark: 3, text: ["එකක කුලිය ගහන්න. ඔක්කොම එකතු කරපු ගාණ නෙවෙයි!", "Type the rent for one, not for all of them!"] },
            { mark: 4, text: ["ඒ ගාණ දවස් කීයකටද? මෙතන: දවස් 5කට රු. 250යි. ඊට පස්සේ දවසකට රු. 50යි.", "How many days is that price for? Here: Rs. 250 for 5 days, then Rs. 50 a day."] },
          ],
        },
        { kind: "quiz", ask: ["පලංචි 50ක් තියෙනවා. එකක් රු. 250යි. කුලියට ගහන්නේ?", "You have 50 scaffolds. One is Rs. 250. What do you type as the rent?"], right: ["250", "250"], wrong: ["12,500", "12,500"], why: ["එකක ගාණ විතරක් ගහන්න. බිලේදී ඉතුරු ටික තනියම ගණන් වෙනවා.", "Type the price of one. The bill works out the rest."] },
      ],
    },
    {
      id: "number",
      icon: "letters",
      title: ["අංකය මැෂින් එකේ ලියන්න", "Write the number on it"],
      pose: "happy",
      say: ["එකම පාට ඩ්‍රිල් දෙකක්! කස්ටමර් ගෙනාවේ කෝකද? අංකයෙන් දැනගන්න පුළුවන්.", "Two drills that look the same! Which one came back? The number tells you."],
      blocks: [
        { kind: "picture", shot: "ss-saved", steps: [{ text: ["සේව් වුණාම අංකයක් එනවා. මැකෙන්නේ නැති පෑනකින් ඒක මැෂින් එකේම ලියන්න.", "After you save, a number appears. Write it on the machine with a pen that doesn't wash off."] }] },
        { kind: "tip", tone: "good", text: ["ගාණ හරි කුලිය හරි වැරදුණාද? ලිස්ට් එකෙන් මැෂින් එක ඇරලා හදන්න. පරණ බිල්වල පරණ ගාණ එහෙමම තියෙනවා.", "Made a mistake? Open the machine from the list and fix it. Old bills keep the old price."] },
        { kind: "tip", tone: "stop", text: ["දැනට කස්ටමර්ලා ළඟ තියෙන ඒවත් ගණන් කරන්න. කඩේ තියෙන ඒවා විතරක් නෙවෙයි.", "Count the ones that are with customers now too, not only the ones in the shop."] },
      ],
    },
    {
      id: "customer",
      icon: "who",
      title: ["කස්ටමර් කෙනෙක් දාමු", "Add a customer"],
      pose: "point",
      say: ["ඔක්කොම අය එකපාර දාන්න ඕන නෑ. බඩු ගන්න එනකොට එක එක්කෙනා දාන්න.", "You don't need to add everyone at once. Add each person when they come to rent."],
      blocks: [
        {
          kind: "picture",
          shot: "ss-customers",
          steps: [
            { mark: 1, text: ["වමේ [[nav.customers]] ඔබන්න.", "On the left, press [[nav.customers]]."] },
            { mark: 2, text: ["[[customers.addCustomer]] ඔබන්න.", "Press [[customers.addCustomer]]."] },
          ],
        },
        {
          kind: "picture",
          shot: "ss-person",
          steps: [
            { mark: 1, text: ["හැඳුනුම්පතේ ඉස්සරහයි පිටිපස්සයි ෆොටෝ ගන්න.", "Take photos of the front and back of the ID card."] },
            { mark: 2, text: ["[[customerForm.person]] ද [[customerForm.company]] ද?", "Is it a [[customerForm.person]] or a [[customerForm.company]]?"] },
            { mark: 3, text: ["හැඳුනුම්පත් අංකය කාඩ් එකේ තියෙන විදිහටම ගහන්න.", "Type the ID number just as it is on the card."] },
            { mark: 4, text: ["මුල් නමයි වාසගමයි ගහන්න.", "Type the first and last name."] },
            { mark: 5, text: ["දුරකථන අංකය ගහන්න. එවෙලේම කෝල් එකක් දීලා බලන්න.", "Type the phone number. Ring it right then to check."] },
            { mark: 6, text: ["ලිපිනය ගහන්න. බඩු ආවේ නැත්නම් මේක ඕන වෙනවා.", "Type the address. You need it if the machine doesn't come back."] },
            { mark: 7, text: ["[[common.save]] ඔබන්න.", "Press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["[[customerForm.alreadyHere]] කියලා ආවොත් ආයෙත් දාන්න එපා. [[customerForm.useThis]] ඔබන්න. නැත්නම් පරණ ණය පේන්නේ නෑ.", "If it says [[customerForm.alreadyHere]], don't add them again. Press [[customerForm.useThis]]. If not, you can miss their old debts."] },
      ],
    },
    {
      id: "staff",
      icon: "pass",
      title: ["වැඩ කරන කෙනෙක් දාමු", "Add a staff member"],
      pose: "point",
      say: ["එක් එක් කෙනාට වෙනම login එකක් දෙන්න. එතකොට බිල දැම්මේ කවුද කියලා පේනවා.", "Give each person their own login. Then you can see who made each bill."],
      blocks: [
        {
          kind: "picture",
          shot: "ss-menu",
          steps: [
            { mark: 1, text: ["වමේ [[nav.userConfig]] ඔබන්න.", "On the left, press [[nav.userConfig]]."] },
            { mark: 2, text: ["[[nav.users]] ඔබන්න. ඊට පස්සේ පිටුවේ උඩ [[admin.users.createUser]] ඔබන්න.", "Press [[nav.users]]. Then press [[admin.users.createUser]] at the top of the page."] },
          ],
        },
        {
          kind: "picture",
          shot: "ss-staff",
          steps: [
            { mark: 1, text: ["මුල් නමයි වාසගමයි ගහන්න.", "Type the first and last name."] },
            { mark: 2, text: ["හැඳුනුම්පත් අංකය ගහන්න. ළඟ නැත්නම් හිස්ව තියන්න.", "Type the ID number. If you don't have it, leave it empty."] },
            { mark: 3, text: ["ඇතුල් වෙන නම: ඉංග්‍රීසියෙන්, පොඩි අකුරෙන්, හිස් තැන් නැතුව.", "The username: English, small letters, no spaces."] },
            { mark: 4, text: ["එයාගේ ඇත්ත ඊමේල් එක ගහන්න. මුරපදය අමතක වුණොත් කේතය එන්නේ එතනට.", "Type their real email. If they forget the password, the code goes there."] },
            { mark: 5, text: ["පළමු මුරපදය ගහන්න. අකුරු 8ක් හරි වැඩියෙන් ඕන.", "Type a first password with 8 letters or more."] },
            { mark: 6, text: ["[[admin.users.createUser]] ඔබන්න.", "Press [[admin.users.createUser]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["නම ගහන්න කලින් උඩ **EN** බොත්තම නවත්තලද බලන්න. නැත්නම් ඇතුල් වෙන නම සිංහලෙන් වැටෙනවා.", "Before you type the username, check that **EN** Sinhala typing at the top is off. If not, the username turns into Sinhala."] },
      ],
    },
    {
      id: "role",
      icon: "shield",
      title: ["එයාට කරන්න පුළුවන් දේ", "Say what they can do"],
      pose: "stop",
      say: ["login එක හැදුවට මදි. භූමිකාවක් දෙනකල් එයාට වැඩ කරන්න බෑ.", "Making the login is not enough. Until you give a role, they can't work."],
      blocks: [
        {
          kind: "picture",
          shot: "te-give",
          steps: [
            { mark: 1, text: ["ලිස්ට් එකේ එයාගේ පේළියේ [[admin.users.manageRoles]] ඔබන්න. ඊට පස්සේ භූමිකාව ඉස්සරහ කොටුව ඔබන්න.", "In the list, press [[admin.users.manageRoles]] in their row. Then tick the box in front of the role."] },
            { mark: 2, text: ["[[admin.AssignRolesModal.saveRoles]] ඔබන්න.", "Press [[admin.AssignRolesModal.saveRoles]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["Admin කෙනෙකුට ඔක්කොම පුළුවන්: සල්ලි, මිල ගණන්, අනිත් අයගේ login. ඔයා විශ්වාස කරන කෙනෙක්ට විතරක් දෙන්න.", "An Admin can do everything: money, prices and other people's logins. Give it only to someone you trust."] },
        { kind: "tip", tone: "good", feature: "admin.roles", text: ["බිල් විතරක් දාන කෙනෙක්ද? [[nav.permissions]] පිටුවේ [[permissionsPage.newRole.button]] ඔබලා, ලෑස්ති කරපු කැෂියර් එකෙන් පටන් ගන්න.", "Will they only make bills? On the [[nav.permissions]] page press [[permissionsPage.newRole.button]] and start from the ready one for a cashier."] },
        { kind: "tip", tone: "good", feature: "ask_geargrid", text: ["ගැළපෙන භූමිකාවක් නැත්නම් උඩ [[ask.title]] ඔබලා අපෙන් ඉල්ලන්න.", "If no role fits, press [[ask.title]] at the top and ask us for one."] },
        {
          kind: "picture",
          shot: "ss-first",
          steps: [
            { mark: 1, text: ["එයා පළමු පාරට ඇතුල් වෙනකොට මේක එනවා. ඔයා දුන්න මුරපදය ගහන්න.", "They see this at their first login. They type the password you gave."] },
            { mark: 2, text: ["එයාගේම අලුත් මුරපදයක් දෙපාරක් ගහන්න.", "They type their own new password twice."] },
            { mark: 3, text: ["මේ බොත්තම ඔබන්න. දැන් වැඩ පටන් ගන්න පුළුවන්.", "They press this button. Now they can start."] },
          ],
        },
      ],
    },
    {
      id: "bill",
      icon: "print",
      feature: "settings.bill",
      title: ["බිල හදාගමු", "Set up the bill"],
      pose: "happy",
      say: ["වෙනස් කරපු ගමන් සේව් වෙනවා. දකුණු පැත්තේ බිල පේන හැටිත් බලන්න.", "A tap is saved at once. Look at the example bill on the right of the screen too."],
      blocks: [
        {
          kind: "picture",
          shot: "ss-bill1",
          steps: [
            { mark: 1, text: ["වමේ [[nav.userConfig]] ඔබලා [[nav.billSettings]] ඔබන්න. බිල පේන හැටි තෝරන්න. ලේසියෙන්ම කියවන්න පුළුවන් එක [[invoices.billPrint.designClear]].", "On the left, press [[nav.userConfig]], then [[nav.billSettings]]. Choose the look. [[invoices.billPrint.designClear]] is the easiest to read."] },
            { mark: 2, text: ["බිලේ භාෂාව තෝරන්න.", "Choose the bill's language."] },
            { mark: 3, text: ["බිලේ තියෙන්න ඕන දේවල් දාන්න. [[invoices.billPrint.showRules]] නම් දාලම තියන්න.", "Choose what shows on the bill. Keep [[invoices.billPrint.showRules]] on."] },
          ],
        },
        {
          kind: "picture",
          shot: "ss-bill2",
          steps: [
            { mark: 1, text: ["කඩේ දුරකථන අංකයයි ලිපිනයයි ගහන්න. මේක බිලේ වැටෙනවා.", "Type the shop's phone number and address. They print on the bill."] },
            { mark: 2, text: ["කඩදාසිය තෝරන්න. රෝල් එකේ පළල මැනලා බලන්න.", "Choose the paper. Measure the roll to be sure."] },
            { mark: 3, text: ["[[invoices.billPrint.printerReady]] කියලා තියෙනවද බලන්න.", "Check that it says [[invoices.billPrint.printerReady]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["[[invoices.billPrint.printerNot]] කියලා තිබ්බත් මුද්‍රණය කරන්න පුළුවන්. හැම පාරම ප්‍රින්ට් කවුළුවක් එනවා විතරයි.", "If it says [[invoices.billPrint.printerNot]], you can still print. A print window just opens each time."] },
      ],
    },
    {
      id: "out",
      icon: "cal",
      title: ["දැනට පිට තියෙන බඩු", "Machines already out"],
      pose: "think",
      say: ["පරණ පොතේ ඉවර නැති බිලුත් දාන්න. නැත්නම් ඒ බඩු කඩේ තියෙනවා කියලා සිස්ටම් එක හිතනවා.", "Put in the unfinished bills from your old book too. If not, the system thinks those machines are in the shop."],
      blocks: [
        {
          kind: "picture",
          shot: "ss-day",
          steps: [
            { mark: 1, text: ["[[invoices.newBill.newBill]] එකේ කෙනයි මැෂින් එකයි තෝරලා, මේ කැලැන්ඩරය ඔබන්න.", "In [[invoices.newBill.newBill]], choose the person and the machine. Then press this calendar."] },
            { mark: 2, text: ["බඩු ඇත්තටම දුන්න දවස දාන්න. කුලිය ගණන් වෙන්නේ ඒ දවසේ ඉඳන්.", "Put the day you really gave it out. The rent is counted from that day."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["එදා ගත්ත සල්ලි [[invoices.newBill.paidNow]] එකේ ගහන්න. ඒක වැටෙන්නේ ඒ පරණ දවසට.", "Type the money you took that day under [[invoices.newBill.paidNow]]. It is saved on that old day."] },
      ],
    },
    {
      id: "ready",
      icon: "ok",
      title: ["පළමු දවසට ලෑස්තිද?", "Ready for day one?"],
      pose: "happy",
      say: ["මේ ටික බලන්න. ඔක්කොම හරි නම් පටන් ගමු!", "Check these. If all is well, let's open!"],
      blocks: [
        {
          kind: "pair",
          yes: [
            ["ඇත්ත මැෂින් ගණනයි ලිස්ට් එකයි ගැළපෙනවද බලන්න.", "Check that the list matches your real machines."],
            ["මැෂින් 5ක කුලිය ආයෙත් බලන්න.", "Check the rent on 5 machines again."],
            ["පිට තියෙන බඩු ඔක්කොටම බිල් දාන්න.", "Make a bill for everything that is out."],
            ["හැමෝම ඇතුල් වෙලා මුරපදය වෙනස් කරන්න.", "Have everyone log in and change their password."],
          ],
          no: [
            ["බොරු බිල් දාලා පුරුදු වෙන්න එපා. සල්ලි ගත්ත බිලක් මකන්න බෑ.", "Don't practise with pretend bills. Once money is taken, a bill can't be deleted."],
            ["දෙන්නෙක් එක login එකක් පාවිච්චි කරන්න එපා.", "Don't let two people share one login."],
          ],
        },
      ],
    },
  ],
};
