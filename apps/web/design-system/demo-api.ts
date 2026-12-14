import { storyTranslator } from "@/.storybook/i18n";
import type { Board, Console, RecentTicket, TicketView } from "@/lib/api";
import { type ExampleData, exampleData } from "./example-data";

/** What a story can ask for with `parameters: { demo: { … } }`. */
export type DemoOptions = {
  /** Nobody is signed in. */
  signedOut?: boolean;
  /** The visitor's own ticket, A045, was just called. */
  called?: boolean;
  /** A TV that still waits for someone to type its code. */
  unpaired?: boolean;
  /** The account has no business yet. */
  firstVisit?: boolean;
};

type Queue = ExampleData["queue"];
type State = ExampleData & { locale: string; sequence: number; options: DemoOptions };

const MY_TICKET = "A045";
let state: State | undefined;
let options: DemoOptions = {};
const streams = new Set<EventTarget>();

/** The barbershop in the language on screen. Changing the language starts the day again in the other one. */
function shop(): State {
  const locale = document.documentElement.lang;
  if (state?.locale === locale) return state;
  const t = storyTranslator({ locale });
  const data = exampleData((key) => t(`ds.example.${key}`));
  if (options.called) {
    data.waiting = [];
    data.called = [{ number: MY_TICKET, desk: t("ds.example.chair2"), calledAt: new Date().toISOString() }];
  }
  return (state = { ...data, locale, sequence: 1, options });
}

const summary = (s: State): Queue => ({ ...s.queue, nowServing: s.called, waiting: s.waiting.length });

const board = (s: State): Board => ({
  ...s.queue,
  queueId: "demo",
  sequence: s.sequence,
  nowServing: s.called,
  waiting: s.waiting.map((person) => person.number),
});

const console_ = (s: State): Console => ({
  board: board(s),
  desks: s.queue.desks,
  guest: false,
  recent: s.recent,
  viewers: s.queue.viewers,
  waiting: s.waiting,
});

function ticket(s: State): TicketView {
  const called = s.called.find((c) => c.number === MY_TICKET);
  const ahead = s.waiting.findIndex((person) => person.number === MY_TICKET);
  return {
    number: MY_TICKET,
    queueCode: s.queue.code,
    queueId: "demo",
    queueName: s.queue.name,
    queueStatus: s.queue.status,
    status: called ? "CALLED" : ahead < 0 ? "CANCELLED" : "WAITING",
    ahead: Math.max(0, ahead),
    averageServiceSeconds: s.queue.averageServiceSeconds,
    issuedAt: new Date(Date.now() - 9 * 60_000).toISOString(),
    calledAt: called?.calledAt ?? null,
    desk: called?.desk ?? null,
  };
}

function nextNumber(s: State) {
  const taken = [...s.waiting, ...s.called, ...s.recent].map((x) => Number(x.number.slice(1)));
  return `A${String(Math.max(...taken) + 1).padStart(3, "0")}`;
}

function join(s: State, firstName: string | null) {
  const number = nextNumber(s);
  s.waiting = [...s.waiting, { number, firstName, issuedAt: new Date().toISOString() }];
  return { number, token: "demo", queueCode: s.queue.code };
}

function callNext(s: State, desk: string | null) {
  const [next, ...rest] = s.waiting;
  if (!next) return undefined;
  // Whoever was at this desk is done: calling the next person serves the last one.
  for (const last of s.called.filter((c) => c.desk === desk)) close(s, last.number, "SERVED");
  s.waiting = rest;
  const called = { number: next.number, desk, calledAt: new Date().toISOString() };
  s.called = [called, ...s.called];
  return called;
}

function close(s: State, number: string, status: RecentTicket["status"]) {
  const person = s.waiting.find((p) => p.number === number);
  const called = s.called.find((c) => c.number === number);
  s.waiting = s.waiting.filter((p) => p.number !== number);
  s.called = s.called.filter((c) => c.number !== number);
  const now = new Date().toISOString();
  s.recent = [
    { number, firstName: person?.firstName ?? null, status, desk: called?.desk, issuedAt: now, closedAt: now },
    ...s.recent,
  ];
  if (status === "SERVED") s.queue = { ...s.queue, servedToday: s.queue.servedToday + 1 };
}

const STATUS = { open: "OPEN", pause: "PAUSED", close: "CLOSED" } as const;
const OUTCOME = { serve: "SERVED", "no-show": "NO_SHOW", cancel: "CANCELLED" } as const;

type Handler = (s: State, body: Record<string, string>, match: RegExpMatchArray) => unknown;
/** The answers of the real API, in the shapes its contract gives. Anything else answers "done". */
const ROUTES: [string, RegExp, Handler][] = [
  [
    "GET",
    /^\/auth\/session$/,
    (s) => ({
      csrfToken: "demo",
      google: true,
      account: s.options.signedOut
        ? null
        : { id: "1", email: "marina@example.com", name: "Marina Duarte", admin: false },
    }),
  ],
  ["GET", /^\/me\/organizations$/, (s) => (s.options.firstVisit ? [] : [s.organization])],
  ["GET", /^\/me\/organizations\/\w+$/, (s) => s.organization],
  ["GET", /^\/me\/organizations\/\w+\/queues$/, (s) => [summary(s), s.beard]],
  ["GET", /^\/me\/organizations\/\w+\/days/, (s) => s.days],
  ["GET", /^\/me\/organizations\/\w+\/team$/, (s) => s.team],
  [
    "GET",
    /^\/me\/organizations\/\w+\/activity\??(.*)$/,
    (s, _, [, query]) => {
      const filter = new URLSearchParams(query);
      const [queue, status] = [filter.get("queue"), filter.get("status")];
      return s.activity.filter((a) => (!queue || a.queueCode === queue) && (!status || a.status === status));
    },
  ],
  ["GET", /^\/queues\/\w+\/board$/, board],
  ["GET", /^\/queues\/\w+\/console$/, console_],
  [
    "GET",
    /^\/queues\/\w+\/card$/,
    (s) => ({
      code: s.queue.code,
      name: s.queue.name,
      prefix: "A",
      placeName: s.organization.name,
      language: s.locale,
    }),
  ],
  [
    "GET",
    /^\/queues\/\w+\/displays$/,
    () => [{ id: "tv", pairedAt: new Date().toISOString(), lastSeenAt: new Date().toISOString() }],
  ],
  ["POST", /^\/queues$/, (s, { name }) => ({ code: s.queue.code, name, staffKey: "demo", queueId: "demo" })],
  ["POST", /^\/queues\/\w+\/call-next$/, (s, { desk }) => callNext(s, desk || null)],
  ["POST", /^\/queues\/\w+\/(?:walk-ins|tickets)$/, (s, { firstName }) => join(s, firstName || null)],
  [
    "POST",
    /^\/queues\/\w+\/tickets\/(\w+)\/(serve|no-show|cancel)$/,
    (s, _, [, number, action]) => close(s, number, OUTCOME[action as keyof typeof OUTCOME]),
  ],
  [
    "POST",
    /^\/queues\/(\w+)\/(open|pause|close)$/,
    (s, _, [, code, action]) => {
      const which = code === s.beard.code ? "beard" : "queue";
      s[which] = { ...s[which], status: STATUS[action as keyof typeof STATUS] };
    },
  ],
  [
    "PATCH",
    /^\/me\/queues\/(\w+)$/,
    (s, body, [, code]) => {
      const which = code === s.beard.code ? "beard" : "queue";
      s[which] = { ...s[which], ...body };
    },
  ],
  ["GET", /^\/tickets\/\w+$/, ticket],
  ["DELETE", /^\/tickets\/\w+$/, (s) => close(s, MY_TICKET, "CANCELLED")],
  ["GET", /^\/push\/config$/, () => ({ enabled: false, publicKey: null })],
  ["POST", /^\/displays$/, () => ({ token: "demo", pairingCode: "K7M2", expiresAt: new Date().toISOString() })],
  [
    "GET",
    /^\/displays\/current$/,
    (s) => (s.options.unpaired ? { paired: false, pairingCode: "K7M2" } : { paired: true, queueCode: s.queue.code }),
  ],
];

const realFetch = window.fetch.bind(window);

async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const path = /\/api(\/.*)$/.exec(request.url)?.[1];
  if (!path) return realFetch(input, init);
  const body = await request.json().catch(() => ({}));
  for (const [method, pattern, answer] of ROUTES) {
    const match = method === request.method ? path.match(pattern) : null;
    if (!match) continue;
    const s = shop();
    const result = answer(s, body, match);
    if (method !== "GET") {
      s.sequence += 1;
      const event = new MessageEvent("queue", { data: JSON.stringify({ queueId: "demo", sequence: s.sequence }) });
      for (const stream of streams) stream.dispatchEvent(event);
    }
    return result === undefined ? new Response(null, { status: 204 }) : Response.json(result);
  }
  return new Response(null, { status: 204 });
}

/** The live updates: connected at once, and told about every change made in the story. */
class DemoEventSource extends EventTarget {
  constructor() {
    super();
    streams.add(this);
    queueMicrotask(() => {
      this.dispatchEvent(new Event("open"));
      this.dispatchEvent(new MessageEvent("viewers", { data: JSON.stringify({ viewers: 3 }) }));
    });
  }
  close() {
    streams.delete(this);
  }
}

/**
 * Runs the stories on an example barbershop kept in memory: calling, serving and pausing work, and
 * no story ever talks to the real API.
 */
export function startDemo(next: DemoOptions = {}) {
  options = next;
  state = undefined;
  window.fetch = demoFetch as typeof fetch;
  window.EventSource = DemoEventSource as unknown as typeof EventSource;
}
