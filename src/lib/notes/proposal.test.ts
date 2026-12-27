import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { proposalIn } from "./proposal";

const BEGIN = "-----BEGIN NEW TEXT-----";
const END = "-----END NEW TEXT-----";
const NOW = "[h1]Base[/h1]\nOne\nTwo\n";
const answer = (text: string, stop: "finished" | "cut" = "finished") => ({
  text,
  stop,
});

describe("proposalIn", () => {
  it("reads the new text between the two lines, and the reasons before them", () => {
    expect(
      proposalIn(
        answer(`Shorter.\n\n${BEGIN}\n[h1]Base[/h1]\nOne\n${END}\n`),
        NOW,
      ),
    ).toEqual({ state: "text", text: "[h1]Base[/h1]\nOne\n", why: "Shorter." });
  });

  it("takes a code fence round the whole of it away", () => {
    expect(
      proposalIn(
        answer(`Why\n${BEGIN}\n\`\`\`bbcode\nOne\n\`\`\`\n${END}`),
        "Two",
      ),
    ).toEqual({ state: "text", text: "One", why: "Why" });
  });

  it("uses nothing of an answer that ended early", () => {
    expect(proposalIn(answer(`Why\n${BEGIN}\nOne`), NOW)).toEqual({
      state: "cut",
    });
    expect(
      proposalIn(answer(`Why\n${BEGIN}\nOne\n${END}`, "cut"), NOW),
    ).toEqual({ state: "cut" });
  });

  it("says when nothing would change, with the reasons", () => {
    expect(proposalIn(answer("It is good as it is."), NOW)).toEqual({
      state: "none",
      why: "It is good as it is.",
    });
    expect(proposalIn(answer(`Same.\n${BEGIN}\n${NOW}${END}`), NOW)).toEqual({
      state: "none",
      why: "Same.",
    });
  });

  it("looks for the lines the instruction asks for", () => {
    const asked = readFileSync("prompts/propose-text.md", "utf-8").split(
      /\r?\n/,
    );
    expect(asked).toContain(BEGIN);
    expect(asked).toContain(END);
  });
});
