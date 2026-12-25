import { useEffect, useCallback, useRef, useState } from "react";
import { Alert, Text, View, Vibration } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { isActive, waitMinutes, type Receipt } from "./queue.ts";
import { api, store, t, message } from "./runtime";
import { useForeground, useLive } from "./live";
import { Button, Note, Pass, Screen, s, useTheme } from "./ui";

export function TicketScreen({ receipt, onDone }: { receipt: Receipt; onDone: () => void }) {
  const c = useTheme();
  const active = useForeground();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const {
    data: ticket,
    error,
    refetch,
    dataUpdatedAt,
  } = useQuery({
    queryKey: ["ticket", receipt.queueCode, receipt.number],
    queryFn: () => api.ticket(receipt.token),
    enabled: active,
    retry: (count, e) => e.message !== "TICKET_NOT_FOUND" && count < 1,
    refetchInterval: (q) =>
      active && q.state.error?.message !== "TICKET_NOT_FOUND" && (!q.state.data || isActive(q.state.data.status))
        ? 15000
        : false,
  });
  const missing = error?.message === "TICKET_NOT_FOUND";
  const ended = missing || (!!ticket && !isActive(ticket.status));
  const refresh = useCallback(() => {
    void refetch({ cancelRefetch: false });
  }, [refetch]);
  const live = useLive(active && !ended ? ticket?.queueId : undefined, refresh);
  const called = !error && ticket?.status === "CALLED";
  const lastCall = useRef<string | null>(null);
  useEffect(() => {
    if (!called || !active) return;
    const call = ticket?.calledAt ?? receipt.number;
    if (lastCall.current !== call) {
      Vibration.vibrate([0, 300, 120, 300]);
      lastCall.current = call;
    }
  }, [active, called, ticket?.calledAt, receipt.number]);

  async function finish(leave: boolean) {
    if (busy) return;
    setBusy(true);
    setFailure("");
    try {
      if (leave) await api.leave(receipt.token);
      await store.clear();
      onDone();
    } catch (e) {
      setFailure(message(e));
      refresh();
    } finally {
      setBusy(false);
    }
  }

  function confirm() {
    Alert.alert(t.ticket.leaveTitle, t.ticket.leaveBody, [
      { text: t.ticket.stay, style: "cancel" },
      { text: t.ticket.leave, style: "destructive", onPress: () => void finish(true) },
    ]);
  }

  function status() {
    if (missing) return <Note>{t.errors.TICKET_NOT_FOUND}</Note>;
    if (error) return <Note error>{message(error)}</Note>;
    if (!ticket) return <Note>{t.mobile.checking}</Note>;
    let description: string;
    switch (ticket.status) {
      case "CALLED":
        description = ticket.desk ? t.ticket.calledBody.replace("{desk}", ticket.desk) : t.ticket.calledBodyNoDesk;
        break;
      case "SERVED":
        description = t.ticket.served;
        break;
      case "NO_SHOW":
        description = t.ticket.noShow;
        break;
      case "CANCELLED":
        description = t.ticket.cancelled;
        break;
      case "WAITING": {
        const minutes = waitMinutes(ticket.ahead, ticket.averageServiceSeconds);
        return (
          <>
            <Text style={[s.title, { color: c.fg }]} accessibilityLiveRegion="polite">
              {ticket.ahead === 0 ? t.ticket.next : ticket.ahead + " " + t.ticket.aheadLabel}
            </Text>
            {ticket.queueStatus === "PAUSED" ? (
              <Note>{t.ticket.paused}</Note>
            ) : ticket.queueStatus === "CLOSED" ? (
              <Note>{t.mobile.queueClosed}</Note>
            ) : (
              !!minutes && <Note>{t.ticket.estimatedWait.replace("{minutes}", String(minutes))}</Note>
            )}
            <Note>{t.mobile.updates}</Note>
          </>
        );
      }
    }
    return (
      <Text style={[s.title, { color: c.fg }]} accessibilityLiveRegion="assertive">
        {description}
      </Text>
    );
  }

  return (
    <Screen called={called}>
      <Text accessibilityRole="header" style={[s.headline, { color: called ? c.white : c.fg }]}>
        {called ? t.ticket.calledTitle : t.ticket.yourTicket}
      </Text>
      <Pass called={called} stub={status()}>
        <View style={s.row}>
          <Note>{ticket?.queueName || receipt.queueCode}</Note>
          {live && !error && <Text style={{ color: c.accent, fontWeight: "700" }}>{t.common.live}</Text>}
        </View>
        <Text style={[s.number, { color: c.accent }]} numberOfLines={1} adjustsFontSizeToFit>
          {receipt.number}
        </Text>
      </Pass>
      {!!failure && <Note error>{failure}</Note>}
      {ended ? (
        <Button label={t.mobile.home} disabled={busy} onPress={() => void finish(false)} />
      ) : (
        <>
          {!called && !!dataUpdatedAt && (
            <Note>{t.mobile.asOf.replace("{time}", new Date(dataUpdatedAt).toLocaleTimeString())}</Note>
          )}
          {!called && <Button label={t.mobile.refresh} quiet onPress={refresh} />}
          {ticket?.status === "WAITING" && !error && (
            <Button
              quiet
              destructive
              label={busy ? t.ticket.leaving : t.ticket.leave}
              disabled={busy}
              onPress={confirm}
            />
          )}
        </>
      )}
    </Screen>
  );
}
