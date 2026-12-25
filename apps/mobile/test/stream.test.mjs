import { test } from "node:test";
import assert from "node:assert/strict";
import { readEvents } from "../src/stream.ts";

test("a fragmented stream refreshes on queue and stats events but ignores audience and heartbeats", async () => {
  const chunks = [
    ":open\r\n\r\nevent:que",
    "ue\r\ndata:{}\r",
    "\n\r\nevent:viewers\ndata:{}\n\n:hb\n\nevent: stats\ndata:{}\n\n",
  ];
  const stream = new ReadableStream({
    start(controller) {
      for (const part of chunks) controller.enqueue(new TextEncoder().encode(part));
      controller.close();
    },
  });
  let calls = 0;
  await readEvents(stream.getReader(), () => calls++);
  assert.equal(calls, 2);
});
