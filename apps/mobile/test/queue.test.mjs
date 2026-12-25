import test from "node:test";
import assert from "node:assert/strict";
import { queueCode, waitMinutes, createApi, issueTicket, isActive } from "../src/queue.ts";

test("manual and poster entry accept only a queue code or the official join URL", () => {
  assert.equal(queueCode(" demo42 "), "DEMO42");
  assert.equal(queueCode("https://lab.esdras.tech/waitless/join/BRB7K2"), "BRB7K2");
  for (const value of [
    "DEMO01",
    "DEMO42X",
    "http://lab.esdras.tech/waitless/join/DEMO42",
    "https://lab.esdras.tech.example.org/waitless/join/DEMO42",
    "https://lab.esdras.tech/waitless/t/DEMO42",
  ]) {
    assert.equal(queueCode(value), null);
  }
});

test("estimates match the web ticket and never invent missing data", () => {
  assert.equal(waitMinutes(3, 91), 5);
  assert.equal(waitMinutes(1, 5), 1);
  assert.equal(waitMinutes(0, 30), null);
  assert.equal(waitMinutes(4, null), null);
  assert.deepEqual(["WAITING", "CALLED", "NO_SHOW", "CANCELLED", "SERVED"].map(isActive), [
    true,
    true,
    false,
    false,
    false,
  ]);
});

test("retries after a lost response reuse the persisted key even after restarting", async () => {
  let stored = null;
  const store = {
    read: async () => stored,
    write: async (value) => {
      stored = value;
    },
  };
  const requests = [];
  const api = createApi("https://test.invalid", async (url, init) => {
    assert.equal(stored.key, init.headers["Idempotency-Key"]);
    requests.push([url, init.method, init.headers["Idempotency-Key"], init.body]);
    if (requests.length === 1) throw new Error("disconnected");
    return Response.json({ queueCode: "DEMO42", number: "A042", token: "secret" }, { status: 201 });
  });
  await assert.rejects(issueTicket(api, store, "DEMO42", "key1"), /NETWORK/);
  const ticket = await issueTicket(api, store, "DEMO42", "key2");
  assert.equal(ticket.token, "secret");
  assert.deepEqual(requests[0], ["https://test.invalid/api/queues/DEMO42/tickets", "POST", "key1", "{}"]);
  assert.deepEqual(requests[0], requests[1]);
  assert.deepEqual(await issueTicket(api, store, "DEMO42", "key3"), ticket);
  assert.equal(requests.length, 2);
});

test("board, ticket and cancellation use the public contract", async () => {
  const seen = [];
  const api = createApi("https://test.invalid/", async (url, init) => {
    seen.push([url, init.method]);
    if (init.method === "DELETE") return new Response(null, { status: 204 });
    if (url.endsWith("/board")) return Response.json({ code: "QUEUE_NOT_FOUND" }, { status: 404 });
    return Response.json({ number: "A042", status: "CALLED", queueId: "demo", ahead: 0 });
  });
  await assert.rejects(api.board("AAAAAA"), /QUEUE_NOT_FOUND/);
  assert.equal((await api.ticket("t/1")).status, "CALLED");
  await api.leave("t/1");
  assert.deepEqual(seen, [
    ["https://test.invalid/api/queues/AAAAAA/board", "GET"],
    ["https://test.invalid/api/tickets/t%2F1", "GET"],
    ["https://test.invalid/api/tickets/t%2F1", "DELETE"],
  ]);
});

test("an interstitial or malformed snapshot cannot be shown as a queue", async () => {
  for (const body of ["<html>Waking up</html>", '{"status":"OPEN"}']) {
    const api = createApi("https://test.invalid", async () => new Response(body));
    await assert.rejects(api.board("DEMO42"), /NETWORK/);
    await assert.rejects(api.ticket("token"), /NETWORK/);
  }
});

test("a mismatched receipt never replaces a recoverable request", async () => {
  let saved = null;
  const store = {
    read: async () => saved,
    write: async (data) => {
      saved = data;
    },
  };
  const api = createApi("https://test.invalid", async () =>
    Response.json({ number: "A003", queueCode: "XYZ222", token: "wrong" }),
  );
  await assert.rejects(issueTicket(api, store, "DEMO42", "original"), /NETWORK/);
  assert.deepEqual(saved, { code: "DEMO42", key: "original" });
});

test("a demo user can join, reload the ticket and see the call at a desk", async () => {
  const receipt = { token: "demo-token", queueCode: "DEMO42", number: "A002" };
  const board = { queueId: "demo", code: "DEMO42", name: "Demo", status: "OPEN", waiting: ["A001"] };
  let called = false;
  const api = createApi("https://test.invalid", async (url, options) => {
    if (url.endsWith("/board")) return Response.json(board);
    if (options.method === "POST") return Response.json(receipt, { status: 201 });
    if (url.endsWith("/tickets/demo-token"))
      return Response.json({
        queueId: "demo",
        queueCode: "DEMO42",
        queueName: "Demo",
        number: "A002",
        queueStatus: "OPEN",
        status: called ? "CALLED" : "WAITING",
        ahead: called ? 0 : 1,
        desk: called ? "2" : null,
      });
    throw Error("unexpected request");
  });
  let saved = null;
  const store = {
    read: async () => saved,
    write: async (value) => {
      saved = value;
    },
  };
  const entry = await api.board("DEMO42");
  assert.equal(entry.status, "OPEN");
  await issueTicket(api, store, entry.code, "one-key");
  const restored = await store.read();
  assert.equal((await api.ticket(restored.token)).ahead, 1);
  called = true;
  const result = await api.ticket(restored.token);
  assert.equal(result.status, "CALLED");
  assert.equal(result.desk, "2");
});

test("a suspended server is distinct from losing the device connection", async () => {
  const api = createApi("https://test.invalid", async () => new Response("Service Suspended", { status: 503 }));
  await assert.rejects(api.board("DEMO42"), /SERVICE_UNAVAILABLE/);
});
