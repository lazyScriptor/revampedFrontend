// Running the shop: setting it up, counting the cash, and the owner's look at the day.
import type { Guide } from "./types";

export const startGuide: Guide = {
  id: "start",
  icon: "home",
  can: "config:manage",
  title: ["කඩේ පටන් ගමු", "Start your shop"],
  say: ["පළමු බිලට කලින් මේ පාරේ යමු. එක පාරක් කළාම ඇති.", "Take this road before your first bill. You only do it once."],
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
          shot: "ss-role",
          steps: [
            { mark: 1, text: ["ලිස්ට් එකේ එයාගේ පේළියේ [[admin.users.manageRoles]] ඔබන්න. ඊට පස්සේ භූමිකාව ඉස්සරහ කොටුව ඔබන්න.", "In the list, press [[admin.users.manageRoles]] in their row. Then tick the box in front of the role."] },
            { mark: 2, text: ["[[admin.AssignRolesModal.saveRoles]] ඔබන්න.", "Press [[admin.AssignRolesModal.saveRoles]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["Admin කෙනෙකුට ඔක්කොම පුළුවන්: සල්ලි, මිල ගණන්, අනිත් අයගේ login. ඔයා විශ්වාස කරන කෙනෙක්ට විතරක් දෙන්න.", "An Admin can do everything: money, prices and other people's logins. Give it only to someone you trust."] },
        { kind: "tip", tone: "good", text: ["බිල් විතරක් දාන කෙනෙක්ද? ඒකට භූමිකාවක් නැත්නම් උඩ [[ask.title]] ඔබලා අපෙන් ඉල්ලන්න.", "Will they only make bills? If there is no role for that, press [[ask.title]] at the top and ask us for one."] },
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

export const cashGuide: Guide = {
  id: "cash",
  icon: "drawerIn",
  feature: "cash_locker",
  can: "locker:count",
  title: ["ලොකරයේ සල්ලි ගණන් කරමු", "Count the locker cash"],
  say: ["උදේ ගණන් කරන්න, දවල් ලියන්න, රෑට ආයෙත් ගණන් කරන්න. එච්චරයි!", "Count in the morning, write it down in the day, count again at night. That's all!"],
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

export const dailyGuide: Guide = {
  id: "daily",
  icon: "crown",
  feature: "activity",
  can: "activity:check",
  title: ["අයිතිකාරයාගේ දවසේ චෙක් එක", "The owner's daily check"],
  say: ["හැමදාම රෑට, සල්ලි ගණන් කළාට පස්සේ මේ හතර බලන්න.", "Look at these four every night, after the cash is counted."],
  stations: [
    { icon: "cash", colour: "#B45309", lesson: "cash", feature: "cash_locker", can: "locker:manage", title: ["සල්ලි හරිද?", "Is the cash right?"], text: ["අඩු වැඩි, හේතුව", "Short, over, and why"] },
    { icon: "cut", colour: "#7C3AED", lesson: "discounts", title: ["වට්ටම් හරිද?", "Are discounts right?"], text: ["කවුද දුන්නේ, ඇයි", "Who gave them, and why"] },
    { icon: "clock", colour: "#BE185D", lesson: "late", title: ["පරක්කු මැෂින්", "Late machines"], text: ["කෝල් එකක් දෙන්න", "Give them a call"] },
    { icon: "wallet", colour: "#047857", lesson: "owed", title: ["සල්ලි දෙන්න ඉන්න අය", "Who owes you"], text: ["මතක් කරන්න", "Remind them"] },
  ],
  lessons: [
    {
      id: "cash",
      icon: "cash",
      feature: "cash_locker",
      can: "locker:manage",
      title: ["සල්ලි හරිද?", "Is the cash right?"],
      pose: "think",
      say: ["කහ පාට නම් සල්ලි ගැළපිලා නෑ. හේතුව බලමු.", "Yellow means the cash did not match. Let's see why."],
      blocks: [
        {
          kind: "picture",
          shot: "dc-cash",
          steps: [
            { mark: 1, text: ["[[nav.cashLocker]] ගිහින් මේ ඔරලෝසුව ඔබන්න.", "Go to [[nav.cashLocker]] and press this clock."] },
            { mark: 2, text: ["හේතුව කියවලා කැෂියර්ගෙන් අහන්න. හරි නම් [[locker.history.accept]] ඔබන්න.", "Read the reason and ask the cashier. If you are happy, press [[locker.history.accept]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["අද රෑ ගණන මෙතන නැත්නම්, කවුරුත් ගණන් කරලා නෑ.", "If tonight's count is not here, nobody counted."] },
      ],
    },
    {
      id: "discounts",
      icon: "cut",
      title: ["වට්ටම් හරිද?", "Are the discounts right?"],
      pose: "point",
      say: ["හැම වට්ටමක්ම මෙතන තියෙනවා: කවුද දුන්නේ, ඇයි.", "Every discount is here: who gave it and why."],
      blocks: [
        {
          kind: "picture",
          shot: "dc-tiles",
          steps: [
            { mark: 1, text: ["[[nav.activity]] ගිහින් [[time.today]] ඔබන්න. උදේට බලනවා නම් [[time.yesterday]].", "Go to [[nav.activity]] and press [[time.today]]. Checking in the morning? Press [[time.yesterday]]."] },
            { mark: 2, text: ["[[activity.types.discount]] කොටුව ඔබන්න. වට්ටම් ටික යටින් එනවා.", "Press the [[activity.types.discount]] box. The discounts show below."] },
          ],
        },
        { kind: "picture", shot: "dc-list", steps: [{ mark: 1, text: ["හරි නම් මේ රවුම ඔබන්න. ඒක කොළ පාට වෙනවා. වැරදි නම් කැෂියර්ගෙන් අහන්න.", "If it is fine, press this circle. It turns green. If not, ask the cashier."] }] },
        { kind: "tip", tone: "good", text: ["ඊට පස්සේ [[activity.types.discount]] කොටුව ආයෙත් ඔබලා අයින් කරලා, පහළ [[activity.filters.highOnly]] ඔබන්න. මකපු බිල්, අවලංගු කරපු ගෙවීම් වගේ බලන්නම ඕන දේවල් එනවා.", "Then press the [[activity.types.discount]] box again to clear it, and press [[activity.filters.highOnly]] further down. It shows what you must look at, such as deleted bills and cancelled payments."] },
        { kind: "tip", tone: "stop", text: ["පොඩි වට්ටම් [[activity.filters.highOnly]] එකේ එන්නේ නෑ. ඒ නිසා [[activity.types.discount]] කොටුවත් බලන්න.", "Small discounts don't show under [[activity.filters.highOnly]]. So look in the [[activity.types.discount]] box too."] },
      ],
    },
    {
      id: "late",
      icon: "clock",
      title: ["පරක්කු මැෂින්", "Late machines"],
      pose: "point",
      say: ["පරක්කු වෙන්න වෙන්න හොයාගන්න අමාරුයි. අදම කතා කරන්න.", "The later it gets, the harder it is to find. Call today."],
      blocks: [
        { kind: "picture", shot: "dc-late", steps: [{ mark: 1, text: ["[[nav.dashboard]] එකේ [[dashboard.simple.comingBack]] කොටුව බලන්න. පරක්කු අයට මේ ෆෝන් එක ඔබලා කතා කරන්න.", "On the [[nav.dashboard]], look at [[dashboard.simple.comingBack]]. For anyone late, press this phone to call."] }] },
      ],
    },
    {
      id: "owed",
      icon: "wallet",
      title: ["සල්ලි දෙන්න ඉන්න අය", "Who owes you money"],
      pose: "happy",
      say: ["හොඳින් මතක් කරන්න. ගොඩක් අයට අමතක වෙලා විතරයි!", "Remind them nicely. Most people just forgot!"],
      blocks: [
        {
          kind: "picture",
          shot: "dc-owed",
          steps: [
            { mark: 1, text: ["[[nav.dashboard]] එකේ [[dashboard.simple.owed]] කොටුව බලන්න. මෙතනින් WhatsApp එකෙන් මතක් කරන්න, නැත්නම් කතා කරන්න.", "On the [[nav.dashboard]], look at [[dashboard.simple.owed]]. Remind them on WhatsApp here, or call them."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["කතා කරන්න කලින්, රෑ වෙලා ආපු සල්ලි වෙනම තියලා තියෙනවද බලන්න. එයා ගෙවලා ඇති!", "Before you call, check the money that came late and is kept apart. They may have paid already!"] },
      ],
    },
  ],
};
