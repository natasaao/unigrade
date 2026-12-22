"use client";

import { useEffect, useState } from "react";
import Button from "./ui/Button";
import Modal from "./ui/Modal";
import TextField from "./ui/TextField";
import { api, ApiClientError } from "@/lib/api";

type Props = { open: boolean; courseId: string; onClose: () => void; onSaved: () => void };

export default function AssignmentFormModal({ open, courseId, onClose, onSaved }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [maxPoints, setMaxPoints] = useState("100");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(""); setDescription(""); setDeadline(""); setMaxPoints("100"); setError(null);
    }
  }, [open]);

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      await api.post("/api/assignments", {
        courseId, title, description,
        deadline: new Date(deadline).toISOString(),
        maxPoints: Number(maxPoints),
      });
      onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Doslo je do greske");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Novi zadatak"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Odustani</Button>
        <Button loading={saving} onClick={submit} disabled={title.trim().length < 3 || !deadline || Number(maxPoints) < 1}>Kreiraj</Button>
      </>}>
      <div className="flex flex-col gap-3">
        <TextField label="Naslov" value={title} onChange={(e) => setTitle(e.target.value)} />
        <TextField multiline label="Opis zadatka" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Rok predaje" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          <TextField label="Maks. poena" type="number" min={1} max={1000} value={maxPoints} onChange={(e) => setMaxPoints(e.target.value)} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </Modal>
  );
}
