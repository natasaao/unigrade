"use client";

import { useState } from "react";
import Button from "./ui/Button";
import TextField from "./ui/TextField";
import { api, ApiClientError } from "@/lib/api";
import { markFromPercent, percentOf } from "@/shared/grading";
import type { GradeDto } from "@/shared/types";

type Props = {
  submissionId: string;
  maxPoints: number;
  grade: GradeDto | null;
  onSaved: () => void;
};

// Forma za unos ocene: validacija poena i "live" prikaz procenta i ocene (5-10)
export default function GradeForm({ submissionId, maxPoints, grade, onSaved }: Props) {
  const [points, setPoints] = useState(grade ? String(grade.points) : "");
  const [comment, setComment] = useState(grade?.comment ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const n = Number(points);
  const valid = points !== "" && Number.isInteger(n) && n >= 0 && n <= maxPoints;
  const percent = valid ? percentOf(n, maxPoints) : null;

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api.put(`/api/submissions/${submissionId}/grade`, { points: n, comment });
      onSaved();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Doslo je do greske");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <TextField label={`Poeni (0 – ${maxPoints})`} type="number" min={0} max={maxPoints} value={points}
        onChange={(e) => setPoints(e.target.value)}
        error={points !== "" && !valid ? `Unesite ceo broj od 0 do ${maxPoints}` : undefined} />
      {percent !== null && (
        <p className="rounded-md bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
          {percent}% → ocena <b>{markFromPercent(percent)}</b>
        </p>
      )}
      <TextField multiline label="Komentar" value={comment} onChange={(e) => setComment(e.target.value)} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button loading={saving} disabled={!valid} onClick={save}>{grade ? "Azuriraj ocenu" : "Sacuvaj ocenu"}</Button>
    </div>
  );
}
