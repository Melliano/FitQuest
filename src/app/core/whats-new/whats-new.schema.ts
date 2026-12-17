import { z } from 'zod';

/** What the phone remembers about "What's new", kept apart from the quest data (§8). */
const storedWhatsNew = z.object({ seenUpTo: z.number().int().nonnegative() });

export type StoredWhatsNew = z.infer<typeof storedWhatsNew>;

/** The saved value, or undefined if it's missing or unreadable. */
export function parseStoredWhatsNew(value: unknown): StoredWhatsNew | undefined {
  const parsed = storedWhatsNew.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
