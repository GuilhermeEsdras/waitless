// Thin client for the Waitless API. Commands carry an Idempotency-Key, so a retry never duplicates.
import type { components } from "./api-schema";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

// Response types come from contracts/openapi/waitless-api.yaml (pnpm generate), which the API's
// OpenApiContractIT keeps in step with the code. Nothing here is written by hand.
type Schemas = components["schemas"];
export type Board = Schemas["Board"];
export type Called = Schemas["Called"];
export type Console = Schemas["Console"];
export type TicketView = Schemas["TicketView"];
export type CreatedQueue = Schemas["CreateQueueResponse"];
export type IssuedTicket = Schemas["TicketResponse"];
export type QueueStatus = Board["status"];
export type TicketStatus = TicketView["status"];
export type Session = Schemas["SessionView"];
export type Account = Schemas["AccountView"];
export type Membership = Schemas["MembershipView"];
export type Organization = Schemas["OrganizationView"];
export type Location = Schemas["LocationView"];
export type Role = Organization["role"];
export type QueueSummary = Schemas["QueueSummary"];
export type QueueCard = Schemas["QueueCard"];
export type Claimable = Schemas["Claimable"];
export type Team = Schemas["TeamView"];
export type Member = Schemas["MemberView"];
export type Invite = Schemas["InviteView"];
export type InvitePreview = Schemas["InvitePreview"];
export type DisplayState = Schemas["DisplayStateResponse"];
export type PairedDisplay = Schemas["DisplayView"];
export type RecentTicket = Schemas["RecentTicket"];
export type ActivityItem = Schemas["ActivityItem"];
export type DaySummary = Schemas["DaySummary"];
export type PushConfig = Schemas["PushConfigResponse"];
export type AdminOverview = Schemas["AdminOverview"];
export type AdminDemoStatus = Schemas["DemoStatus"];
export type AdminTotals = Schemas["Totals"];
export type AdminDailyPoint = Schemas["DailyPoint"];
export type AdminTopPath = Schemas["TopPath"];
export type AdminOrgSnapshot = Schemas["OrgSnapshot"];
export type AdminQueueSnapshot = Schemas["QueueSnapshot"];
export type AdminQueueItem = Schemas["AdminQueueItem"];
export type AdminOrgItem = Schemas["AdminOrgItem"];
export type AdminOrgDetail = Schemas["AdminOrgDetail"];
export type AdminLocationItem = Schemas["AdminLocationItem"];
export type AdminOrgQueueItem = Schemas["AdminOrgQueueItem"];
export type AdminOrgMemberItem = Schemas["AdminOrgMemberItem"];
export type AdminOrgInviteItem = Schemas["AdminOrgInviteItem"];
export type AdminCreatedQueue = Schemas["CreatedQueue"];
export type AdminAccountItem = Schemas["AdminAccountItem"];
export type AuditEventView = Schemas["AuditEventView"];

// Problem responses carry one of the API's error codes. NETWORK, SERVICE_UNAVAILABLE and UNKNOWN are client-side only.
export type ErrorCode = Schemas["ErrorCode"] | "NETWORK" | "SERVICE_UNAVAILABLE" | "UNKNOWN";

export class ApiError extends Error {
  constructor(public readonly code: ErrorCode) {
    super(code);
  }
}

export const newIdempotencyKey = () => crypto.randomUUID();

/**
 * How staff prove they may run a queue: the staff link's key, or the signed-in session (which then
 * sends its cookie and the CSRF token).
 */
export type StaffAuth = { staffKey: string } | { csrfToken: string };

type CallInit = RequestInit & { staffKey?: string; idempotencyKey?: string; csrfToken?: string };

const staffInit = (auth: StaffAuth): CallInit =>
  "staffKey" in auth ? { staffKey: auth.staffKey } : { csrfToken: auth.csrfToken, credentials: "include" };

let inFlightRequests = 0;
let isSlowApi = false;
let slowTimer: ReturnType<typeof setTimeout> | null = null;
const slowListeners = new Set<(slow: boolean) => void>();

function notifySlowListeners(next: boolean) {
  if (isSlowApi === next) return;
  isSlowApi = next;
  for (const listener of slowListeners) listener(next);
}

/** Subscribes to slow-response notifications (e.g. cold container wake-up after 3.5s). */
export function subscribeSlowApi(listener: (slow: boolean) => void): () => void {
  slowListeners.add(listener);
  listener(isSlowApi);
  return () => {
    slowListeners.delete(listener);
  };
}

async function call<T>(path: string, init: CallInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (init.staffKey) headers.set("X-Staff-Key", init.staffKey);
  if (init.idempotencyKey) headers.set("Idempotency-Key", init.idempotencyKey);
  // Session calls prove they come from this app with the CSRF token the session handed out.
  if (init.csrfToken) headers.set("X-XSRF-TOKEN", init.csrfToken);

  inFlightRequests += 1;
  if (slowTimer === null) {
    slowTimer = setTimeout(() => {
      slowTimer = null;
      if (inFlightRequests > 0) notifySlowListeners(true);
    }, 3_500);
  }

  let response: Response;
  try {
    try {
      response = await fetch(`${API_URL}/api${path}`, { ...init, headers, cache: "no-store" });
    } catch {
      throw new ApiError("NETWORK");
    }
    if (response.status === 503) throw new ApiError("SERVICE_UNAVAILABLE");
    if (!response.ok) {
      const problem = await response.json().catch(() => ({}));
      throw new ApiError((problem.code as ErrorCode) ?? "UNKNOWN");
    }
    // 202 and 204 answers carry no body.
    const text = await response.text();
    if (!text) return undefined as T;
    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.includes("json")) {
      // Protect against HTML wake-up interstitials returned on cold hosts.
      throw new ApiError("NETWORK");
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new ApiError("NETWORK");
    }
  } finally {
    inFlightRequests = Math.max(0, inFlightRequests - 1);
    if (inFlightRequests === 0) {
      if (slowTimer !== null) {
        clearTimeout(slowTimer);
        slowTimer = null;
      }
      notifySlowListeners(false);
    }
  }
}

export const api = {
  board: (code: string) => call<Board>(`/queues/${code}/board`),
  ticket: (token: string) => call<TicketView>(`/tickets/${token}`),
  createQueue: (name: string, prefix: string) =>
    call<CreatedQueue>("/queues", { method: "POST", body: JSON.stringify({ name, prefix }) }),
  takeTicket: (code: string, idempotencyKey: string, firstName?: string) =>
    call<IssuedTicket>(`/queues/${code}/tickets`, {
      method: "POST",
      idempotencyKey,
      body: JSON.stringify({ firstName }),
    }),
  leave: (token: string) => call<void>(`/tickets/${token}`, { method: "DELETE" }),
  card: (code: string) => call<QueueCard>(`/queues/${code}/card`),
  console: (code: string, auth: StaffAuth) => call<Console>(`/queues/${code}/console`, staffInit(auth)),
  callNext: (code: string, auth: StaffAuth, idempotencyKey: string, desk?: string) =>
    call<Schemas["CallNextResponse"] | undefined>(`/queues/${code}/call-next`, {
      ...staffInit(auth),
      method: "POST",
      idempotencyKey,
      body: JSON.stringify({ desk }),
    }),
  walkIn: (code: string, auth: StaffAuth, idempotencyKey: string, firstName: string) =>
    call<IssuedTicket>(`/queues/${code}/walk-ins`, {
      ...staffInit(auth),
      method: "POST",
      idempotencyKey,
      body: JSON.stringify({ firstName }),
    }),
  ticketAction: (code: string, auth: StaffAuth, number: string, action: "recall" | "serve" | "no-show" | "cancel") =>
    call<void>(`/queues/${code}/tickets/${number}/${action}`, { ...staffInit(auth), method: "POST" }),
  queueStatus: (code: string, auth: StaffAuth, action: "open" | "pause" | "close") =>
    call<void>(`/queues/${code}/${action}`, { ...staffInit(auth), method: "POST" }),
  pushConfig: () => call<PushConfig>("/push/config"),
  subscribePush: (token: string, body: { endpoint: string; p256dh: string; auth: string; locale: string | null }) =>
    call<void>(`/tickets/${token}/push`, { method: "POST", body: JSON.stringify(body) }),
  unsubscribePush: (token: string, endpoint: string) =>
    call<void>(`/tickets/${token}/push`, { method: "DELETE", body: JSON.stringify({ endpoint }) }),
};

// TV boards. The TV holds a token that only says which queue to show; staff bind it from the
// console with the short code the TV displays.
export const displays = {
  start: () => call<Schemas["PairingResponse"]>("/displays", { method: "POST" }),
  current: (token: string) => call<DisplayState>("/displays/current", { headers: { "X-Display-Token": token } }),
  list: (code: string, auth: StaffAuth) => call<PairedDisplay[]>(`/queues/${code}/displays`, staffInit(auth)),
  pair: (code: string, auth: StaffAuth, pairingCode: string) =>
    call<PairedDisplay>(`/queues/${code}/displays`, {
      ...staffInit(auth),
      method: "POST",
      body: JSON.stringify({ pairingCode }),
    }),
  unpair: (code: string, auth: StaffAuth, id: string) =>
    call<void>(`/queues/${code}/displays/${id}`, { ...staffInit(auth), method: "DELETE" }),
};

// Accounts for owners and staff. The session lives in an HttpOnly cookie on the API, so the web
// never reads it; every POST here carries the CSRF token that session() hands out.
const withSession = { credentials: "include" } as const;

// Callers on one page (the header and the page itself) share a request that is still in flight:
// with no cookie yet, two parallel calls would start two sessions, and the CSRF token one caller
// holds would not match the cookie the other one left behind.
let pendingSession: Promise<Session> | undefined;
function session() {
  pendingSession ??= call<Session>("/auth/session", withSession).finally(() => {
    pendingSession = undefined;
  });
  return pendingSession;
}

export const auth = {
  session,
  requestLink: (csrfToken: string, email: string, locale: string) =>
    call<void>("/auth/magic-link", {
      ...withSession,
      method: "POST",
      csrfToken,
      body: JSON.stringify({ email, locale }),
    }),
  verifyLink: (csrfToken: string, token: string) =>
    call<Session>("/auth/magic-link/verify", {
      ...withSession,
      method: "POST",
      csrfToken,
      body: JSON.stringify({ token }),
    }),
  signOut: (csrfToken: string) => call<void>("/auth/sign-out", { ...withSession, method: "POST", csrfToken }),
  /** Google sign-in is a full-page trip through the API, which sends the browser back to /account. */
  googleUrl: `${API_URL}/oauth2/authorization/google`,
};

// The owner's business: organizations, locations and their queues. Every call needs the session.
const json = (csrfToken: string, method: string, body?: unknown): CallInit => ({
  ...withSession,
  method,
  csrfToken,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const places = {
  mine: () => call<Membership[]>("/me/organizations", withSession),
  organization: (id: string) => call<Organization>(`/me/organizations/${id}`, withSession),
  create: (csrf: string, body: { name: string; locationName?: string; timeZone?: string; language?: string }) =>
    call<Organization>("/me/organizations", json(csrf, "POST", body)),
  rename: (csrf: string, id: string, name: string) =>
    call<Organization>(`/me/organizations/${id}`, json(csrf, "PATCH", { name })),
  addLocation: (csrf: string, organizationId: string, body: { name: string; timeZone?: string; language?: string }) =>
    call<Location>(`/me/organizations/${organizationId}/locations`, json(csrf, "POST", body)),
  updateLocation: (csrf: string, id: string, body: { name?: string; timeZone?: string; language?: string }) =>
    call<Location>(`/me/locations/${id}`, json(csrf, "PATCH", body)),
  queues: (organizationId: string) => call<QueueSummary[]>(`/me/organizations/${organizationId}/queues`, withSession),
  /** One page of closed tickets, newest first. `before` is the close time of the last row on screen. */
  activity: (organizationId: string, filter: { queue?: string; status?: TicketStatus; before?: string } = {}) => {
    const params = new URLSearchParams(Object.entries(filter).filter(([, value]) => value));
    return call<ActivityItem[]>(
      `/me/organizations/${organizationId}/activity${params.size ? `?${params}` : ""}`,
      withSession,
    );
  },
  days: (organizationId: string, days = 7) =>
    call<DaySummary[]>(`/me/organizations/${organizationId}/days?days=${days}`, withSession),
  createQueue: (csrf: string, locationId: string, name: string, prefix?: string) =>
    call<QueueSummary>(`/me/locations/${locationId}/queues`, json(csrf, "POST", { name, prefix })),
  renameQueue: (csrf: string, code: string, name: string) =>
    call<void>(`/me/queues/${code}`, json(csrf, "PATCH", { name })),
  updateQueue: (csrf: string, code: string, body: { name?: string; desks?: string[] }) =>
    call<void>(`/me/queues/${code}`, json(csrf, "PATCH", body)),
  archiveQueue: (csrf: string, code: string) => call<void>(`/me/queues/${code}`, json(csrf, "DELETE")),
  claim: (csrf: string, code: string, staffKey: string, locationId: string) =>
    call<QueueSummary>("/me/queues/claim", json(csrf, "POST", { code, staffKey, locationId })),
  claimable: (csrf: string, queues: { code: string; staffKey: string }[]) =>
    call<Claimable[]>("/me/queues/claimable", json(csrf, "POST", { queues })),
};

export const team = {
  view: (organizationId: string) => call<Team>(`/me/organizations/${organizationId}/team`, withSession),
  invite: (csrf: string, organizationId: string, email: string, role: Role, locale: string) =>
    call<Invite>(`/me/organizations/${organizationId}/invites`, json(csrf, "POST", { email, role, locale })),
  revoke: (csrf: string, inviteId: string) => call<void>(`/me/invites/${inviteId}`, json(csrf, "DELETE")),
  changeRole: (csrf: string, organizationId: string, accountId: string, role: Role) =>
    call<void>(`/me/organizations/${organizationId}/members/${accountId}`, json(csrf, "PATCH", { role })),
  remove: (csrf: string, organizationId: string, accountId: string) =>
    call<void>(`/me/organizations/${organizationId}/members/${accountId}`, json(csrf, "DELETE")),
  /** The invite link's secret goes in the body, never in a URL. */
  preview: (csrf: string, token: string) => call<InvitePreview>("/invites/preview", json(csrf, "POST", { token })),
  accept: (csrf: string, token: string) =>
    call<Schemas["AcceptedInvite"]>("/invites/accept", json(csrf, "POST", { token })),
};

/** Who may grant which role: owners any, managers staff only. Mirrors Role.canGrant in the API. */
export const canGrant = (mine: Role, target: Role) => mine === "OWNER" || (mine === "MANAGER" && target === "STAFF");

export const analytics = {
  visit: (path: string, locale: string) => {
    try {
      void fetch(`${API_URL}/api/analytics/visit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, locale }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      // Ignore network/beacon failures silently.
    }
  },
};

export const admin = {
  overview: (days = 14, includeDemo = false) =>
    call<AdminOverview>(`/admin/overview?days=${days}&includeDemo=${includeDemo}`, withSession),
  pauseDemo: (csrf: string) => call<AdminDemoStatus>("/admin/demo/pause", json(csrf, "POST")),
  resumeDemo: (csrf: string) => call<AdminDemoStatus>("/admin/demo/resume", json(csrf, "POST")),
  resetDemo: (csrf: string) => call<AdminDemoStatus>("/admin/demo/reset", json(csrf, "POST")),
  queues: (filter = "all", q = "") => {
    const params = new URLSearchParams({ filter });
    if (q.trim()) params.set("q", q.trim());
    return call<AdminQueueItem[]>(`/admin/queues?${params}`, withSession);
  },
  queueStatus: (csrf: string, code: string, action: "open" | "pause" | "close") =>
    call<void>(`/admin/queues/${encodeURIComponent(code)}/${action}`, json(csrf, "POST")),
  updateQueue: (csrf: string, code: string, body: { name?: string; desks?: string[] }) =>
    call<void>(`/admin/queues/${encodeURIComponent(code)}`, json(csrf, "PATCH", body)),
  archiveQueue: (csrf: string, code: string) =>
    call<void>(`/admin/queues/${encodeURIComponent(code)}/archive`, json(csrf, "POST")),
  deleteQueue: (csrf: string, code: string) =>
    call<void>(`/admin/queues/${encodeURIComponent(code)}`, json(csrf, "DELETE")),
  organizations: (filter = "all", q = "") => {
    const params = new URLSearchParams({ filter });
    if (q.trim()) params.set("q", q.trim());
    return call<AdminOrgItem[]>(`/admin/organizations?${params}`, withSession);
  },
  organizationDetail: (id: string) =>
    call<AdminOrgDetail>(`/admin/organizations/${encodeURIComponent(id)}`, withSession),
  renameOrganization: (csrf: string, id: string, name: string) =>
    call<void>(`/admin/organizations/${encodeURIComponent(id)}`, json(csrf, "PATCH", { name })),
  deleteOrganization: (csrf: string, id: string) =>
    call<void>(`/admin/organizations/${encodeURIComponent(id)}`, json(csrf, "DELETE")),
  createLocation: (csrf: string, orgId: string, body: { name: string; timeZone?: string; language?: string }) =>
    call<AdminLocationItem>(`/admin/organizations/${encodeURIComponent(orgId)}/locations`, json(csrf, "POST", body)),
  updateLocation: (csrf: string, locationId: string, body: { name?: string; timeZone?: string; language?: string }) =>
    call<AdminLocationItem>(`/admin/locations/${encodeURIComponent(locationId)}`, json(csrf, "PATCH", body)),
  deleteLocation: (csrf: string, locationId: string) =>
    call<void>(`/admin/locations/${encodeURIComponent(locationId)}`, json(csrf, "DELETE")),
  createQueue: (csrf: string, locationId: string, body: { name: string; prefix?: string }) =>
    call<AdminCreatedQueue>(`/admin/locations/${encodeURIComponent(locationId)}/queues`, json(csrf, "POST", body)),
  addMember: (csrf: string, orgId: string, body: { email: string; role: Role }) =>
    call<AdminOrgMemberItem>(`/admin/organizations/${encodeURIComponent(orgId)}/members`, json(csrf, "POST", body)),
  updateMemberRole: (csrf: string, orgId: string, accountId: string, role: Role) =>
    call<void>(
      `/admin/organizations/${encodeURIComponent(orgId)}/members/${encodeURIComponent(accountId)}`,
      json(csrf, "PATCH", { role }),
    ),
  removeMember: (csrf: string, orgId: string, accountId: string) =>
    call<void>(
      `/admin/organizations/${encodeURIComponent(orgId)}/members/${encodeURIComponent(accountId)}`,
      json(csrf, "DELETE"),
    ),
  revokeInvite: (csrf: string, inviteId: string) =>
    call<void>(`/admin/invites/${encodeURIComponent(inviteId)}`, json(csrf, "DELETE")),
  accounts: (q = "") => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    const qs = params.toString();
    return call<AdminAccountItem[]>(`/admin/accounts${qs ? `?${qs}` : ""}`, withSession);
  },
  suspendAccount: (csrf: string, id: string) =>
    call<void>(`/admin/accounts/${encodeURIComponent(id)}/suspend`, json(csrf, "POST")),
  unsuspendAccount: (csrf: string, id: string) =>
    call<void>(`/admin/accounts/${encodeURIComponent(id)}/unsuspend`, json(csrf, "POST")),
  revokeSessions: (csrf: string, id: string) =>
    call<{ revoked: number }>(`/admin/accounts/${encodeURIComponent(id)}/revoke-sessions`, json(csrf, "POST")),
  audit: (type = "all", limit = 100) =>
    call<AuditEventView[]>(`/admin/audit?type=${encodeURIComponent(type)}&limit=${limit}`, withSession),
};
