/** The machine's Sinhala name on a Sinhala screen when it has one, else its English name. */
export const equipmentName = (equipment: { equipment_name?: string | null; equipment_name_si?: string | null } | null | undefined, language: string | undefined): string =>
  (language?.startsWith("si") && equipment?.equipment_name_si) || equipment?.equipment_name || "";
