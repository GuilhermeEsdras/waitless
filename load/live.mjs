// How long "Call next" takes to reach every open screen. Opens many live streams on one new queue,
// calls people one by one and times each call from the click to its arrival on every stream.
// Usage: node load/live.mjs [viewers] [calls]
const BASE = process.env.BASE_URL ?? "http://localhost:8080";
const VIEWERS = Number(process.argv[2] ?? 500);
const CALLS = Number(process.argv[3] ?? 30);

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error("This test only runs against a local API");

const post = async (path, body, headers = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID(), ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
};

const { queueId, code, staffKey } = await post("/api/queues", { name: "Live test", prefix: "V" });
for (let i = 0; i < CALLS; i++) await post(`/api/queues/${code}/tickets`, { firstName: "Live" });

/** number -> arrival times, one per viewer */
const arrivals = new Map();
const closing = new AbortController();

async function watch() {
  const res = await fetch(`${BASE}/api/streams/queues/${queueId}`, { signal: closing.signal });
  if (!res.ok) throw new Error(`stream: ${res.status}`);
  // Wrapped in an object: returning the promise itself would make callers wait for the stream to end.
  const done = (async () => {
    let buffer = "";
    const decoder = new TextDecoder();
    try {
      for await (const chunk of res.body) {
        const now = performance.now();
        buffer += decoder.decode(chunk, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop();
        for (const event of events) {
          if (!event.includes("event:queue")) continue;
          const update = JSON.parse(event.split("\n").find((line) => line.startsWith("data:")).slice(5));
          if (update.type === "TICKET_CALLED") {
            if (!arrivals.has(update.number)) arrivals.set(update.number, []);
            arrivals.get(update.number).push(now);
          }
        }
      }
    } catch (e) {
      if (!closing.signal.aborted) throw e;
    }
  })();
  return { done };
}

const opening = performance.now();
const streams = [];
for (let i = 0; i < VIEWERS; i += 50) {
  streams.push(...(await Promise.all(Array.from({ length: Math.min(50, VIEWERS - i) }, watch))));
}
const openedIn = performance.now() - opening;
await new Promise((r) => setTimeout(r, 2_000));

const clicks = new Map();
for (let i = 0; i < CALLS; i++) {
  const at = performance.now();
  const { number } = await post(`/api/queues/${code}/call-next`, { desk: "Desk 1" }, { "X-Staff-Key": staffKey });
  clicks.set(number, at);
  await new Promise((r) => setTimeout(r, 250));
}
const everyoneReached = () => [...clicks.keys()].every((n) => arrivals.get(n)?.length === VIEWERS);
for (let waited = 0; waited < 30_000 && !everyoneReached(); waited += 250) await new Promise((r) => setTimeout(r, 250));
closing.abort();
await Promise.all(streams.map((s) => s.done));

const delays = [...clicks].flatMap(([number, at]) => (arrivals.get(number) ?? []).map((t) => t - at)).sort((a, b) => a - b);
const at = (q) => `${Math.round(delays[Math.min(delays.length - 1, Math.floor(delays.length * q))])} ms`;
console.log({
  viewers: VIEWERS,
  openedInMs: Math.round(openedIn),
  calls: CALLS,
  delivered: `${delays.length} of ${VIEWERS * CALLS}`,
  median: at(0.5),
  p95: at(0.95),
  p99: at(0.99),
  max: at(1),
});
// Names the calls that did not reach everyone, to tell a lost event from a dropped stream.
for (const [number] of clicks) {
  const reached = arrivals.get(number)?.length ?? 0;
  if (reached !== VIEWERS) console.error(`${number} reached ${reached} of ${VIEWERS}`);
}
if (delays.length !== VIEWERS * CALLS) process.exitCode = 1;
