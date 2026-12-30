"use client";

import { use, useEffect, useState } from "react";
import { useAdminFetch } from "@/lib/admin-auth";
import InitiativeForm, { type InitiativeFormData } from "../../initiative-form";
import { Loader2 } from "lucide-react";

export default function EditInitiativePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const fetcher = useAdminFetch();
  const [loading, setLoading] = useState(true);
  const [initiative, setInitiative] = useState<InitiativeFormData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadInitiative() {
      try {
        // Use the admin endpoint that allows access to DRAFT initiatives
        const res = await fetcher(`/api/initiatives/admin/${resolvedParams.id}`);
        if (!res.ok) throw new Error("Failed to load initiative");
        const data = await res.json();

        setInitiative({
          slug: data.slug,
          name: data.name,
          tagline: data.tagline,
          summary: data.summary,
          status: data.status,
          heroImage: data.heroImage || "",
          stats: data.stats || [],
          content: data.content || [],
          partners: data.partners || [],
          progressCurrent: data.progressCurrent,
          progressGoal: data.progressGoal,
          progressLabel: data.progressLabel || "",
          order: data.order,
        });
        setLoading(false);
      } catch (e) {
        console.error("Failed to load initiative:", e);
        setError("Failed to load initiative. Please try again.");
        setLoading(false);
      }
    }

    loadInitiative();
  }, [resolvedParams.id]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (error || !initiative) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-destructive">{error || "Initiative not found"}</p>
          <a href="/admin/initiatives" className="mt-4 inline-block text-accent hover:underline">
            Back to Initiatives
          </a>
        </div>
      </div>
    );
  }

  return <InitiativeForm mode="edit" initialData={initiative} initiativeId={resolvedParams.id} />;
}
