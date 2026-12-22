import type { PlagiarismLevel, Role } from "./types";

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrator",
  PROFESOR: "Profesor",
  STUDENT: "Student",
};

export function percentOf(points: number, maxPoints: number): number {
  if (maxPoints <= 0) return 0;
  return Math.round((points / maxPoints) * 1000) / 10;
}

// Skala ocena: <51% = 5, 51-60 = 6, 61-70 = 7, 71-80 = 8, 81-90 = 9, 91-100 = 10
export function markFromPercent(percent: number): number {
  if (percent < 51) return 5;
  if (percent <= 60) return 6;
  if (percent <= 70) return 7;
  if (percent <= 80) return 8;
  if (percent <= 90) return 9;
  return 10;
}

export function plagiarismLevel(score: number): PlagiarismLevel {
  if (score < 15) return "LOW";
  if (score <= 40) return "MEDIUM";
  return "HIGH";
}

export const PLAGIARISM_LABELS: Record<PlagiarismLevel, string> = {
  LOW: "Nizak nivo podudaranja",
  MEDIUM: "Umeren nivo podudaranja",
  HIGH: "Visok nivo podudaranja",
};

export const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt"] as const;
export const MAX_UPLOAD_MB = 10;
