"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Upload,
  X,
  ArrowUp,
  ArrowDown,
  ImageIcon,
  Images,
  Type,
  AlignLeft,
  Quote,
  Minus,
} from "lucide-react";
import { useAdminFetch } from "@/lib/admin-auth";
import type { ContentBlock, ImageBlock, ImageGalleryBlock } from "@/types/blocks";

const ic =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent";

interface Initiative {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  status: "ACTIVE" | "FUNDRAISING" | "UPCOMING" | "COMPLETED";
  heroImage: string | null;
  stats: { label: string; value: string }[];
  content: ContentBlock[];
  partners: { name: string; logoUrl?: string | null }[];
  progressCurrent: number | null;
  progressGoal: number | null;
  progressLabel: string | null;
  order: number;
  createdAt: string;
}

const emptyInitiative = {
  slug: "",
  name: "",
  tagline: "",
  summary: "",
  status: "UPCOMING" as Initiative["status"],
  heroImage: "",
  stats: [] as { label: string; value: string }[],
  content: [] as ContentBlock[],
  partners: [] as { name: string; logoUrl?: string | null }[],
  progressCurrent: null as number | null,
  progressGoal: null as number | null,
  progressLabel: "" as string | null,
  order: 0,
};

// ─── Content Block Editor ─────────────────────────────────────────────────────

function BlockEditor({
  blocks,
  onChange,
  fetcher,
}: {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  fetcher: (path: string, options?: RequestInit) => Promise<Response>;
}) {
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [uploadingGalleryIdx, setUploadingGalleryIdx] = useState<number | null>(null);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  function update(index: number, patch: Partial<ContentBlock>) {
    const next = blocks.map((b, i) => (i === index ? { ...b, ...patch } : b));
    onChange(next as ContentBlock[]);
  }

  function remove(index: number) {
    onChange(blocks.filter((_, i) => i !== index));
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...blocks];
    const swap = index + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[index], next[swap]] = [next[swap], next[index]];
    onChange(next);
  }

  function addBlock(type: ContentBlock["type"]) {
    const defaults: Record<string, ContentBlock> = {
      heading: { type: "heading", level: 2, text: "New heading" },
      paragraph: { type: "paragraph", text: "Write your content here…" },
      image: { type: "image", src: "", alt: "", variant: "full" },
      "image-gallery": { type: "image-gallery", images: [], variant: "grid-3" },
      blockquote: { type: "blockquote", text: "Quote text", attribution: "" },
      divider: { type: "divider", style: "line" },
    };
    onChange([...blocks, defaults[type] ?? { type: "paragraph", text: "" }]);
  }

  async function uploadImage(file: File, onUrl: (url: string) => void, idx: number, isGallery = false) {
    if (isGallery) setUploadingGalleryIdx(idx);
    else setUploadingIdx(idx);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "jbf");
      const res = await fetcher("/api/admin/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const json = await res.json();
      onUrl(json.url);
    } finally {
      if (isGallery) setUploadingGalleryIdx(null);
      else setUploadingIdx(null);
    }
  }

  return (
    <div className="mt-6">
      <label className="mb-2 block text-sm font-medium">Content Blocks</label>

      {blocks.length === 0 && (
        <p className="mb-3 text-xs text-muted-foreground">No blocks yet. Add one below.</p>
      )}

      <div className="space-y-3">
        {blocks.map((block, i) => (
          <div
            key={i}
            className="rounded-xl border border-border bg-muted/30 p-4"
          >
            {/* Block header */}
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {block.type.replace("-", " ")}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  className="rounded p-1 hover:bg-muted disabled:opacity-30"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === blocks.length - 1}
                  className="rounded p-1 hover:bg-muted disabled:opacity-30"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="rounded p-1 text-destructive hover:bg-destructive/10"
                >
                  <X size={12} />
                </button>
              </div>
            </div>

            {/* Block fields */}
            {block.type === "heading" && (
              <div className="flex gap-2">
                <select
                  className={ic + " w-20 shrink-0"}
                  value={block.level}
                  onChange={(e) => update(i, { level: Number(e.target.value) as 1 | 2 | 3 })}
                >
                  <option value={1}>H1</option>
                  <option value={2}>H2</option>
                  <option value={3}>H3</option>
                </select>
                <input
                  className={ic}
                  value={block.text}
                  onChange={(e) => update(i, { text: e.target.value })}
                  placeholder="Heading text"
                />
              </div>
            )}

            {block.type === "paragraph" && (
              <textarea
                className={ic}
                rows={3}
                value={block.text}
                onChange={(e) => update(i, { text: e.target.value })}
                placeholder="Paragraph text"
              />
            )}

            {block.type === "blockquote" && (
              <div className="space-y-2">
                <textarea
                  className={ic}
                  rows={2}
                  value={block.text}
                  onChange={(e) => update(i, { text: e.target.value })}
                  placeholder="Quote text"
                />
                <input
                  className={ic}
                  value={block.attribution ?? ""}
                  onChange={(e) => update(i, { attribution: e.target.value })}
                  placeholder="Attribution (optional)"
                />
              </div>
            )}

            {block.type === "divider" && (
              <select
                className={ic + " w-40"}
                value={block.style ?? "line"}
                onChange={(e) => update(i, { style: e.target.value as "line" | "dots" | "gradient" })}
              >
                <option value="line">Line</option>
                <option value="dots">Dots</option>
                <option value="gradient">Gradient</option>
              </select>
            )}

            {block.type === "image" && (
              <div className="space-y-2">
                {/* Preview */}
                {block.src && (
                  <div className="relative h-36 w-full overflow-hidden rounded-lg border border-border bg-muted">
                    <Image
                      src={block.src}
                      alt={block.alt || "preview"}
                      fill
                      sizes="100vw"
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                )}
                {/* URL + Upload */}
                <div className="flex gap-2">
                  <input
                    className={ic + " flex-1"}
                    value={block.src}
                    onChange={(e) => update(i, { src: e.target.value })}
                    placeholder="Image URL or upload →"
                  />
                  <input
                    ref={(el) => { fileRefs.current[`img-${i}`] = el; }}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadImage(file, (url) => update(i, { src: url }), i);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRefs.current[`img-${i}`]?.click()}
                    disabled={uploadingIdx === i}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-muted px-3 py-2 text-xs font-medium hover:bg-muted/80 disabled:opacity-50"
                  >
                    {uploadingIdx === i ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                    Upload
                  </button>
                </div>
                <input
                  className={ic}
                  value={block.alt}
                  onChange={(e) => update(i, { alt: e.target.value })}
                  placeholder="Alt text (describe the image)"
                />
                <input
                  className={ic}
                  value={block.caption ?? ""}
                  onChange={(e) => update(i, { caption: e.target.value })}
                  placeholder="Caption (optional)"
                />
              </div>
            )}

            {block.type === "image-gallery" && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Layout:</span>
                  <select
                    className={ic + " w-32"}
                    value={block.variant ?? "grid-3"}
                    onChange={(e) => update(i, { variant: e.target.value as ImageGalleryBlock["variant"] })}
                  >
                    <option value="grid-2">2 columns</option>
                    <option value="grid-3">3 columns</option>
                    <option value="carousel">Carousel</option>
                  </select>
                </div>

                {/* Existing images */}
                {block.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {block.images.map((img, j) => (
                      <div key={j} className="relative group">
                        <div className="relative h-20 w-full overflow-hidden rounded-lg border border-border bg-muted">
                          <Image
                            src={img.src}
                            alt={img.alt}
                            fill
                            sizes="200px"
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                        <input
                          className={ic + " mt-1 text-xs"}
                          value={img.alt}
                          onChange={(e) => {
                            const imgs = [...block.images];
                            imgs[j] = { ...imgs[j], alt: e.target.value };
                            update(i, { images: imgs });
                          }}
                          placeholder="Alt text"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            update(i, { images: block.images.filter((_, k) => k !== j) });
                          }}
                          className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white hover:bg-black/80"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add image to gallery */}
                <div className="flex gap-2">
                  <input
                    ref={(el) => { fileRefs.current[`gallery-${i}`] = el; }}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      for (const file of files) {
                        await uploadImage(
                          file,
                          (url) => {
                            update(i, {
                              images: [
                                ...block.images,
                                { src: url, alt: file.name.replace(/\.[^.]+$/, "") },
                              ],
                            });
                          },
                          i,
                          true
                        );
                      }
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRefs.current[`gallery-${i}`]?.click()}
                    disabled={uploadingGalleryIdx === i}
                    className="flex items-center gap-2 rounded-lg border border-dashed border-border px-4 py-2 text-xs text-muted-foreground hover:border-accent hover:text-accent disabled:opacity-50"
                  >
                    {uploadingGalleryIdx === i ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Upload size={12} />
                    )}
                    {uploadingGalleryIdx === i ? "Uploading…" : "Add images to gallery"}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add block buttons */}
      <div className="mt-3 flex flex-wrap gap-2">
        {[
          { type: "heading" as const, icon: <Type size={12} />, label: "Heading" },
          { type: "paragraph" as const, icon: <AlignLeft size={12} />, label: "Paragraph" },
          { type: "image" as const, icon: <ImageIcon size={12} />, label: "Image" },
          { type: "image-gallery" as const, icon: <Images size={12} />, label: "Gallery" },
          { type: "blockquote" as const, icon: <Quote size={12} />, label: "Quote" },
          { type: "divider" as const, icon: <Minus size={12} />, label: "Divider" },
        ].map(({ type, icon, label }) => (
          <button
            key={type}
            type="button"
            onClick={() => addBlock(type)}
            className="flex items-center gap-1 rounded-lg border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-accent hover:text-accent"
          >
            {icon}
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminInitiativesPage() {
  const fetcher = useAdminFetch();
  const [initiatives, setInitiatives] = useState<Initiative[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Initiative | null>(null);
  const [form, setForm] = useState(emptyInitiative);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Stats helpers
  const [statLabel, setStatLabel] = useState("");
  const [statValue, setStatValue] = useState("");

  // Partner helpers
  const [partnerName, setPartnerName] = useState("");

  // Hero image upload
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleHeroImageUpload(file: File) {
    setUploading(true);
    setUploadError("");
    try {
      const data = new FormData();
      data.append("file", file);
      data.append("folder", "jbf");
      const res = await fetcher("/api/admin/upload", { method: "POST", body: data });
      if (!res.ok) throw new Error("Upload failed");
      const json = await res.json();
      setForm((prev) => ({ ...prev, heroImage: json.url }));
    } catch {
      setUploadError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  useEffect(() => {
    fetcher("/api/initiatives")
      .then((r) => r.json())
      .then((data) => {
        setInitiatives(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  function scrollToForm() {
    // The form renders above the table — bring it into view so clicking
    // "edit" on a row further down visibly does something.
    requestAnimationFrame(() =>
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyInitiative);
    setUploadError("");
    setSaveError("");
    setShowForm(true);
    scrollToForm();
  }

  async function openEdit(summary: Initiative) {
    // The list endpoint omits `content` (block data), so load the full record
    // first. Otherwise the editor shows no blocks and saving would wipe them.
    setLoadingEditId(summary.id);
    setSaveError("");
    let init: Initiative = summary;
    try {
      const res = await fetcher(`/api/initiatives/${encodeURIComponent(summary.slug)}`);
      if (!res.ok) throw new Error(`Failed to load initiative (${res.status})`);
      init = await res.json();
    } catch (e) {
      console.error(e);
      setLoadingEditId(null);
      alert("Could not load this initiative for editing. Please try again.");
      return;
    }
    setLoadingEditId(null);
    setEditing(init);
    setForm({
      slug: init.slug,
      name: init.name,
      tagline: init.tagline,
      summary: init.summary,
      status: init.status,
      heroImage: init.heroImage || "",
      stats: init.stats || [],
      content: (init.content as ContentBlock[]) || [],
      partners: init.partners || [],
      progressCurrent: init.progressCurrent,
      progressGoal: init.progressGoal,
      progressLabel: init.progressLabel || "",
      order: init.order,
    });
    setUploadError("");
    setShowForm(true);
    scrollToForm();
  }

  function addStat() {
    if (statLabel && statValue) {
      setForm({ ...form, stats: [...form.stats, { label: statLabel, value: statValue }] });
      setStatLabel("");
      setStatValue("");
    }
  }

  function removeStat(index: number) {
    setForm({ ...form, stats: form.stats.filter((_, i) => i !== index) });
  }

  function addPartner() {
    if (partnerName) {
      setForm({ ...form, partners: [...form.partners, { name: partnerName }] });
      setPartnerName("");
    }
  }

  function removePartner(index: number) {
    setForm({ ...form, partners: form.partners.filter((_, i) => i !== index) });
  }

  async function handleSave() {
    setSaving(true);
    setSaveError("");
    try {
      const body = {
        ...form,
        heroImage: form.heroImage || null,
        progressLabel: form.progressLabel || null,
      };

      const url = editing
        ? `/api/admin/initiatives/${editing.id}`
        : "/api/admin/initiatives";
      const method = editing ? "PUT" : "POST";

      const res = await fetcher(url, { method, body: JSON.stringify(body) });

      if (res.ok) {
        const saved = await res.json();
        if (editing) {
          setInitiatives(initiatives.map((i) => (i.id === saved.id ? saved : i)));
        } else {
          setInitiatives([...initiatives, saved]);
        }
        setShowForm(false);
        setEditing(null);
        setForm(emptyInitiative);
      } else {
        const err = await res.json().catch(() => ({}));
        const details = Array.isArray(err.details)
          ? err.details.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`).join("; ")
          : "";
        setSaveError([err.error || `Save failed (${res.status})`, details].filter(Boolean).join(" — "));
      }
    } catch (e) {
      console.error("Save failed:", e);
      setSaveError("Save failed. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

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
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Initiatives</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage public initiative pages
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-foreground hover:bg-accent/90"
        >
          <Plus size={16} />
          New Initiative
        </button>
      </div>

      {/* Create/Edit Form */}
      {showForm && (
        <div ref={formRef} className="mt-6 scroll-mt-6 rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">
              {editing ? "Edit Initiative" : "New Initiative"}
            </h2>
            <button
              onClick={() => { setShowForm(false); setEditing(null); }}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Name *</label>
              <input
                className={ic}
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm({
                    ...form,
                    name,
                    // Auto-fill slug only for new initiatives; never change an existing slug (it's the public URL)
                    slug: editing ? form.slug : form.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
                  });
                }}
                placeholder="e.g. BLOOM"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Slug *</label>
              <input
                className={ic}
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="e.g. bloom"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Tagline *</label>
              <input
                className={ic}
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="e.g. Upgrading Minds. Shaping Futures."
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Summary *</label>
              <textarea
                className={ic}
                rows={3}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Short description for index cards"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Status</label>
              <select
                className={ic}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Initiative["status"] })}
              >
                <option value="ACTIVE">Active</option>
                <option value="FUNDRAISING">Fundraising</option>
                <option value="UPCOMING">Upcoming</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Order</label>
              <input
                type="number"
                className={ic}
                value={form.order}
                onChange={(e) => setForm({ ...form, order: parseInt(e.target.value) || 0 })}
              />
            </div>

            {/* Hero Image */}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Hero Image</label>
              {form.heroImage && (
                <div className="relative mb-2 h-40 w-full overflow-hidden rounded-lg border border-border bg-muted">
                  <Image
                    src={form.heroImage}
                    alt="Hero preview"
                    fill
                    sizes="100vw"
                    className="object-cover"
                    unoptimized
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, heroImage: "" })}
                    className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <input
                  className={ic + " flex-1"}
                  value={form.heroImage}
                  onChange={(e) => setForm({ ...form, heroImage: e.target.value })}
                  placeholder="Paste a URL or upload an image →"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleHeroImageUpload(file);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex shrink-0 items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm font-medium hover:bg-muted/80 disabled:opacity-50"
                >
                  {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  {uploading ? "Uploading…" : "Upload"}
                </button>
              </div>
              {uploadError && <p className="mt-1 text-xs text-destructive">{uploadError}</p>}
            </div>
          </div>

          {/* Stats */}
          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium">Stats</label>
            {form.stats.length > 0 && (
              <div className="mb-3 space-y-2">
                {form.stats.map((stat, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-sm font-bold text-accent">{stat.value}</span>
                    <span className="text-sm text-muted-foreground">{stat.label}</span>
                    <button
                      onClick={() => removeStat(i)}
                      className="ml-auto text-destructive hover:underline text-xs"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input className={ic} value={statLabel} onChange={(e) => setStatLabel(e.target.value)} placeholder="Label (e.g. Students Reached)" />
              <input className={ic} value={statValue} onChange={(e) => setStatValue(e.target.value)} placeholder="Value (e.g. 2,867)" />
              <button onClick={addStat} className="shrink-0 rounded-lg bg-muted px-3 py-2 text-sm font-medium hover:bg-muted/80">Add</button>
            </div>
          </div>

          {/* Partners */}
          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium">Partners</label>
            {form.partners.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {form.partners.map((p, i) => (
                  <span key={i} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm">
                    {p.name}
                    <button onClick={() => removePartner(i)} className="ml-1 text-destructive hover:underline text-xs">×</button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input className={ic} value={partnerName} onChange={(e) => setPartnerName(e.target.value)} placeholder="Partner name" />
              <button onClick={addPartner} className="shrink-0 rounded-lg bg-muted px-3 py-2 text-sm font-medium hover:bg-muted/80">Add</button>
            </div>
          </div>

          {/* Progress (Fundraising only) */}
          {form.status === "FUNDRAISING" && (
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Progress Current</label>
                <input
                  type="number"
                  className={ic}
                  value={form.progressCurrent ?? ""}
                  onChange={(e) => setForm({ ...form, progressCurrent: e.target.value ? parseInt(e.target.value) : null })}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Progress Goal</label>
                <input
                  type="number"
                  className={ic}
                  value={form.progressGoal ?? ""}
                  onChange={(e) => setForm({ ...form, progressGoal: e.target.value ? parseInt(e.target.value) : null })}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Progress Label</label>
                <input
                  className={ic}
                  value={form.progressLabel ?? ""}
                  onChange={(e) => setForm({ ...form, progressLabel: e.target.value })}
                  placeholder="e.g. Raised so far"
                />
              </div>
            </div>
          )}

          {/* Content Block Editor */}
          <BlockEditor
            blocks={form.content}
            onChange={(blocks) => setForm((prev) => ({ ...prev, content: blocks }))}
            fetcher={fetcher}
          />

          {saveError && (
            <p className="mt-6 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              {saveError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => { setShowForm(false); setEditing(null); }}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !form.name || !form.slug || !form.tagline}
              className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              {editing ? "Update" : "Create"}
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-medium">Name</th>
              <th className="px-4 py-3 text-left font-medium">Tagline</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Blocks</th>
              <th className="px-4 py-3 text-left font-medium">Order</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                </td>
              </tr>
            ) : initiatives.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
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
                  <td className="px-4 py-3 text-muted-foreground">
                    {Array.isArray(init.content) ? init.content.length : 0} blocks
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{init.order}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(init)}
                        disabled={loadingEditId !== null}
                        className="rounded p-1 hover:bg-muted disabled:opacity-50"
                        aria-label={`Edit ${init.name}`}
                      >
                        {loadingEditId === init.id ? <Loader2 size={14} className="animate-spin" /> : <Pencil size={14} />}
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
