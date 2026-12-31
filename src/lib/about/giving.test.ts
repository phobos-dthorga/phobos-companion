import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Row = { name: string; address: string | null };

const read = (path: string) => readFileSync(path, "utf-8");
const ways = (JSON.parse(read("config/giving.json")) as { ways: Row[] }).ways;
const FUNDING = ".github/FUNDING.yml";

describe("where people may give, outside the program", () => {
  it("names each way in the README once its address is set, and no other", () => {
    for (const { name, address } of ways)
      if (address) expect(read("README.md"), name).toContain(address);
      else expect(read("README.md"), name).not.toContain(name);
  });

  it("has GitHub's own file only while there is a way, with each in it", () => {
    const set = ways.flatMap(({ address }) => (address ? [address] : []));
    expect(existsSync(FUNDING)).toBe(set.length > 0);
    for (const address of set)
      expect(read(FUNDING)).toContain(address.split("/").at(-1));
  });
});
