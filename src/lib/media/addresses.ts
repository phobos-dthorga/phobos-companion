import { readViewable } from "./desktopClient";

/**
 * An address an `<img>` can show, or an `<audio>` can play, for a file a page listed (0.55.0, from the Mod list's previews of 0.53.0): read from the host
 * once per path and kept until a page reads its list again (`forgetAddresses`), so moving back and forth through a list reads nothing
 * twice. Null when it could not be read. Only pictures a browser draws itself: a DDS texture goes through `MediaCompare`.
 */
const made = new Map<string, Promise<string | null>>();

export function fileAddress(path: string): Promise<string | null> {
  let found = made.get(path);
  if (!found) {
    found = readViewable(path).then((answer) =>
      answer.state === "ready"
        ? URL.createObjectURL(new Blob([answer.bytes as BlobPart]))
        : null,
    );
    made.set(path, found);
  }
  return found;
}

export const pictureAddress = fileAddress;

/**
 * Lets go of every address kept so far (0.174.2; the owner's screen note of 14 Dec 2026 on the Picks page, "the wrong picture shows"):
 * an art tool that exports a try again writes it under the same name, so an address kept by name showed the old picture beside the new
 * one. A page calls this as it reads its list again, and each file is read afresh the next time it is shown.
 */
export function forgetAddresses(): void {
  for (const found of made.values())
    void found.then((address) => {
      if (address) URL.revokeObjectURL(address);
    });
  made.clear();
}
