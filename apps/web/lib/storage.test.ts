import { beforeEach, describe, expect, it, vi } from "vitest";
import { myTickets, selectedDesk, staffKeys, ticketCache } from "./storage";

beforeEach(() => localStorage.clear());

describe("staffKeys", () => {
  it("lists only staff keys, with their queue codes", () => {
    staffKeys.set("ABC123", "secret");
    localStorage.setItem("waitless:theme", "dark");
    expect(staffKeys.all()).toEqual([{ code: "ABC123", staffKey: "secret" }]);
  });
});

describe("myTickets", () => {
  it("finds a ticket whatever the case of the queue code", () => {
    myTickets.set("demo42", { token: "t1", number: "D001" });
    expect(myTickets.get("DEMO42")).toEqual({ token: "t1", number: "D001" });
  });

  it("tells the page when tickets change", () => {
    const changed = vi.fn();
    window.addEventListener("waitless:tickets-changed", changed);
    myTickets.set("A", { token: "t1", number: "A001" });
    myTickets.clear("A");
    window.removeEventListener("waitless:tickets-changed", changed);
    expect(changed).toHaveBeenCalledTimes(2);
    expect(myTickets.all()).toEqual([]);
  });

  it("falls back instead of breaking the page on damaged data", () => {
    localStorage.setItem("waitless:ticket:A", "{not json");
    expect(myTickets.get("A")).toBeNull();
    expect(myTickets.all()).toEqual([]);
  });
});

describe("selectedDesk", () => {
  it("prefers the queue's desk and falls back to the last one used anywhere", () => {
    selectedDesk.set("A", "Chair 1");
    selectedDesk.set("B", "Chair 2");
    expect(selectedDesk.get("A")).toBe("Chair 1");
    expect(selectedDesk.get("NEW")).toBe("Chair 2");
  });
});

describe("ticketCache", () => {
  it("forgets the latest ticket only when that ticket is cleared", () => {
    ticketCache.set("old", { number: "A001" });
    ticketCache.set("new", { number: "A002" });
    ticketCache.clear("old");
    expect(ticketCache.latest()).toEqual({ token: "new", view: { number: "A002" } });
    ticketCache.clear("new");
    expect(ticketCache.latest()).toBeNull();
  });
});
