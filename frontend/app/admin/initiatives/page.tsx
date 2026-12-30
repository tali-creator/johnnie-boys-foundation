"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";
import { useAdminFetch } from "@/lib/admin-auth";

interface Initiative {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  status: "ACTIVE" | "FUNDRAISING" | "UPCOMING" | "COMPLETED";
  heroImage: string | null;
  order: number;
  createdAt: string;
}

export default function AdminInitiativesPage() {
  const fetcher = useAdminFetch();
  const router = useRouter();
  const [initiatives, setInitiatives] = useState<Initiative[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetcher("/api/initiatives")
      .then((r) => r.json())
      .then((data) => {
        setInitiatives(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete this initiative?")) return;
    const res = await fetcher(`/api/admin/initiatives/${id}`, { method: "DELETE" });
    if (res.ok) {
      setInitiatives(initiatives.filter((i) => i.id !== id));
    } else {
      alert("Failed to delete initiative.");
    }
  }

  const statusColors: Record<string, string> = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    FUNDRAISING: "bg-amber-100 text-amber-700",
    UPCOMING: "bg-blue-100 text-blue-700",
    COMPLETED: "bg-gray-100 text-gray-600",
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Initiatives</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage public initiative pages
          </p>
        </div>
        <button
          onClick={() => router.push("/admin/initiatives/new")}
          className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-foreground hover:bg-accent/90"
        >
          <Plus size={16} />
          New Initiative
        </button>
      </div>

      {/* Table */}
      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-medium">Name</th>
              <th className="px-4 py-3 text-left font-medium">Tagline</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Order</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                </td>
              </tr>
            ) : initiatives.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No initiatives yet
                </td>
              </tr>
            ) : (
              initiatives.map((init) => (
                <tr key={init.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{init.name}</td>
                  <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">{init.tagline}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${statusColors[init.status]}`}>
                      {init.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{init.order}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => router.push(`/admin/initiatives/${init.id}/edit`)}
                        className="rounded p-1 hover:bg-muted"
                        aria-label={`Edit ${init.name}`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => handleDelete(init.id)} className="rounded p-1 text-destructive hover:bg-destructive/10">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
