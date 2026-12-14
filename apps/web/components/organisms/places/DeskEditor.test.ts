import { describe, expect, it } from "vitest";
import { deskSeries } from "./DeskEditor";

describe("deskSeries", () => {
  it("adds one desk with the name as typed", () => {
    expect(deskSeries("  Chair ", 1, [])).toEqual(["Chair"]);
  });

  it("numbers several and carries on from the ones taken", () => {
    expect(deskSeries("Chair", 2, ["chair 1"])).toEqual(["Chair 2", "Chair 3"]);
  });

  it("adds nothing for an empty or repeated name", () => {
    expect(deskSeries(" ", 3, [])).toEqual([]);
    expect(deskSeries("chair", 1, ["Chair"])).toEqual([]);
  });

  it("stops at 20 desks and keeps long names within 20 characters", () => {
    const added = deskSeries("A very long counter name", 30, ["Front"]);
    expect(added).toHaveLength(19);
    expect(added.every((name) => name.length <= 20)).toBe(true);
    expect(new Set(added).size).toBe(19);
  });
});
