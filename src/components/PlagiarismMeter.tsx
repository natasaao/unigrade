import { PLAGIARISM_LABELS, plagiarismLevel } from "@/shared/grading";

const COLORS = { LOW: "bg-green-500", MEDIUM: "bg-amber-500", HIGH: "bg-red-500" } as const;

// Traka sa procentom podudaranja; boja zavisi od nivoa (nizak / umeren / visok)
export default function PlagiarismMeter({ score, compact = false }: { score: number | null; compact?: boolean }) {
  if (score === null) return <span className="text-sm text-slate-400">Nije provereno</span>;
  const level = plagiarismLevel(score);
  return (
    <div className={compact ? "w-28" : "w-full"} title={PLAGIARISM_LABELS[level]}>
      <div className="flex items-center justify-between text-xs font-medium">
        <span>{score}%</span>
        {!compact && <span className="text-slate-500">{PLAGIARISM_LABELS[level]}</span>}
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full ${COLORS[level]}`} style={{ width: `${Math.min(100, score)}%` }} />
      </div>
    </div>
  );
}
