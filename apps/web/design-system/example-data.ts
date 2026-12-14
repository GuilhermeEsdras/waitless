import { useMemo } from "react";
import type {
  ActivityItem,
  Called,
  DaySummary,
  Organization,
  QueueStatus,
  QueueSummary,
  RecentTicket,
  Team,
} from "@/lib/api";
import { useExample } from "./example";
import type en from "./messages/en.json";

type ExampleText = (key: keyof typeof en.example) => string;

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const PEOPLE = ["Hugo", null, "Marina", "Maximiliano Bartolomeu de Albuquerque"];
const CLOSED: [string, string | null, RecentTicket["status"], number][] = [
  ["A040", "Elisa", "SERVED", 6],
  ["A039", null, "NO_SHOW", 14],
  ["A038", "Caio", "SERVED", 21],
  ["A037", "Júlia", "CANCELLED", 33],
  ["A036", "Bruno", "SERVED", 41],
];

/** One barbershop on a busy Saturday. Every story and every screen tells the same story. */
export function exampleData(t: ExampleText) {
  const called: Called[] = [{ number: "A041", desk: t("chair2"), calledAt: ago(3) }];
  const waiting = PEOPLE.map((firstName, i) => ({ number: `A04${i + 2}`, firstName, issuedAt: ago(24 - i * 5) }));
  const recent: RecentTicket[] = CLOSED.map(([number, firstName, status, minutes]) => ({
    number,
    firstName,
    status,
    desk: t(minutes % 2 ? "chair1" : "chair2"),
    issuedAt: ago(minutes + 38),
    calledAt: status === "CANCELLED" ? null : ago(minutes + 12),
    closedAt: ago(minutes),
  }));
  const queue: QueueSummary = {
    code: "BRB7K2",
    name: t("haircut"),
    prefix: "A",
    status: "OPEN",
    desks: [t("chair1"), t("chair2"), t("chair3")],
    nowServing: called,
    waiting: waiting.length,
    servedToday: 18,
    averageServiceSeconds: 540,
    viewers: 3,
    staffLink: false,
    locationId: "downtown",
  };
  const beard: QueueSummary = {
    ...queue,
    code: "BRD4M9",
    name: t("beard"),
    prefix: "B",
    status: "PAUSED" satisfies QueueStatus,
    desks: [t("chair1")],
    nowServing: [],
    waiting: 1,
    servedToday: 7,
    averageServiceSeconds: 420,
    viewers: 0,
  };
  const activity: ActivityItem[] = recent.map((ticket) => ({
    ...ticket,
    queueCode: queue.code,
    queueName: queue.name,
  }));
  const organization: Organization = {
    id: "corner",
    name: t("shop"),
    role: "OWNER",
    locations: [{ id: "downtown", name: t("downtown"), timeZone: "America/Sao_Paulo", language: "pt-BR" }],
  };
  const team: Team = {
    role: "OWNER",
    members: [
      {
        accountId: "1",
        email: "marina@example.com",
        name: "Marina Duarte",
        role: "OWNER",
        since: ago(90_000),
        you: true,
      },
      { accountId: "2", email: "caio@example.com", name: "Caio Lima", role: "MANAGER", since: ago(60_000), you: false },
      { accountId: "3", email: "elisa@example.com", name: null, role: "STAFF", since: ago(9_000), you: false },
    ],
    invites: [{ id: "i1", email: "bruno@example.com", role: "STAFF", expiresAt: ago(-8_000) }],
  };
  return { queue, beard, called, waiting, recent, activity, organization, team, days: week };
}

export type ExampleData = ReturnType<typeof exampleData>;

/** The example barbershop in the language picked in the toolbar. */
export function useExampleData() {
  const t = useExample();
  return useMemo(() => exampleData((key) => t(key)), [t]);
}

/** Seven days that end on the Saturday the examples happen. */
export const week: DaySummary[] = [12, 0, 31, 24, 40, 52, 18].map((served, i) => ({
  day: `2026-12-${String(i + 6).padStart(2, "0")}`,
  served,
  issued: served + (i % 3),
  noShow: i % 3,
  cancelled: 0,
  averageWaitSeconds: served ? 420 + i * 30 : null,
  averageServiceSeconds: served ? 540 : null,
}));
