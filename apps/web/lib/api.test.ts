import { afterEach, describe, expect, it, vi } from "vitest";
import { api, places } from "./api";

const answer = (body: string | null, init: ResponseInit = {}) =>
  vi.fn<typeof fetch>(async () => new Response(body, { headers: { "content-type": "application/json" }, ...init }));

afterEach(() => vi.unstubAllGlobals());

describe("errors", () => {
  it("keeps the API's error code", async () => {
    vi.stubGlobal("fetch", answer('{"code":"QUEUE_FULL"}', { status: 409 }));
    await expect(api.board("DEMO42")).rejects.toMatchObject({ code: "QUEUE_FULL" });
  });

  it("distinguishes an unavailable host from a bad phone connection", async () => {
    vi.stubGlobal("fetch", answer("<title>Service Suspended</title>", { status: 503 }));
    await expect(api.board("DEMO42")).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  });

  it("is UNKNOWN when the error carries no code", async () => {
    vi.stubGlobal("fetch", answer("<html>", { status: 502 }));
    await expect(api.board("DEMO42")).rejects.toMatchObject({ code: "UNKNOWN" });
  });

  it("is NETWORK when the request never arrives", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(api.board("DEMO42")).rejects.toMatchObject({ code: "NETWORK" });
  });

  it("is NETWORK when a waking host answers with a web page", async () => {
    vi.stubGlobal("fetch", answer("<html>", { headers: { "content-type": "text/html" } }));
    await expect(api.board("DEMO42")).rejects.toMatchObject({ code: "NETWORK" });
  });
});

describe("session calls", () => {
  it("send the cookie and the CSRF token", async () => {
    const fetched = answer(null, { status: 204 });
    vi.stubGlobal("fetch", fetched);
    await places.archiveQueue("csrf-1", "ABC123");
    const init = fetched.mock.calls[0]![1]!;
    expect(new Headers(init.headers).get("X-XSRF-TOKEN")).toBe("csrf-1");
    expect(init.credentials).toBe("include");
  });
});
