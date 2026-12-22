"use client";

import { useEffect, useState } from "react";
import Button from "./ui/Button";
import Modal from "./ui/Modal";
import Select from "./ui/Select";
import TextField from "./ui/TextField";
import { api, ApiClientError } from "@/lib/api";
import type { CourseDto, UserDto } from "@/shared/types";

type Props = {
  open: boolean;
  isAdmin: boolean;
  course?: CourseDto | null; // ako je zadat - izmena, inace kreiranje
  onClose: () => void;
  onSaved: () => void;
};

export default function CourseFormModal({ open, isAdmin, course, onClose, onSaved }: Props) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [semester, setSemester] = useState("");
  const [professorId, setProfessorId] = useState("");
  const [professors, setProfessors] = useState<UserDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCode(course?.code ?? "");
    setName(course?.name ?? "");
    setDescription(course?.description ?? "");
    setSemester(course?.semester ?? "");
    setError(null);
    if (isAdmin) {
      api.get<{ users: UserDto[] }>("/api/users?role=PROFESOR").then((d) => {
        setProfessors(d.users);
        setProfessorId(course?.professor.id ?? d.users[0]?.id ?? "");
      }).catch(() => undefined);
    }
  }, [open, course, isAdmin]);

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      if (course) {
        await api.put(`/api/courses/${course.id}`, { code, name, description: description || null, semester: semester || null, professorId: isAdmin ? professorId : undefined });
      } else {
        await api.post("/api/courses", { code, name, description, semester, professorId: isAdmin ? professorId : undefined });
      }
      onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Doslo je do greske");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={course ? "Izmena predmeta" : "Novi predmet"}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Odustani</Button>
        <Button loading={saving} onClick={submit} disabled={code.trim().length < 2 || name.trim().length < 3}>Sacuvaj</Button>
      </>}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Sifra" value={code} onChange={(e) => setCode(e.target.value)} placeholder="npr. EP" />
          <TextField label="Semestar" value={semester} onChange={(e) => setSemester(e.target.value)} placeholder="npr. 5" />
        </div>
        <TextField label="Naziv" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField multiline label="Opis" value={description} onChange={(e) => setDescription(e.target.value)} />
        {isAdmin && (
          <Select label="Profesor" value={professorId} onChange={(e) => setProfessorId(e.target.value)}
            options={professors.map((p) => ({ value: p.id, label: p.name }))} />
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </Modal>
  );
}
