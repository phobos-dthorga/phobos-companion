/**
 * The Workshop number in what a person types or pastes: the number alone, or a link (…?id=N, CommunityFilePage/N). The one reader of
 * Workshop links there is, for adding a mod and for every filter and search (0.219.0, phobos-rimworld's slice cg-s2).
 */
export function workshopNumberIn(text: string): string | null {
  const trimmed = text.trim();
  const plain = /^(\d{6,20})$/.exec(trimmed);
  return plain ? plain[1] : workshopNumberInLink(trimmed);
}

/** The number in a pasted Workshop link; null for a number alone or anything else. */
export function workshopNumberInLink(text: string): string | null {
  const linked = /(?:[?&]id=|CommunityFilePage\/)(\d{6,20})(?!\d)/.exec(
    text.trim(),
  );
  return linked ? linked[1] : null;
}

/** The words to look for in what was typed, in small letters: a pasted Workshop link is its number. */
export function wantedWords(typed: string): string[] {
  const number = workshopNumberInLink(typed);
  if (number) return [number];
  return typed.trim().toLowerCase().split(/\s+/).filter(Boolean);
}
