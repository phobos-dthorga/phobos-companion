import { ask } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { DesignsList } from "./types";

/** How far along each design project is, in every repository that keeps design lists. Only reads. */
export async function readDesigns(): Promise<
  { state: "ready"; list: DesignsList } | Failed
> {
  return ask<DesignsList, { state: "ready"; list: DesignsList }>(
    "designs_list",
    {},
    (list) => ({ state: "ready", list }),
  );
}
