"use client";

import { useCallback, useRef, useState } from "react";

/** Loads a snapshot and drops answers that arrive out of order, so the newest request always wins. */
export function useLatest<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();
  const counter = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++counter.current;
    try {
      const value = await load();
      if (id === counter.current) {
        setData(value);
        setError(undefined);
      }
    } catch (e) {
      if (id === counter.current) setError(e);
    }
  }, [load]);
  return { data, error, refresh, setData };
}
