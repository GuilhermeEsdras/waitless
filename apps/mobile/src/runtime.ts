import * as secure from "expo-secure-store";
import { getLocales } from "expo-localization";
import { createApi, QueueError, type Storage } from "./queue.ts";
import en from "../generated/en.json";
import pt from "../generated/pt-BR.json";

export const t = getLocales()[0]?.languageCode === "pt" ? pt : en;
const origin = process.env.EXPO_PUBLIC_API_URL || "https://waitless-api.esdras.tech";
if (!origin.startsWith("https://") && !__DEV__) throw new Error("HTTPS required");
export const api = createApi(origin);
const slot = "waitless.session." + origin.replace(/[^a-zA-Z0-9.-]/g, "_");

export const store: Storage & { clear(): Promise<void> } = {
  async read() {
    const raw = await secure.getItemAsync(slot);
    return raw ? JSON.parse(raw) : null;
  },
  write: (session) => secure.setItemAsync(slot, JSON.stringify(session)),
  clear: () => secure.deleteItemAsync(slot),
};

export function message(error: unknown) {
  if (!(error instanceof QueueError)) return t.mobile.storage;
  return Object.hasOwn(t.errors, error.message) ? t.errors[error.message as keyof typeof t.errors] : t.errors.UNKNOWN;
}
