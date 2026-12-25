// Which drawing fits a machine or item, judged from its name and category (English or Sinhala).
// Only clear words are listed: a wrong picture is worse than a letter.

export type MachineKind = "mixer" | "breaker" | "gen" | "drill" | "plate" | "ladder" | "grinder" | "pump" | "cement" | "nail";

export const KIND_COLOURS: Record<MachineKind, string> = {
  mixer: "#B4530A",
  breaker: "#7F1D1D",
  gen: "#1E3A5F",
  drill: "#5B21B6",
  plate: "#166534",
  ladder: "#475569",
  grinder: "#9F1239",
  pump: "#155E75",
  cement: "#57534E",
  nail: "#334155",
};

// Order matters: "breaker drill" is a breaker, "cement mixer" is a mixer.
const WORDS: [MachineKind, RegExp][] = [
  ["mixer", /\bmixers?\b|මික්සර්/i],
  ["breaker", /\bbreakers?\b|\bjack ?hammers?\b|බ්‍රේකර්/i],
  ["gen", /\bgenerators?\b|ජෙනරේටර්/i],
  ["drill", /\bdrills?\b(?! bit)|ඩ්‍රිල්(?! බිට්)/i],
  ["plate", /\bcompactors?\b|\bplate compact|කොම්පැක්ටර්/i],
  ["ladder", /\bladders?\b|ඉණිමඟ|ඉනිමඟ/i],
  ["grinder", /\bgrinders?\b|ග්‍රයින්ඩර්/i],
  ["pump", /\bpumps?\b|පොම්ප/i],
  ["cement", /\bcement\b|සිමෙන්ති/i],
  ["nail", /\bnails?\b|ඇණ(?![\u0D80-\u0DFF])/i],
];

export const machineKindOf = (...texts: (string | null | undefined)[]): MachineKind | null => {
  for (const text of texts) {
    if (!text) continue;
    const hit = WORDS.find(([, re]) => re.test(text));
    if (hit) return hit[0];
  }
  return null;
};
