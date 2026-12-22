"use client";
import { Report } from "../dashboard";
import { useStudy } from "../study-shell";

export default function StatsPage() {
  const { p, s, go } = useStudy();
  return <Report p={p} s={s} go={go} />;
}
