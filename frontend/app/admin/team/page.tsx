"use client";


import { useState, useEffect } from "react";
import { useAdminFetch } from "@/lib/admin-auth";
import { Plus, Pencil, Trash2, GripVertical, X } from "lucide-react";

// Mirrors the backend TeamMember model (backend/prisma/schema.prisma)
interface TeamMember {
  id: string;
  name: string;
  role: string;
  shortBio: string;
  fullBio: string;
  email: string;
  photoUrl: string | null;
  socialLinks: Record<string, string> | null;
  order: number;
  isActive: boolean;
}

async function describeError(res: Response): Promise<string> {
  const err = await res.json().catch(() => ({}));
  const details = Array.isArray(err.details)
    ? err.details.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`).join("; ")
    : "";
  return [err.error || `Request failed (${res.status})`, details].filter(Boolean).join(" — ");
}

export default function AdminTeamPage() {
  const fetcher = useAdminFetch();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetcher("/api/admin/team/all")
      .then((r) => r.json())
      .then((data) => setMembers(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (member: Partial<TeamMember>): Promise<string | null> => {
    const { id, ...body } = member;
    const method = id ? "PUT" : "POST";
    const url = id ? `/api/admin/team/${id}` : "/api/admin/team";
    const res = await fetcher(url, { method, body: JSON.stringify(body) });
    if (!res.ok) return describeError(res);
    {
      const saved = await res.json();
      setMembers((prev) => {
        const idx = prev.findIndex((m) => m.id === saved.id);
        return idx >= 0 ? prev.map((m) => (m.id === saved.id ? saved : m)) : [...prev, saved];
      });
      setShowForm(false);
      setEditing(null);
    }
    return null;
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this team member?")) return;
    const res = await fetcher(`/api/admin/team/${id}`, { method: "DELETE" });
    if (res.ok) setMembers((prev) => prev.filter((m) => m.id !== id));
    else alert(await describeError(res));
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold">Team Members</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage public team profiles</p>
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-accent-foreground transition hover:bg-accent/90"
        >
          <Plus size={16} /> Add Member
        </button>
      </div>

      {showForm && (
        <TeamForm
          key={editing?.id ?? "new"}
          member={editing}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); }}
        />
      )}

      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Photo</th>
              <th className="px-4 py-3 text-left font-semibold">Name</th>
              <th className="px-4 py-3 text-left font-semibold">Role</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
            ) : members.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">No team members yet</td></tr>
            ) : members.map((m) => (
              <tr key={m.id} className="border-t border-border">
                <td className="px-4 py-3">
                  <div className="h-10 w-10 overflow-hidden rounded-full bg-muted">
                    {m.photoUrl && <img src={m.photoUrl} alt={m.name} className="h-full w-full object-cover" />}
                  </div>
                </td>
                <td className="px-4 py-3 font-medium">
                  {m.name}
                  {!m.isActive && <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Hidden</span>}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{m.role}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => { setEditing(m); setShowForm(true); }} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><Pencil size={16} /></button>
                    <button onClick={() => handleDelete(m.id)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TeamForm({
  member,
  onSave,
  onCancel,
}: {
  member: TeamMember | null;
  onSave: (m: Partial<TeamMember>) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(member?.name || "");
  const [role, setRole] = useState(member?.role || "");
  const [email, setEmail] = useState(member?.email || "");
  const [shortBio, setShortBio] = useState(member?.shortBio || "");
  const [fullBio, setFullBio] = useState(member?.fullBio || "");
  const [photoUrl, setPhotoUrl] = useState(member?.photoUrl || "");
  const [order, setOrder] = useState(member?.order ?? 0);
  const [isActive, setIsActive] = useState(member?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const ic = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent";

  async function submit() {
    setSaving(true);
    setError("");
    try {
      const err = await onSave({
        id: member?.id,
        name,
        role,
        email,
        shortBio,
        fullBio,
        photoUrl: photoUrl.trim() || null,
        order,
        isActive,
      });
      if (err) setError(err);
    } catch {
      setError("Save failed. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mb-6 rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-lg font-bold">{member ? "Edit Member" : "Add Member"}</h2>
        <button onClick={onCancel} className="rounded p-1 text-muted-foreground hover:bg-muted"><X size={18} /></button>
      </div>
      <div className="flex flex-col gap-3">
        <input value={name} onChange={(e) => setName(e.target.value)} className={ic} placeholder="Full name *" />
        <input value={role} onChange={(e) => setRole(e.target.value)} className={ic} placeholder="Role (e.g. Executive Director) *" />
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={ic} placeholder="Email *" />
        <textarea value={shortBio} onChange={(e) => setShortBio(e.target.value)} rows={2} className={ic} placeholder="Short bio (min 10 characters) *" />
        <textarea value={fullBio} onChange={(e) => setFullBio(e.target.value)} rows={5} className={ic} placeholder="Full bio (min 20 characters) *" />
        <input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} className={ic} placeholder="Photo URL (https://...)" />
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            Order
            <input type="number" value={order} onChange={(e) => setOrder(parseInt(e.target.value) || 0)} className={`${ic} w-24`} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Show on public site
          </label>
        </div>
        {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{error}</p>}
        <button onClick={submit} disabled={saving} className="self-end rounded-lg bg-accent px-6 py-2 text-sm font-bold text-accent-foreground hover:bg-accent/90 disabled:opacity-50">
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
}
