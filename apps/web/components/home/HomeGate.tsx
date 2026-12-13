"use client";

import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Header } from "@/components/Header";
import { DashboardSkeleton } from "@/components/Skeleton";
import { type ActivityItem, type Membership, type Organization, places, type QueueSummary } from "@/lib/api";
import { currentOrganization, myTickets, ticketCache } from "@/lib/storage";
import { useActiveTickets } from "@/lib/useActiveTickets";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import { hasSignedInHint, useSession } from "@/lib/useSession";
import { CustomerHome } from "./CustomerHome";
import { SignedInHome } from "./SignedInHome";

// Only a signed-in owner sees it, so the landing page does not carry its code.
const loadBusinessHome = () => import("./BusinessHome").then((m) => m.BusinessHome);
const BusinessHome = dynamic(loadBusinessHome, { loading: () => <HomeSkeleton /> });

function HomeSkeleton() {
  const tc = useTranslations("common");
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-5 pb-24">
        <DashboardSkeleton label={tc("loading")} />
      </main>
    </>
  );
}

type BusinessData = {
  memberships: Membership[];
  organization?: Organization;
  queues: QueueSummary[];
  activity: ActivityItem[];
};

/**
 * Shows a tailored home screen based on the visitor's real context:
 * - Signed in with a business: operational summary & quick queue links
 * - Signed in without a business: onboarding welcome & quick links
 * - Signed out with active tickets: customer line status & 1-tap return
 * - Signed out with no active tickets: the public marketing landing page
 */
export function HomeGate({ children }: { children: ReactNode }) {
  const { session, loading: sessionLoading } = useSession();
  const activeTickets = useActiveTickets();
  const [hasHints, setHasHints] = useState(false);
  const [business, setBusiness] = useState<BusinessData | undefined>(undefined);
  const [businessLoading, setBusinessLoading] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    setHasHints(hasSignedInHint() || myTickets.all().length > 0 || Boolean(ticketCache.latest()));
  }, []);

  const loadBusiness = useCallback(async (preferredId?: string) => {
    setBusinessLoading(true);
    void loadBusinessHome();
    try {
      const memberships = await places.mine();
      const orgId =
        memberships.find((m) => m.id === (preferredId ?? currentOrganization.get()))?.id ?? memberships[0]?.id;
      if (!orgId) {
        setBusiness({ memberships, queues: [], activity: [] });
        return;
      }
      currentOrganization.set(orgId);
      const [organization, queues, activity] = await Promise.all([
        places.organization(orgId),
        places.queues(orgId),
        places.activity(orgId).catch(() => [] as ActivityItem[]),
      ]);
      setBusiness({ memberships, organization, queues, activity });
    } catch {
      setBusiness(undefined);
    } finally {
      setBusinessLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.account) {
      void loadBusiness();
    } else if (!sessionLoading) {
      setBusiness(undefined);
    }
  }, [session?.account, sessionLoading, loadBusiness]);

  const businessId = business?.organization?.id;
  useLiveRefresh(async () => {
    if (!businessId) return;
    const [queues, activity] = await Promise.all([places.queues(businessId), places.activity(businessId)]).catch(
      () => [],
    );
    // The numbers on screen stay when a refresh fails; the next one tries again.
    if (!queues || !activity) return;
    setBusiness((current) => (current?.organization?.id === businessId ? { ...current, queues, activity } : current));
  }, Boolean(businessId));

  async function switchOrg(orgId: string) {
    setSwitching(true);
    try {
      await loadBusiness(orgId);
    } finally {
      setSwitching(false);
    }
  }

  // Keep the SSR marketing page visible while resolving when there is no hint of an active user/ticket.
  if (sessionLoading || (Boolean(session?.account) && !business && businessLoading)) {
    if (!hasHints && !session?.account) {
      return <>{children}</>;
    }
    return <HomeSkeleton />;
  }

  if (session?.account && business) {
    if (business.organization) {
      return (
        <BusinessHome
          email={session.account.email}
          isAdmin={session.account.admin}
          memberships={business.memberships}
          organization={business.organization}
          queues={business.queues}
          activity={business.activity}
          activeTickets={activeTickets}
          onSwitchOrg={switchOrg}
          switching={switching}
        />
      );
    }
    return <SignedInHome email={session.account.email} isAdmin={session.account.admin} activeTickets={activeTickets} />;
  }

  if (!session?.account && activeTickets.length > 0) {
    return <CustomerHome tickets={activeTickets} />;
  }

  return <>{children}</>;
}
