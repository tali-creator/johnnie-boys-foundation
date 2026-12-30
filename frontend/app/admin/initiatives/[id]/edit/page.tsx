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
        // First get the initiative by ID to get the slug
        const idRes = await fetcher(`/api/admin/initiatives/${resolvedParams.id}`);
        if (!idRes.ok) throw new Error("Failed to load initiative");
        const data = await idRes.json();
        
        // Then fetch by slug to get the full content
        const slugRes = await fetcher(`/api/initiatives/${data.slug}`);
        if (!slugRes.ok) throw new Error("Failed to load full initiative data");
        const fullData = await slugRes.json();

        setInitiative({
          slug: fullData.slug,
          name: fullData.name,
          tagline: fullData.tagline,
          summary: fullData.summary,
          status: fullData.status,
          heroImage: fullData.heroImage || "",
          stats: fullData.stats || [],
          content: fullData.content || [],
          partners: fullData.partners || [],
          progressCurrent: fullData.progressCurrent,
          progressGoal: fullData.progressGoal,
          progressLabel: fullData.progressLabel || "",
          order: fullData.order,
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
