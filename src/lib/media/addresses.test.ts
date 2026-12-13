import { beforeEach, describe, expect, it, vi } from "vitest";
import { fileAddress, forgetAddresses } from "./addresses";

const host = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("./desktopClient", () => ({ readViewable: host.read }));

describe("a file's address", () => {
  beforeEach(() => {
    forgetAddresses();
    host.read.mockReset();
    host.read.mockResolvedValue({
      state: "ready",
      bytes: new Uint8Array([1]),
    });
  });

  it("is read once while it is kept", async () => {
    await fileAddress("K:/art/try-1.png");
    await fileAddress("K:/art/try-1.png");
    expect(host.read).toHaveBeenCalledTimes(1);
  });

  it("is read afresh once a page lets the kept ones go, as a try exported again keeps its name", async () => {
    await fileAddress("K:/art/try-1.png");
    forgetAddresses();
    await fileAddress("K:/art/try-1.png");
    expect(host.read).toHaveBeenCalledTimes(2);
  });
});
