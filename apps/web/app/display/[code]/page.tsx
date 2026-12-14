"use client";

import { useParams } from "next/navigation";
import { Board } from "@/components/organisms/console/Board";

/** A TV opened on a queue's own link. TVs paired with a code use /display instead. */
export default function DisplayPage() {
  const { code } = useParams<{ code: string }>();
  return <Board code={code} />;
}
