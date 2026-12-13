import { describe, expect, it } from "vitest";
import { initials } from "./Initials";

describe("initials", () => {
  it("takes the first and last names", () => {
    expect(initials("Marina Duarte")).toBe("MD");
    expect(initials("  Ana  Beatriz   de Souza ")).toBe("AS");
  });
  it("uses one letter for a single name or an email", () => {
    expect(initials("bruno@example.com")).toBe("B");
    expect(initials("élio")).toBe("É");
  });
  it("keeps characters outside the basic plane whole, and survives an empty name", () => {
    expect(initials("😀 Bento")).toBe("😀B");
    expect(initials("")).toBe("");
  });
});
