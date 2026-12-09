"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { auth } from "@/lib/api";

// One session check per page load, shared by every header on the page. Sign-in and sign-out
// call sessionChanged() so the header follows.
let signedIn: Promise<boolean> | undefined;
const checkSignedIn = () =>
  (signedIn ??= auth.session().then(
    (s) => Boolean(s.account),
    () => false,
  ));
const SESSION_EVENT = "waitless:session";

export function sessionChanged() {
  signedIn = undefined;
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function AccountLink() {
  const t = useTranslations("auth");
  const [account, setAccount] = useState(false);

  useEffect(() => {
    let live = true;
    const check = () => checkSignedIn().then((v) => live && setAccount(v));
    check();
    window.addEventListener(SESSION_EVENT, check);
    return () => {
      live = false;
      window.removeEventListener(SESSION_EVENT, check);
    };
  }, []);

  return (
    <Link
      href={account ? "/account" : "/signin"}
      className="rounded-md text-sm font-medium text-fg-muted hover:text-fg"
    >
      {account ? t("headerAccount") : t("headerSignIn")}
    </Link>
  );
}
