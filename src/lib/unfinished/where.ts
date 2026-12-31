import { addressOf, placeOf, type Place } from "../navigation/place";

/**
 * Where a window is, as it is kept for the next one (0.248.0; phobos-rimworld's slice sp-s9). A dialog over the page is left out: the
 * page behind it is what was being read. So is a focus that is a request rather than a choice, or opening there would do it again: the
 * Explorer would take another snapshot, the Chat page would add a note's words a second time.
 */
const REQUESTS: Partial<Record<Place["page"], readonly string[]>> = {
  explorer: ["start", "object", "snapshot"],
  chat: ["note"],
};

export function keptAddress(where: Place): string {
  const requests = REQUESTS[where.page] ?? [];
  const focus = Object.fromEntries(
    Object.entries(where.focus).filter(([key]) => !requests.includes(key)),
  );
  const address = addressOf({ ...where, focus, dialog: null });
  // A choice too long for an address (a search of pages of text) is left out, and the page still opens.
  return placeOf(address)
    ? address
    : addressOf({ ...where, focus: {}, dialog: null });
}
