"use client";

import { useEffect, useState } from "react";
import Badge from "./ui/Badge";

function format(ms: number) {
  const totalMin = Math.floor(ms / 60000);
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  return d > 0 ? `${d}d ${h}h ${m}min` : `${h}h ${m}min`;
}

// Odbrojavanje do roka predaje (useEffect + setInterval sa cleanup funkcijom)
export default function Countdown({ deadline }: { deadline: string }) {
  const target = new Date(deadline).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  if (now === null) return null;
  const left = target - now;
  if (left <= 0) return <Badge tone="red">Rok je istekao</Badge>;
  const tone = left < 24 * 3600 * 1000 ? "yellow" : "green";
  return <Badge tone={tone}>Preostalo: {format(left)}</Badge>;
}
