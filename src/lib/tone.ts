/** Colour tone for a 0–100 score (shared by server pages and client charts). */
export type Tone = "brand" | "good" | "warn" | "bad";
export const toneFor = (v: number, good = 75, ok = 55): Tone => (v >= good ? "good" : v >= ok ? "warn" : "bad");
