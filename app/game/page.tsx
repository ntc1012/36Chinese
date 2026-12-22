"use client";
import dynamic from "next/dynamic";
import { useStudy } from "../study-shell";

const GameCenter = dynamic(() => import("../game-center"), {
  ssr: false,
  loading: () => <p>Đang mở Game Center…</p>,
});

export default function GamePage() {
  const { user } = useStudy();
  return <GameCenter account={user?.id ?? "guest"} />;
}
