/** Mood stickers for a day. Stored encrypted inside that day's entry. */
export const MOODS = [
  { id: "happy", e: "😊", label: "happy" },
  { id: "loved", e: "🥰", label: "loved" },
  { id: "calm", e: "😌", label: "calm" },
  { id: "okay", e: "🙂", label: "okay" },
  { id: "meh", e: "😐", label: "meh" },
  { id: "tired", e: "😴", label: "tired" },
  { id: "anxious", e: "😟", label: "anxious" },
  { id: "angry", e: "😤", label: "angry" },
  { id: "sad", e: "😢", label: "sad" },
  { id: "heavy", e: "🌧️", label: "heavy day" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];
export const moodEmoji = (id?: string | null) => MOODS.find((m) => m.id === id)?.e ?? "";

/**
 * Gentle support: offered only when *you* marked several days in a row as
 * "heavy". Purely from the mood stickers you chose, computed on this device.
 * We never read or scan what you wrote.
 */
export function shouldOfferSupport(entries: { date: string; mood?: string }[], streak = 3): boolean {
  const dated = entries.filter((e) => e.mood).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (dated.length < streak) return false;
  const last = dated.slice(-streak);
  if (!last.every((e) => e.mood === "heavy")) return false;
  // "in a row": the heavy days are consecutive calendar days (or the same day re-marked).
  for (let i = 1; i < last.length; i++) {
    const gap = (Date.parse(`${last[i].date}T12:00:00`) - Date.parse(`${last[i - 1].date}T12:00:00`)) / 86_400_000;
    if (gap > 1.5) return false;
  }
  return true;
}
