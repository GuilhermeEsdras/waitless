import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, TextInput, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { useQuery } from "@tanstack/react-query";
import { issueTicket, queueCode, type Receipt, type Session } from "../src/queue.ts";
import { api, store, t, message } from "../src/runtime";
import { useForeground } from "../src/live";
import { Button, Note, Pass, Screen, s, useTheme } from "../src/ui";
import { Scanner } from "../src/Scanner";
import { TicketScreen } from "../src/TicketScreen";

const DEMO = "DEMO42";

export default function Home() {
  const [session, setSession] = useState<Session | null>();
  const [readError, setReadError] = useState(false);
  const [code, setCode] = useState("");
  async function restore() {
    setReadError(false);
    try {
      const saved = await store.read();
      setSession(saved);
      if (saved && "key" in saved) setCode(saved.code);
    } catch {
      setReadError(true);
    }
  }
  useEffect(() => {
    void restore();
  }, []);
  if (session === undefined)
    return (
      <Screen>
        {readError ? (
          <>
            <Note error>{t.mobile.storage}</Note>
            <Button label={t.common.retry} onPress={restore} />
          </>
        ) : (
          <ActivityIndicator />
        )}
      </Screen>
    );
  if (session && "token" in session)
    return (
      <TicketScreen
        receipt={session}
        onDone={() => {
          setCode("");
          setSession(null);
        }}
      />
    );
  if (code) return <Preview code={code} onBack={() => setCode("")} onJoined={setSession} />;
  return <Entry onCode={setCode} />;
}

function Entry({ onCode }: { onCode: (code: string) => void }) {
  const c = useTheme();
  const [value, setValue] = useState("");
  const code = queueCode(value);
  return (
    <Screen>
      <Text accessibilityRole="header" style={[s.headline, { color: c.fg }]}>
        {t.mobile.heading}
      </Text>
      <Pass stub={<Button label={t.mobile.lookup} disabled={!code} onPress={() => code && onCode(code)} />}>
        <Text style={[s.action, { color: c.fg }]}>{t.common.queueCode}</Text>
        <TextInput
          accessibilityLabel={t.common.queueCode}
          style={[s.code, { color: c.fg, backgroundColor: c.bg, borderColor: c.fgMuted, borderRadius: c.corner }]}
          placeholder="ABC234"
          placeholderTextColor={c.fgMuted}
          value={value}
          onChangeText={(v) => setValue(v.toUpperCase().trim())}
          maxLength={6}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={() => code && onCode(code)}
        />
        <Note error={value.length === 6 && !code}>
          {value.length === 6 && !code ? t.errors.QUEUE_NOT_FOUND : t.mobile.hint}
        </Note>
      </Pass>
      <Scanner onCode={onCode} />
      <View style={{ flex: 1 }} />
      <Button label={t.mobile.demo} onPress={() => onCode(DEMO)} quiet />
    </Screen>
  );
}

function Preview({ code, onBack, onJoined }: { code: string; onBack: () => void; onJoined: (r: Receipt) => void }) {
  const c = useTheme();
  const active = useForeground();
  const {
    data: board,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["board", code],
    queryFn: () => api.board(code),
    enabled: active,
    refetchInterval: active ? 15000 : false,
  });
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function join() {
    if (lock.current || board?.status !== "OPEN") return;
    lock.current = true;
    setBusy(true);
    setFailure("");
    try {
      onJoined(await issueTicket(api, store, code, randomUUID()));
    } catch (e) {
      setFailure(message(e));
      void refetch();
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <Screen>
      <Note>
        {code === DEMO ? t.mobile.demoLabel : t.ticket.queue} · {code}
      </Note>
      <Text style={[s.headline, { color: c.fg }]}>{board?.name || t.join.title}</Text>
      {board && (
        <Pass
          stub={
            <Button
              label={busy ? t.join.taking : t.join.take}
              disabled={board.status !== "OPEN" || busy || !!error}
              onPress={join}
            />
          }
        >
          {board.status !== "OPEN" ? (
            <Note>{t.join.closed}</Note>
          ) : board.waiting.length === 0 ? (
            <Note>{t.mobile.empty}</Note>
          ) : (
            <View style={s.row}>
              <Note>{t.mobile.waiting}</Note>
              <Text style={[s.title, { color: c.fg }]}>{board.waiting.length}</Text>
            </View>
          )}
        </Pass>
      )}
      {isFetching && !board && <ActivityIndicator color={c.accent} />}
      {!!error && <Note error>{message(error)}</Note>}
      {!!failure && <Note error>{failure}</Note>}
      {(error || board?.status !== "OPEN") && !isFetching && (
        <Button label={t.mobile.refresh} onPress={() => void refetch()} />
      )}
      <Button label={t.mobile.back} quiet disabled={busy} onPress={onBack} />
    </Screen>
  );
}
