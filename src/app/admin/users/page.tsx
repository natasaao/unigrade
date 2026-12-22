"use client";

import { useCallback, useEffect, useState } from "react";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import TextField from "@/components/ui/TextField";
import { api, ApiClientError, fmtDate } from "@/lib/api";
import { ROLE_LABELS } from "@/shared/grading";
import type { Role, UserDto } from "@/shared/types";

const ROLE_OPTIONS = (Object.keys(ROLE_LABELS) as Role[]).map((r) => ({ value: r, label: ROLE_LABELS[r] }));

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<UserDto[]>([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "PROFESOR" as Role, indexNumber: "" });
  const [formError, setFormError] = useState<string | null>(null);

  const [editTarget, setEditTarget] = useState<UserDto | null>(null);
  const [editRole, setEditRole] = useState<Role>("STUDENT");
  const [deleteTarget, setDeleteTarget] = useState<UserDto | null>(null);
  const [resetTarget, setResetTarget] = useState<UserDto | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.set("role", roleFilter);
      if (q.trim()) params.set("q", q.trim());
      const d = await api.get<{ users: UserDto[] }>(`/api/users?${params}`);
      setUsers(d.users);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Greska pri ucitavanju");
    }
  }, [roleFilter, q]);

  useEffect(() => {
    if (me?.role !== "ADMIN") return;
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load, me]);

  async function createUser() {
    setFormError(null);
    try {
      await api.post("/api/users", form);
      setCreateOpen(false);
      setForm({ name: "", email: "", role: "PROFESOR", indexNumber: "" });
      await load();
    } catch (e) {
      setFormError(e instanceof ApiClientError ? e.message : "Doslo je do greske");
    }
  }

  async function saveRole() {
    if (!editTarget) return;
    try {
      await api.patch(`/api/users/${editTarget.id}`, { role: editRole });
      setEditTarget(null);
      await load();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Izmena nije uspela");
      setEditTarget(null);
    }
  }

  async function resetPassword() {
    if (!resetTarget) return;
    try {
      await api.patch(`/api/users/${resetTarget.id}`, { resetPassword: true });
      setInfo(`Lozinka korisnika ${resetTarget.name} vracena je na genericku; mora je promeniti pri sledecoj prijavi.`);
      await load();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Reset lozinke nije uspeo");
    } finally {
      setResetTarget(null);
    }
  }

  async function removeUser() {
    if (!deleteTarget) return;
    try {
      await api.del(`/api/users/${deleteTarget.id}`);
      await load();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Brisanje nije uspelo");
    } finally {
      setDeleteTarget(null);
    }
  }

  return (
    <RequireRole roles={["ADMIN"]}>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Korisnici</h1>
          <Button onClick={() => setCreateOpen(true)}>+ Novi korisnik</Button>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <TextField label="Pretraga" placeholder="Ime ili e-mail…" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select label="Uloga" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
            options={[{ value: "", label: "Sve" }, ...ROLE_OPTIONS]} />
        </div>
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {info && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{info}</p>}

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600"><tr>
              <th className="px-4 py-2">Ime</th><th className="px-4 py-2">E-mail</th><th className="px-4 py-2">Uloga</th>
              <th className="px-4 py-2">Indeks</th><th className="px-4 py-2">Kreiran</th><th className="px-4 py-2" />
            </tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-slate-100">
                  <td className="px-4 py-2">{u.name} {u.mustChangePassword && <Badge tone="yellow">Ceka promenu lozinke</Badge>}</td><td className="px-4 py-2">{u.email}</td>
                  <td className="px-4 py-2"><Badge tone={u.role === "ADMIN" ? "red" : u.role === "PROFESOR" ? "indigo" : "gray"}>{ROLE_LABELS[u.role]}</Badge></td>
                  <td className="px-4 py-2">{u.indexNumber ?? "—"}</td><td className="px-4 py-2">{fmtDate(u.createdAt)}</td>
                  <td className="flex justify-end gap-2 px-4 py-2">
                    <Button variant="secondary" small onClick={() => { setEditTarget(u); setEditRole(u.role); }}>Uloga</Button>
                    <Button variant="secondary" small onClick={() => setResetTarget(u)}>Reset lozinke</Button>
                    <Button variant="danger" small disabled={u.id === me?.id} onClick={() => setDeleteTarget(u)}>Obrisi</Button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">Nema korisnika.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Novi korisnik"
        footer={<><Button variant="secondary" onClick={() => setCreateOpen(false)}>Odustani</Button><Button onClick={createUser}>Kreiraj</Button></>}>
        <div className="flex flex-col gap-3">
          <TextField label="Ime i prezime" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <TextField label="E-mail" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <p className="text-sm text-slate-500">Nalog se kreira sa generickom lozinkom; korisnik je menja pri prvoj prijavi.</p>
          <Select label="Uloga" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })} options={ROLE_OPTIONS} />
          {form.role === "STUDENT" && (
            <TextField label="Broj indeksa" placeholder="2022/0123" value={form.indexNumber} onChange={(e) => setForm({ ...form, indexNumber: e.target.value })} />
          )}
          {formError && <p className="text-sm text-red-600">{formError}</p>}
        </div>
      </Modal>

      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title={`Uloga: ${editTarget?.name ?? ""}`}
        footer={<><Button variant="secondary" onClick={() => setEditTarget(null)}>Odustani</Button><Button onClick={saveRole}>Sacuvaj</Button></>}>
        <Select label="Uloga" value={editRole} onChange={(e) => setEditRole(e.target.value as Role)} options={ROLE_OPTIONS} />
      </Modal>

      <ConfirmDialog open={!!resetTarget} title="Reset lozinke" confirmLabel="Resetuj"
        message={`Lozinka korisnika ${resetTarget?.name ?? ""} bice vracena na genericku i morace da se promeni pri sledecoj prijavi.`}
        onConfirm={resetPassword} onCancel={() => setResetTarget(null)} />

      <ConfirmDialog open={!!deleteTarget} title="Brisanje korisnika" confirmLabel="Obrisi"
        message={`Da li ste sigurni da zelite da obrisete korisnika ${deleteTarget?.name ?? ""}? Brisu se i njegovi radovi i ocene.`}
        onConfirm={removeUser} onCancel={() => setDeleteTarget(null)} />
    </RequireRole>
  );
}
