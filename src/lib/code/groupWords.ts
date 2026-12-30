import { t } from "../i18n/runtime";
import type { ChangeModel } from "./change";

/** A folder of a change in words, for the picture and for the words under it: its name, and its files with their lines. */
export type GroupWords = { name: string; facts: string };

export function groupWords(model: ChangeModel): GroupWords[] {
  return model.groups.map((group) => {
    const files = group.files.map((at) => model.files[at]!);
    const sum = (of: "additions" | "deletions") =>
      files.reduce((total, file) => total + file[of], 0);
    return {
      name: !group.rest
        ? group.folder || t("code-picture-top")
        : model.groups.length === 1
          ? t("code-picture-many")
          : t("code-picture-elsewhere"),
      facts: t("code-picture-group", {
        files: files.length,
        additions: sum("additions"),
        deletions: sum("deletions"),
      }),
    };
  });
}
