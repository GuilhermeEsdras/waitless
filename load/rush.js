// A busy opening hour against one queue: people scan and take tickets while several desks call and
// serve at the same time. It creates its own queue, so it never touches real data.
// Never point this at production: BASE_URL only accepts a local address.
import http from "k6/http";
import { check, fail, sleep } from "k6";

const BASE = __ENV.BASE_URL || "http://host.docker.internal:8080";
const PEAK = Number(__ENV.PEAK || 50); // people arriving per second at the peak
const DESKS = Number(__ENV.DESKS || 10);

if (!/^http:\/\/(localhost|127\.0\.0\.1|host\.docker\.internal)(:\d+)?$/.test(BASE)) {
  throw new Error("This test only runs against a local API");
}

export const options = {
  scenarios: {
    customers: {
      executor: "ramping-arrival-rate",
      exec: "customer",
      startRate: 5,
      timeUnit: "1s",
      preAllocatedVUs: 300,
      maxVUs: 600,
      stages: [
        { target: PEAK, duration: "20s" },
        { target: PEAK, duration: "40s" },
        { target: 0, duration: "5s" },
      ],
    },
    desks: { executor: "constant-vus", exec: "desk", vus: DESKS, duration: "65s" },
  },
  thresholds: {
    http_req_failed: ["rate<0.001"],
    checks: ["rate>0.999"],
    dropped_iterations: ["count==0"],
    "http_req_duration{name:take}": ["p(95)<200"],
    "http_req_duration{name:ticket}": ["p(95)<100"],
    "http_req_duration{name:board}": ["p(95)<100"],
    "http_req_duration{name:call-next}": ["p(95)<200"],
    "http_req_duration{name:serve}": ["p(95)<200"],
  },
  summaryTrendStats: ["med", "p(95)", "p(99)", "max"],
};

const json = (extra = {}) => ({ "Content-Type": "application/json", ...extra });

export function setup() {
  const created = http.post(`${BASE}/api/queues`, JSON.stringify({ name: "Load test", prefix: "L" }), { headers: json() });
  if (created.status !== 201) fail(`Could not create the queue: ${created.status} ${created.body}`);
  return created.json();
}

export function customer({ code }) {
  const taken = http.post(`${BASE}/api/queues/${code}/tickets`, JSON.stringify({ firstName: "Load" }), {
    headers: json({ "Idempotency-Key": crypto.randomUUID() }),
    tags: { name: "take" },
  });
  if (!check(taken, { "ticket taken": (r) => r.status === 201 })) return;
  const ticket = http.get(`${BASE}/api/tickets/${taken.json("token")}`, { tags: { name: "ticket" } });
  check(ticket, { "ticket read": (r) => r.status === 200 });
  const board = http.get(`${BASE}/api/queues/${code}/board`, { tags: { name: "board" } });
  check(board, { "board read": (r) => r.status === 200 });
}

export function desk({ code, staffKey }) {
  const staff = (key) => ({ headers: json({ "X-Staff-Key": staffKey, "Idempotency-Key": key }) });
  const called = http.post(`${BASE}/api/queues/${code}/call-next`, JSON.stringify({ desk: `Desk ${__VU}` }), {
    ...staff(crypto.randomUUID()),
    tags: { name: "call-next" },
  });
  // 204: nobody is waiting right now.
  if (!check(called, { "call answered": (r) => r.status === 200 || r.status === 204 }) || called.status === 204) {
    sleep(0.2);
    return;
  }
  const served = http.post(`${BASE}/api/queues/${code}/tickets/${called.json("number")}/serve`, null, {
    ...staff(crypto.randomUUID()),
    tags: { name: "serve" },
  });
  check(served, { "ticket served": (r) => r.status >= 200 && r.status < 300 });
}
