/** Sri Lankan notes, coloured like the real ones so they are found without reading. */
export const NOTES = [
  { value: 10, colour: "#475569" },
  { value: 20, colour: "#A61E4D" },
  { value: 50, colour: "#1D5FA8" },
  { value: 100, colour: "#B4530A" },
  { value: 500, colour: "#6D4AA3" },
  { value: 1000, colour: "#2F7D4F" },
  { value: 5000, colour: "#8F6E14" },
];

/** Small notes in the first row, big ones under them. */
export const noteColumns = (value: number) => (value < 100 ? "span 4" : "span 3");
