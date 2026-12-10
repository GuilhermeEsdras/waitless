"use client";

import { useCallback, useEffect, useState } from "react";
import { auth, type Session } from "./api";

const SESSION_EVENT = "waitless:session";
const SIGNED_IN_HINT_KEY = "waitless:signed-in";

let cachedSession: Session | undefined;
let inflightSession: Promise<Session | undefined> | undefined;

function setSignedInHint(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(SIGNED_IN_HINT_KEY, "1");
    else localStorage.removeItem(SIGNED_IN_HINT_KEY);
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function hasSignedInHint(): boolean {
  try {
    return localStorage.getItem(SIGNED_IN_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

async function fetchSession(force = false): Promise<Session | undefined> {
  if (!force && cachedSession !== undefined) return cachedSession;
  inflightSession ??= auth
    .session()
    .then(
      (s) => {
        cachedSession = s;
        setSignedInHint(Boolean(s.account));
        return s;
      },
      () => undefined,
    )
    .finally(() => {
      inflightSession = undefined;
    });
  return inflightSession;
}

export function sessionChanged() {
  cachedSession = undefined;
  inflightSession = undefined;
  setSignedInHint(false);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_EVENT));
  }
}

export function useSession() {
  const [session, setSession] = useState<Session | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (force = false) => {
    setLoading(true);
    const next = await fetchSession(force);
    setSession(next);
    setLoading(false);
    return next;
  }, []);

  useEffect(() => {
    let live = true;
    fetchSession(false).then((next) => {
      if (!live) return;
      setSession(next);
      setLoading(false);
    });
    const onChanged = () => {
      fetchSession(true).then((next) => {
        if (!live) return;
        setSession(next);
        setLoading(false);
      });
    };
    window.addEventListener(SESSION_EVENT, onChanged);
    return () => {
      live = false;
      window.removeEventListener(SESSION_EVENT, onChanged);
    };
  }, []);

  return { session, loading, refresh: () => load(true) };
}
