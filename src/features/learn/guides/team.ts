import type { Guide } from "../types";

export const teamGuide: Guide = {
  id: "team",
  icon: "pass",
  tab: ["භූමිකා", "Roles"],
  group: "setup",
  can: "config:manage",
  feature: "admin.roles",
  screens: [{ path: "/admin/roles" }, { path: "/permissions" }],
  title: ["කාට මොනවද කරන්න පුළුවන්?", "Who can do what?"],
  say: ["කැෂියර්ට බිල්. හදන කෙනාට මැෂින්. ඔයාට ඔක්කොම!", "Bills for the cashier. Machines for the fixer. Everything for you!"],
  story: {
    title: ["ඇයි මේක ඕන? එක login එකේ කතාව", "Why do we need this? The story of one login"],
    frames: [
      { mood: "start", art: [{ icon: "who" }, { icon: "pass" }], text: ["කඩේ තුන්දෙනාම එක login එකක් පාවිච්චි කළා. ලේසියි නේ!", "All three people in the shop used one login. So easy!"] },
      { mood: "think", art: [{ icon: "bin" }, { money: 8000 }], text: ["දවසක් රු. 8,000ක බිලක් මකලා තිබුණා.", "One day a bill of Rs. 8,000 had been deleted."] },
      { mood: "bad", art: [{ icon: "find" }, { icon: "broke" }], text: ["කවුද මැකුවේ? තුන්දෙනාම කිව්වා “මම නෙවෙයි!” හැමෝටම සැක හිතුණා.", "Who did it? All three said “Not me!” Nobody trusted anybody."] },
      { mood: "good", art: [{ icon: "pass" }, { icon: "ok" }], text: ["එක් එක් කෙනාට තමන්ගේ එකක් දුන්නා නම්? නම පේනවා. කැෂියර්ට බිල් මකන්නත් බෑ!", "And with a login each? The name is there. And a cashier can't delete bills at all!"] },
    ],
  },
  stations: [
    { icon: "plus", colour: "#B45309", lesson: "new", title: ["කැෂියර් භූමිකාව", "A cashier role"], text: ["ලෑස්ති එකක් තියෙනවා", "There is a ready one"] },
    { icon: "who", colour: "#7C3AED", lesson: "give", title: ["කෙනෙකුට දෙන්න", "Give it to someone"], text: ["Users පිටුවෙන්", "On the users page"] },
    { icon: "shield", colour: "#BE185D", lesson: "ticks", title: ["හරි ලකුණු", "The ticks"], text: ["ටිකක් වෙනස් කරන්න", "Change a little"] },
  ],
  lessons: [
    {
      id: "new",
      icon: "plus",
      title: ["කැෂියර් භූමිකාවක් හදමු", "Make a cashier role"],
      pose: "point",
      say: ["මුල ඉඳන් හදන්න ඕන නෑ. ලෑස්ති කරපු එකකින් පටන් ගමු.", "No need to start from nothing. Let's begin from a ready one."],
      blocks: [
        {
          kind: "picture",
          shot: "te-list",
          steps: [
            { mark: 1, text: ["වමේ [[nav.userConfig]] → [[nav.permissions]] ගිහින් මේක ඔබන්න.", "On the left, go to [[nav.userConfig]] → [[nav.permissions]] and press this."] },
          ],
        },
        {
          kind: "picture",
          shot: "te-new",
          steps: [
            { mark: 1, text: ["නමක් දාන්න. උදා: කැෂියර්.", "Give it a name, such as Cashier."] },
            { mark: 2, text: ["මෙතන ඔබලා ලැයිස්තුවෙන් “මුදල් අයකැමි” තෝරන්න.", "Press here and choose “Cashier” from the list."] },
            { mark: 3, text: ["[[permissionsPage.newRole.create]] ඔබන්න.", "Press [[permissionsPage.newRole.create]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["කැෂියර්ට බිල් දාන්න, සල්ලි ගන්න, මැෂින් ආපසු ගන්න පුළුවන්. බිල් මකන්න හරි කඩේ නීති මාරු කරන්න හරි බෑ.", "A cashier can make bills, take money and take machines back. A cashier can't delete bills or change the shop's rules."] },
      ],
    },
    {
      id: "give",
      icon: "who",
      title: ["භූමිකාව දෙමු", "Give the role"],
      pose: "happy",
      say: ["භූමිකාව හැදුවට මදි. කෙනෙකුට දෙන්නත් ඕන.", "Making the role is not enough. You must give it to someone."],
      blocks: [
        {
          kind: "picture",
          shot: "te-give",
          steps: [
            { mark: 1, text: ["[[nav.users]] පිටුවේ එයාගේ පේළියේ [[admin.users.manageRoles]] ඔබන්න. භූමිකාව ඉස්සරහ කොටුව ඔබන්න.", "On the [[nav.users]] page, press [[admin.users.manageRoles]] in their row. Tick the box in front of the role."] },
            { mark: 2, text: ["[[admin.AssignRolesModal.saveRoles]] ඔබන්න.", "Press [[admin.AssignRolesModal.saveRoles]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["කැෂියර්ට Admin එකත් දීලා තියෙනවා නම් ඒක අයින් කරන්න. නැත්නම් එයාට තාම ඔක්කොම පුළුවන්.", "If the cashier also has Admin, take it off. If not, they can still do everything."] },
        { kind: "quiz", ask: ["කැෂියර් කෙනෙක් අයින් වුණා. මොකද කරන්නේ?", "A cashier has left the job. What do you do?"], right: ["එයාගේ login එක වහනවා", "Switch off their login"], wrong: ["අලුත් කෙනාට ඒකම දෙනවා", "Give it to the new person"], why: ["නැත්නම් අලුත් කෙනා කරන දේවල් පරණ කෙනාගේ නමින් වැටෙනවා.", "If not, the new person's work is saved under the old name."] },
      ],
    },
    {
      id: "ticks",
      icon: "shield",
      title: ["හරි ලකුණු වෙනස් කරමු", "Change the ticks"],
      pose: "stop",
      say: ["හරි ලකුණක් = එයාට ඒක කරන්න පුළුවන්. එච්චරයි!", "A tick means they can do it. That's all!"],
      blocks: [
        {
          kind: "picture",
          shot: "te-list",
          steps: [
            { text: ["[[nav.permissions]] පිටුවේ එක තීරුවක් එක භූමිකාවක්. කැෂියර් තීරුවේ කොටුවක් ඔබලා දාන්න හරි අයින් කරන්න හරි පුළුවන්. ඊට පස්සේ [[permissionsPage.saveBar.save]] ඔබන්න.", "On the [[nav.permissions]] page, each column is one role. Press a box in the cashier's column to add or take away a tick. Then press [[permissionsPage.saveBar.save]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["කහ පාට ත්‍රිකෝණයක් තියෙන ඒවා පරිස්සමින්. ඒවායින් සල්ලි එහා මෙහා වෙනවා, නැත්නම් දේවල් මැකෙනවා.", "Be careful with the ones that have a yellow triangle. They move money or delete things."] },
      ],
    },
  ],
};
