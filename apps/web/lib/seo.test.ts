import { describe, expect, it } from "vitest";
import { absoluteUrl, safeJsonLd } from "./seo";

describe("absoluteUrl", () => {
  it("adds the base path once, with or without a leading slash", () => {
    expect(absoluteUrl("/")).toBe("https://lab.esdras.tech/waitless");
    expect(absoluteUrl("/for")).toBe("https://lab.esdras.tech/waitless/for");
    expect(absoluteUrl("for")).toBe("https://lab.esdras.tech/waitless/for");
  });
});

describe("safeJsonLd", () => {
  it("cannot close the script tag it is printed in", () => {
    expect(safeJsonLd({ name: "</script><script>alert(1)" })).not.toContain("<");
  });
});
