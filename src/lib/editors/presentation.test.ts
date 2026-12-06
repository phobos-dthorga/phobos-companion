import { describe, expect, it } from "vitest";
import {
  addonAction,
  changedLine,
  editorName,
  fileName,
  frameLine,
  openedWords,
} from "./presentation";

describe("Open in your editor", () => {
  it("says where the editor went, and when it could only open the file", () => {
    expect(
      openedWords({
        editor: "vscode",
        label: "Visual Studio Code",
        atLine: true,
        line: 42,
      }),
    ).toBe("Opened in Visual Studio Code at line 42.");
    expect(
      openedWords({
        editor: "visualstudio",
        label: "Visual Studio",
        atLine: false,
        line: 7,
      }),
    ).toBe(
      "Opened in Visual Studio. It can't be sent to a line from here: go to line 7 yourself.",
    );
    expect(
      openedWords({ editor: "system", label: "x", atLine: false, line: 1 }),
    ).toContain("Your system's own choice");
  });

  it("names the system's own choice in words, and editors by their own names", () => {
    expect(editorName({ label: "Zed", system: false })).toBe("Zed");
    expect(editorName({ label: "anything", system: true })).toBe(
      "Your system's own choice",
    );
  });

  it("opens a changed file at the first line the change added", () => {
    const hunks = [
      {
        lines: [
          { kind: " ", new: 10 },
          { kind: "-", new: null },
          { kind: "+", new: 11 },
        ],
      },
    ];
    expect(changedLine({ change: "changed", hunks })).toBe(11);
    expect(
      changedLine({
        change: "changed",
        hunks: [{ lines: [{ kind: " ", new: 5 }] }],
      }),
    ).toBe(5);
    expect(changedLine({ change: "renamed", hunks: [] })).toBe(1);
    expect(changedLine({ change: "removed", hunks })).toBeNull();
  });

  it("takes a fault's own line only when the stack names the method's file", () => {
    const thing = { file: "src/Radio/CompRadio.cs", line: 30 };
    expect(
      frameLine(
        { file: "C:\\build\\src\\Radio\\CompRadio.cs", line: 42 },
        thing,
      ),
    ).toBe(42);
    expect(frameLine({ file: "/elsewhere/Other.cs", line: 42 }, thing)).toBe(
      30,
    );
    expect(frameLine({ file: "", line: 0 }, thing)).toBe(30);
    expect(fileName("a/b\\c.cs")).toBe("c.cs");
  });
});

describe("addonAction (0.151.0)", () => {
  const row = { carried: "1.198.0", installed: null, knowsInstalled: true };
  it("offers to install, update or install again, by the numbers", () => {
    expect(addonAction(row)).toBe("addons-install");
    expect(addonAction({ ...row, installed: "1.99.0" })).toBe("addons-update");
    expect(addonAction({ ...row, installed: "1.198.0" })).toBe("addons-again");
    expect(addonAction({ ...row, installed: "1.199.0" })).toBe("addons-again");
  });
  it("offers to install where the editor can't say, and nothing where none is carried", () => {
    expect(addonAction({ ...row, knowsInstalled: false })).toBe(
      "addons-install",
    );
    expect(addonAction({ ...row, carried: null })).toBeNull();
  });
});
