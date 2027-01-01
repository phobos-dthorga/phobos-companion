import { place, type Place } from "../navigation/place";

/**
 * Every small surprise there is (0.256.0; `docs/delights.md`: hidden from the eye, never from the record). A new one is a row here, so it
 * is on About's Secrets tab from its first day; `found` takes no other name.
 */
export const SECRETS = [
  {
    id: "smile",
    name: "secret-smile-name",
    where: "secret-smile-where",
    reads: "secret-smile-reads",
    at: null,
  },
  {
    id: "pet",
    name: "secret-pet-name",
    where: "secret-pet-where",
    reads: "secret-pet-reads",
    at: place("sessions", null, { tab: "work" }),
  },
  {
    id: "bird",
    name: "secret-bird-name",
    where: "secret-bird-where",
    reads: "secret-bird-reads",
    at: place("story", null),
  },
] as const satisfies readonly {
  id: string;
  /** Message keys: what it is called, where it is and what to do, and what it reads. */
  name: string;
  where: string;
  reads: string;
  /** The page it is on; none for one a key opens. */
  at: Place | null;
}[];

export type SecretId = (typeof SECRETS)[number]["id"];

/** What was kept, without anything that is no secret of this version. */
export function foundFrom(kept: string | null): SecretId[] {
  try {
    const read: unknown = JSON.parse(kept ?? "[]");
    return Array.isArray(read)
      ? SECRETS.map((one) => one.id).filter((id) => read.includes(id))
      : [];
  } catch {
    return [];
  }
}
