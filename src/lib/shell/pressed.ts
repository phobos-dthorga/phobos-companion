/**
 * Whether the person pressed for what is being read now (0.217.0; phobos-rimworld's slice cg-s1, CG2): while a page reads again on
 * **Look again**, everything it asks the host is asked `fresh`, so neither an answer the host still holds nor a reading that began
 * before the press is given for it. `ask` looks here, so a page asks as it always does. What the program reads ahead stays as it is.
 */
let under = 0;

export async function whilePressed<T>(run: () => Promise<T>): Promise<T> {
  under += 1;
  try {
    return await run();
  } finally {
    under -= 1;
  }
}

/** What is asked of the host, marked as pressed for where it is. */
export function asPressed<T extends object>(args: T): T {
  if (under === 0 || args instanceof Uint8Array) return args;
  return "ahead" in args && args.ahead === true
    ? args
    : { ...args, fresh: true };
}
