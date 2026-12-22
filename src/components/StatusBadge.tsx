import Badge from "./ui/Badge";
import type { SubmissionStatus } from "@/shared/types";

const MAP: Record<SubmissionStatus, { label: string; tone: "blue" | "yellow" | "green" }> = {
  SUBMITTED: { label: "Predato", tone: "blue" },
  CHECKED: { label: "Provereno", tone: "yellow" },
  GRADED: { label: "Ocenjeno", tone: "green" },
};

export default function StatusBadge({ status }: { status: SubmissionStatus }) {
  const m = MAP[status];
  return <Badge tone={m.tone}>{m.label}</Badge>;
}
