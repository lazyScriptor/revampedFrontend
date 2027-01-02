import type { Guide } from "../types";

export const messagesGuide: Guide = {
  id: "messages",
  icon: "chat",
  tab: "nav.messages",
  group: "people",
  feature: "messages",
  can: "whatsapp:send",
  screens: [{ path: "/messages" }],
  title: ["WhatsApp එකෙන් මතක් කරමු", "Remind them on WhatsApp"],
  say: ["කෝල් 10ක් වෙනුවට බොත්තම් කීපයයි. වියදමක් නෑ!", "A few presses instead of 10 calls. And it costs nothing!"],
  story: {
    title: ["ඇයි මේක ඕන? අමතක වුණ දවසේ කතාව", "Why do we need this? The story of the forgotten day"],
    frames: [
      { mood: "start", art: [{ face: ["අජිත්", "Ajith"] }, { machine: "Concrete Mixer" }], text: ["අජිත් මික්සර් එක හෙට ගේන්න ඕන. වැඩ වැඩියි. දවස අමතක වුණා.", "Ajith must bring the mixer tomorrow. But with so much work, Ajith forgot."] },
      { mood: "think", art: [{ icon: "clock" }, { money: 7000 }], text: ["දවස් 2ක් පරක්කුයි. බිලට රු. 7,000ක් වැඩි වුණා.", "It came 2 days late. The bill grew by Rs. 7,000."] },
      { mood: "bad", art: [{ icon: "chat" }, { icon: "broke" }], text: ["“කලින් කිව්වේ නෑනේ!” අජිත් තරහ ගියා. ආයෙත් ආවේ නෑ.", "“But you never told me!” Ajith was angry, and never came back."] },
      { mood: "good", art: [{ icon: "chat" }, { icon: "ok" }], text: ["ඊයේ මැසේජ් එකක් යැව්වා නම්? මික්සර් එක වෙලාවට එනවා. අජිත්ටත් සතුටුයි!", "And with a message the day before? The mixer comes on time. Ajith is happy too!"] },
    ],
  },
  stations: [
    { icon: "list", colour: "#B45309", lesson: "today", title: ["අද ලැයිස්තුව", "Today's list"], text: ["පරක්කු, අද, හෙට", "Late, today, tomorrow"] },
    { icon: "chat", colour: "#7C3AED", lesson: "send", title: ["යවන්න", "Send"], text: ["එකින් එක හරි ඔක්කොම හරි", "One, or all in a row"] },
    { icon: "letters", colour: "#BE185D", lesson: "words", title: ["වචන", "The words"], text: ["සිංහලද, English ද?", "Sinhala or English?"] },
  ],
  lessons: [
    {
      id: "today",
      icon: "list",
      title: ["අද කාටද යවන්නේ?", "Who gets one today?"],
      pose: "point",
      say: ["උදේම මේක අරින්න. යවන්න ඕන අය ලෑස්තියි.", "Open this first thing. The people to remind are ready."],
      blocks: [
        {
          kind: "picture",
          shot: "ms-today",
          steps: [
            { mark: 1, text: ["කොටුවක් ඔබන්න: පරක්කු අය, අද ගේන අය, හෙට ගේන අය, සල්ලි දෙන්න ඉන්න අය.", "Press a box: late ones, due today, due tomorrow, or money owed."] },
            { mark: 2, text: ["ඔක්කොටම යවන්න නම් මේක ඔබන්න.", "Press this to go through all of them."] },
            { mark: 3, text: ["එක් කෙනෙකුට විතරක් නම් [[whatsapp.today.message]] ඔබන්න.", "For just one person, press [[whatsapp.today.message]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["[[whatsapp.today.dueTomorrow]] කොටුව හොඳම එක. කලින් කිව්වම කවුරුත් තරහ වෙන්නේ නෑ.", "The [[whatsapp.today.dueTomorrow]] box is the best one. Nobody minds being told early."] },
      ],
    },
    {
      id: "send",
      icon: "chat",
      title: ["යවමු", "Send it"],
      pose: "happy",
      say: ["මැසේජ් එක ලියලා ඉවරයි. ඔයා යවන්න විතරයි තියෙන්නේ.", "The message is already written. You only send it."],
      blocks: [
        {
          kind: "picture",
          shot: "ms-send",
          steps: [
            { mark: 1, text: ["මේක ඔබන්න. WhatsApp එක ඇරෙනවා. එතන යවන බොත්තම ඔබන්න.", "Press this. WhatsApp opens. Press send there."] },
            { mark: 2, text: ["මෙයාට එපා නම් [[whatsapp.queue.skip]] ඔබන්න.", "Not this person? Press [[whatsapp.queue.skip]]."] },
          ],
        },
        { kind: "tip", tone: "stop", text: ["මෙතන එබුවට මැසේජ් එක ගියේ නෑ. WhatsApp එකේ යවන බොත්තමත් ඔබන්න ඕන!", "Pressing here does not send it yet. You must press send in WhatsApp too!"] },
      ],
    },
    {
      id: "words",
      icon: "letters",
      title: ["මැසේජ් එකේ වචන", "The words of the message"],
      pose: "think",
      say: ["කස්ටමර්ලාට තේරෙන භාෂාවෙන් යවන්න.", "Send it in the language your customers read."],
      blocks: [
        {
          kind: "picture",
          shot: "ms-words",
          steps: [
            { mark: 1, text: ["[[whatsapp.page.tabTemplates]] ඔබන්න.", "Press [[whatsapp.page.tabTemplates]]."] },
            { mark: 2, text: ["සිංහලෙන් යන්න ඕන නම් මෙතනින් සිංහල තෝරන්න. ඊට පස්සේ [[common.save]] ඔබන්න.", "To send in Sinhala, choose Sinhala here. Then press [[common.save]]."] },
          ],
        },
        { kind: "tip", tone: "good", text: ["යටින් තියෙන්නේ මැසේජ් එකේ වචන. {{ }} ඇතුළේ තියෙන ඒවා මකන්න එපා. නමයි ගාණයි එතනට වැටෙනවා.", "Below are the words of each message. Don't delete the parts inside {{ }}. The name and the amount go there."] },
      ],
    },
  ],
};
