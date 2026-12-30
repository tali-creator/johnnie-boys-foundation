"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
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
  ArrowLeft,
  FileText,
} from "lucide-react";
import { useAdminFetch } from "@/lib/admin-auth";
import type { ContentBlock, ImageBlock, ImageGalleryBlock } from "@/types/blocks";
import { useToast } from "@/hooks/use-toast";
import { ToastContainer } from "@/components/toast";

const ic =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent";

export interface InitiativeFormData {
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  status: "DRAFT" | "ACTIVE" | "FUNDRAISING" | "UPCOMING" | "COMPLETED";
  heroImage: string;
  stats: { label: string; value: string }[];
  content: ContentBlock[];
  partners: { name: string; logoUrl?: string | null }[];
  progressCurrent: number | null;
  progressGoal: number | null;
  progressLabel: string | null;
  order: number;
}

interface InitiativeFormProps {
  initialData?: InitiativeFormData;
  initiativeId?: string;
  mode: "create" | "edit";
}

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
      "image-text-layout": { 
        type: "image-text-layout", 
        imageSrc: "", 
        imageAlt: "", 
        imagePosition: "left",
        text: "Write your text here. The text will flow around the image when positioned left or right.",
        imageWidth: "300px"
      },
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

            {block.type === "image-text-layout" && (
              <div className="space-y-3">
                {/* Image Position Controls */}
                <div>
                  <label className="mb-2 block text-xs font-medium text-muted-foreground">
                    Image Position
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {["left", "right", "above", "below"].map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => update(i, { imagePosition: pos as "left" | "right" | "above" | "below" })}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-colors ${
                          block.imagePosition === pos
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border bg-background hover:border-accent/50"
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Image Upload/URL */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Image
                  </label>
                  {block.imageSrc && (
                    <div className="relative mb-2 h-32 w-full overflow-hidden rounded-lg border border-border bg-muted">
                      <Image
                        src={block.imageSrc}
                        alt={block.imageAlt || "preview"}
                        fill
                        sizes="100vw"
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      className={ic + " flex-1"}
                      value={block.imageSrc}
                      onChange={(e) => update(i, { imageSrc: e.target.value })}
                      placeholder="Image URL or upload →"
                    />
                    <input
                      ref={(el) => { fileRefs.current[`img-text-${i}`] = el; }}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadImage(file, (url) => update(i, { imageSrc: url }), i);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileRefs.current[`img-text-${i}`]?.click()}
                      disabled={uploadingIdx === i}
                      className="flex shrink-0 items-center gap-1 rounded-lg bg-muted px-3 py-2 text-xs font-medium hover:bg-muted/80 disabled:opacity-50"
                    >
                      {uploadingIdx === i ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                      Upload
                    </button>
                  </div>
                </div>

                {/* Alt Text */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Alt Text
                  </label>
                  <input
                    className={ic}
                    value={block.imageAlt}
                    onChange={(e) => update(i, { imageAlt: e.target.value })}
                    placeholder="Describe the image"
                  />
                </div>

                {/* Image Width (for left/right positions) */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Image Width (for left/right position)
                  </label>
                  <input
                    className={ic}
                    value={block.imageWidth || "300px"}
                    onChange={(e) => update(i, { imageWidth: e.target.value })}
                    placeholder="e.g., 300px, 40%, 20rem"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Use px, %, rem, or any valid CSS width
                  </p>
                </div>

                {/* Text Content */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Text Content
                  </label>
                  <textarea
                    className={ic}
                    rows={6}
                    value={block.text}
                    onChange={(e) => update(i, { text: e.target.value })}
                    placeholder="Enter your text content here. The text will flow around the image when positioned left or right."
                  />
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
          { type: "image-text-layout" as const, icon: <FileText size={12} />, label: "Image + Text" },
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

// ─── Main Form Component ──────────────────────────────────────────────────────

export default function InitiativeForm({ initialData, initiativeId, mode }: InitiativeFormProps) {
  const router = useRouter();
  const fetcher = useAdminFetch();
  const toast = useToast();

  const emptyForm: InitiativeFormData = {
    slug: "",
    name: "",
    tagline: "",
    summary: "",
    status: "DRAFT",
    heroImage: "",
    stats: [],
    content: [],
    partners: [],
    progressCurrent: null,
    progressGoal: null,
    progressLabel: "",
    order: 0,
  };

  const [form, setForm] = useState<InitiativeFormData>(initialData || emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [autoSaving, setAutoSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [draftId, setDraftId] = useState<string | null>(initiativeId || null);

  // Stats helpers
  const [statLabel, setStatLabel] = useState("");
  const [statValue, setStatValue] = useState("");

  // Partner helpers
  const [partnerName, setPartnerName] = useState("");

  // Hero image upload
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // localStorage key for drafts
  const DRAFT_KEY = `initiative-draft-${mode === "edit" ? initiativeId : "new"}`;

  // Load draft from localStorage on mount
  useEffect(() => {
    if (mode === "create" && !initialData) {
      const savedDraft = localStorage.getItem(DRAFT_KEY);
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          if (window.confirm("Found an unsaved draft. Would you like to restore it?")) {
            setForm(parsed.data);
            setDraftId(parsed.draftId);
            setLastSaved(parsed.timestamp ? new Date(parsed.timestamp) : null);
          } else {
            localStorage.removeItem(DRAFT_KEY);
          }
        } catch (e) {
          console.error("Failed to parse draft:", e);
          localStorage.removeItem(DRAFT_KEY);
        }
      }
    }
  }, [mode, initialData, DRAFT_KEY]);

  // Auto-save to localStorage every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (form.name || form.tagline || form.summary) {
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            data: form,
            draftId,
            timestamp: new Date().toISOString(),
          })
        );
        setLastSaved(new Date());
      }
    }, 10000); // 10 seconds

    return () => clearInterval(interval);
  }, [form, draftId, DRAFT_KEY]);

  // Auto-save to database every 30 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      if ((form.name || form.tagline) && !saving && !autoSaving) {
        await saveDraftToDatabase();
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [form, saving, autoSaving]);

  async function saveDraftToDatabase() {
    setAutoSaving(true);
    try {
      const body = {
        ...form,
        status: "DRAFT" as const,
        heroImage: form.heroImage || null,
        progressLabel: form.progressLabel || null,
      };

      const url = draftId ? `/api/admin/initiatives/${draftId}` : "/api/admin/initiatives";
      const method = draftId ? "PUT" : "POST";

      const res = await fetcher(url, { method, body: JSON.stringify(body) });

      if (res.ok) {
        const data = await res.json();
        if (!draftId && data.id) {
          setDraftId(data.id);
        }
        setLastSaved(new Date());
      }
    } catch (e) {
      console.error("Auto-save failed:", e);
      // Silent fail for auto-save, don't show toast
    } finally {
      setAutoSaving(false);
    }
  }

  function validateForm(): string[] {
    const errors: string[] = [];
    
    // Required fields
    if (!form.name.trim()) errors.push("Initiative name is required");
    if (!form.slug.trim()) errors.push("Slug is required");
    if (!form.tagline.trim()) errors.push("Tagline is required");
    if (!form.summary.trim()) errors.push("Summary is required");
    
    // Slug format validation
    if (form.slug && !/^[a-z0-9-]+$/.test(form.slug)) {
      errors.push("Slug can only contain lowercase letters, numbers, and hyphens");
    }
    
    // Hero image validation (warning only if missing)
    if (!form.heroImage.trim()) {
      errors.push("Hero image is recommended but not required");
    }
    
    // Fundraising validation
    if (form.status === "FUNDRAISING") {
      if (!form.progressGoal || form.progressGoal <= 0) {
        errors.push("Fundraising initiatives must have a progress goal greater than 0");
      }
      if (form.progressCurrent !== null && form.progressCurrent < 0) {
        errors.push("Progress current cannot be negative");
      }
    }
    
    // Content validation
    form.content.forEach((block, i) => {
      if (block.type === "heading" && !block.text.trim()) {
        errors.push(`Content block ${i + 1}: Heading text is empty`);
      }
      if (block.type === "paragraph" && !block.text.trim()) {
        errors.push(`Content block ${i + 1}: Paragraph text is empty`);
      }
      if (block.type === "image" && !block.src.trim()) {
        errors.push(`Content block ${i + 1}: Image source is missing`);
      }
      if (block.type === "image" && !block.alt.trim()) {
        errors.push(`Content block ${i + 1}: Image alt text is required for accessibility`);
      }
      if (block.type === "image-gallery" && block.images.length === 0) {
        errors.push(`Content block ${i + 1}: Gallery has no images`);
      }
      if (block.type === "image-gallery") {
        block.images.forEach((img, j) => {
          if (!img.alt.trim()) {
            errors.push(`Content block ${i + 1}, Image ${j + 1}: Alt text is required for accessibility`);
          }
        });
      }
      if (block.type === "image-text-layout" && !block.imageSrc.trim()) {
        errors.push(`Content block ${i + 1}: Image source is missing`);
      }
      if (block.type === "image-text-layout" && !block.imageAlt.trim()) {
        errors.push(`Content block ${i + 1}: Image alt text is required for accessibility`);
      }
      if (block.type === "image-text-layout" && !block.text.trim()) {
        errors.push(`Content block ${i + 1}: Text content is empty`);
      }
      if (block.type === "blockquote" && !block.text.trim()) {
        errors.push(`Content block ${i + 1}: Quote text is empty`);
      }
    });
    
    return errors;
  }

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
      toast.success("Image uploaded successfully!", 3000);
    } catch {
      const errorMsg = "Upload failed. Please try again.";
      setUploadError(errorMsg);
      toast.error(errorMsg, 5000);
    } finally {
      setUploading(false);
    }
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
    // Validate form first
    const errors = validateForm();
    
    // Show validation errors
    if (errors.length > 0) {
      errors.forEach(error => {
        toast.error(error, 7000);
      });
      return;
    }
    
    setSaving(true);
    setSaveError("");
    try {
      const body = {
        ...form,
        heroImage: form.heroImage || null,
        progressLabel: form.progressLabel || null,
      };

      const url = (mode === "edit" && initiativeId)
        ? `/api/admin/initiatives/${initiativeId}`
        : (draftId ? `/api/admin/initiatives/${draftId}` : "/api/admin/initiatives");
      const method = (mode === "edit" || draftId) ? "PUT" : "POST";

      const res = await fetcher(url, { method, body: JSON.stringify(body) });

      if (res.ok) {
        // Clear localStorage draft on successful save
        localStorage.removeItem(DRAFT_KEY);
        
        // Show success message
        toast.success(
          mode === "edit" 
            ? "Initiative updated successfully!" 
            : "Initiative published successfully!",
          3000
        );
        
        // Navigate after short delay to show success message
        setTimeout(() => {
          router.push("/admin/initiatives");
        }, 1000);
      } else {
        const err = await res.json().catch(() => ({}));
        const details = Array.isArray(err.details)
          ? err.details.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`).join("; ")
          : "";
        const errorMsg = [err.error || `Save failed (${res.status})`, details].filter(Boolean).join(" — ");
        setSaveError(errorMsg);
        toast.error(errorMsg, 8000);
      }
    } catch (e) {
      console.error("Save failed:", e);
      const errorMsg = "Save failed. Check your connection and try again.";
      setSaveError(errorMsg);
      toast.error(errorMsg, 8000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Toast Container */}
      <ToastContainer toasts={toast.toasts} onClose={toast.closeToast} />
      
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/admin/initiatives")}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft size={16} />
              Back to Initiatives
            </button>
            
            {/* Auto-save indicator */}
            {autoSaving && (
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 size={12} className="animate-spin" />
                Saving draft...
              </span>
            )}
            {lastSaved && !autoSaving && (
              <span className="text-xs text-muted-foreground">
                Last saved: {lastSaved.toLocaleTimeString()}
              </span>
            )}
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={() => router.push("/admin/initiatives")}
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
              {mode === "edit" ? "Update" : "Publish"}
            </button>
          </div>
        </div>

        <h1 className="mb-8 text-3xl font-bold">
          {mode === "edit" ? "Edit Initiative" : "New Initiative"}
        </h1>

        {/* Two Column Layout: Preview (left, 2 parts) and Form (right, 1 part) */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Preview - Left Side (2/3 width) */}
          <div className="lg:col-span-2">
            <div className="sticky top-8">
              <div className="rounded-xl border border-border bg-white p-6">
                <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  Preview
                </h2>
                
                {/* Hero Image */}
                {form.heroImage && (
                  <div className="relative mb-4 h-48 w-full overflow-hidden rounded-lg">
                    <Image
                      src={form.heroImage}
                      alt={form.name || "Preview"}
                      fill
                      sizes="400px"
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                )}
                
                {/* Initiative Content */}
                <div className="space-y-4">
                  {form.status && (
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                      form.status === "DRAFT" ? "bg-gray-100 text-gray-500" :
                      form.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" :
                      form.status === "FUNDRAISING" ? "bg-amber-100 text-amber-700" :
                      form.status === "UPCOMING" ? "bg-blue-100 text-blue-700" :
                      "bg-gray-100 text-gray-600"
                    }`}>
                      {form.status}
                    </span>
                  )}
                  
                  {form.name && (
                    <h1 className="font-serif text-2xl font-bold">{form.name}</h1>
                  )}
                  
                  {form.tagline && (
                    <p className="text-lg font-medium text-accent">{form.tagline}</p>
                  )}
                  
                  {form.summary && (
                    <p className="text-sm text-muted-foreground">{form.summary}</p>
                  )}
                  
                  {/* Stats */}
                  {form.stats.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
                      {form.stats.map((stat, i) => (
                        <div key={i} className="text-center">
                          <div className="text-xl font-bold text-accent">{stat.value}</div>
                          <div className="text-xs text-muted-foreground">{stat.label}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Progress Bar (for fundraising) */}
                  {form.status === "FUNDRAISING" && form.progressGoal && (
                    <div className="border-t border-border pt-4">
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="font-medium">{form.progressLabel || "Progress"}</span>
                        <span className="text-muted-foreground">
                          {form.progressCurrent || 0} / {form.progressGoal}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-accent transition-all"
                          style={{
                            width: `${Math.min(100, ((form.progressCurrent || 0) / form.progressGoal) * 100)}%`
                          }}
                        />
                      </div>
                    </div>
                  )}
                  
                  {/* Partners */}
                  {form.partners.length > 0 && (
                    <div className="border-t border-border pt-4">
                      <div className="mb-2 text-xs font-bold uppercase text-muted-foreground">
                        Partners
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {form.partners.map((p, i) => (
                          <span key={i} className="rounded-full bg-muted px-2 py-1 text-xs">
                            {p.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Content Blocks Preview */}
                  {form.content.length > 0 && (
                    <div className="border-t border-border pt-4">
                      <div className="mb-4 text-xs font-bold uppercase text-muted-foreground">
                        Content Blocks
                      </div>
                      <div className="space-y-6">
                        {form.content.map((block, i) => (
                          <div key={i}>
                            {block.type === "heading" && (
                              <>
                                {block.level === 1 && <h1 className="text-2xl font-bold">{block.text}</h1>}
                                {block.level === 2 && <h2 className="text-xl font-bold">{block.text}</h2>}
                                {block.level === 3 && <h3 className="text-lg font-semibold">{block.text}</h3>}
                              </>
                            )}
                            {block.type === "paragraph" && (
                              <p className="text-sm leading-relaxed">{block.text}</p>
                            )}
                            {block.type === "image" && block.src && (
                              <div>
                                <div className="relative h-48 w-full overflow-hidden rounded-lg">
                                  <Image
                                    src={block.src}
                                    alt={block.alt}
                                    fill
                                    sizes="600px"
                                    className="object-cover"
                                    unoptimized
                                  />
                                </div>
                                {block.caption && (
                                  <p className="mt-2 text-xs text-muted-foreground">{block.caption}</p>
                                )}
                              </div>
                            )}
                            {block.type === "image-text-layout" && (
                              <div
                                className={`${
                                  block.imagePosition === "left" || block.imagePosition === "right"
                                    ? "clearfix"
                                    : ""
                                }`}
                              >
                                {/* Above position */}
                                {block.imagePosition === "above" && block.imageSrc && (
                                  <div className="mb-4">
                                    <div className="relative mx-auto h-64 w-full overflow-hidden rounded-lg">
                                      <Image
                                        src={block.imageSrc}
                                        alt={block.imageAlt}
                                        fill
                                        sizes="600px"
                                        className="object-cover"
                                        unoptimized
                                      />
                                    </div>
                                  </div>
                                )}

                                {/* Left position with float */}
                                {block.imagePosition === "left" && block.imageSrc && (
                                  <div
                                    className="mb-4 mr-4 overflow-hidden rounded-lg"
                                    style={{
                                      float: "left",
                                      width: block.imageWidth || "300px",
                                      maxWidth: "50%",
                                    }}
                                  >
                                    <div className="relative aspect-[4/3] w-full">
                                      <Image
                                        src={block.imageSrc}
                                        alt={block.imageAlt}
                                        fill
                                        sizes="400px"
                                        className="object-cover"
                                        unoptimized
                                      />
                                    </div>
                                  </div>
                                )}

                                {/* Right position with float */}
                                {block.imagePosition === "right" && block.imageSrc && (
                                  <div
                                    className="mb-4 ml-4 overflow-hidden rounded-lg"
                                    style={{
                                      float: "right",
                                      width: block.imageWidth || "300px",
                                      maxWidth: "50%",
                                    }}
                                  >
                                    <div className="relative aspect-[4/3] w-full">
                                      <Image
                                        src={block.imageSrc}
                                        alt={block.imageAlt}
                                        fill
                                        sizes="400px"
                                        className="object-cover"
                                        unoptimized
                                      />
                                    </div>
                                  </div>
                                )}

                                {/* Text content */}
                                <div className="text-sm leading-relaxed whitespace-pre-wrap">
                                  {block.text}
                                </div>

                                {/* Below position */}
                                {block.imagePosition === "below" && block.imageSrc && (
                                  <div className="mt-4">
                                    <div className="relative mx-auto h-64 w-full overflow-hidden rounded-lg">
                                      <Image
                                        src={block.imageSrc}
                                        alt={block.imageAlt}
                                        fill
                                        sizes="600px"
                                        className="object-cover"
                                        unoptimized
                                      />
                                    </div>
                                  </div>
                                )}

                                {/* Clearfix */}
                                {(block.imagePosition === "left" || block.imagePosition === "right") && (
                                  <div className="clear-both" />
                                )}
                              </div>
                            )}
                            {block.type === "blockquote" && (
                              <blockquote className="border-l-4 border-accent pl-4 italic">
                                <p className="text-sm">{block.text}</p>
                                {block.attribution && (
                                  <footer className="mt-2 text-xs text-muted-foreground">
                                    — {block.attribution}
                                  </footer>
                                )}
                              </blockquote>
                            )}
                            {block.type === "divider" && (
                              <hr className="border-t border-border" />
                            )}
                            {block.type === "image-gallery" && block.images.length > 0 && (
                              <div>
                                {/* Grid layouts */}
                                {(block.variant === "grid-2" || block.variant === "grid-3" || !block.variant) && (
                                  <div className={`grid gap-2 ${
                                    block.variant === "grid-2" ? "grid-cols-2" : "grid-cols-3"
                                  }`}>
                                    {block.images.map((img, j) => (
                                      <div key={j} className="relative aspect-square overflow-hidden rounded-lg">
                                        <Image
                                          src={img.src}
                                          alt={img.alt}
                                          fill
                                          sizes="200px"
                                          className="object-cover"
                                          unoptimized
                                        />
                                      </div>
                                    ))}
                                  </div>
                                )}
                                
                                {/* Carousel layout - show as horizontal scroll */}
                                {block.variant === "carousel" && (
                                  <div className="flex gap-2 overflow-x-auto pb-2">
                                    {block.images.map((img, j) => (
                                      <div key={j} className="relative h-40 w-40 flex-shrink-0 overflow-hidden rounded-lg">
                                        <Image
                                          src={img.src}
                                          alt={img.alt}
                                          fill
                                          sizes="160px"
                                          className="object-cover"
                                          unoptimized
                                        />
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {!form.name && !form.tagline && !form.summary && (
                    <p className="text-center text-sm text-muted-foreground">
                      Fill in the form to see preview
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Form - Right Side (1/3 width) */}
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-border bg-card p-6">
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
                    // Auto-fill slug only for new initiatives
                    slug: mode === "create" && !form.slug
                      ? name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
                      : form.slug,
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
                disabled={mode === "edit"}
              />
              {mode === "edit" && (
                <p className="mt-1 text-xs text-muted-foreground">Slug cannot be changed after creation</p>
              )}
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
                onChange={(e) => setForm({ ...form, status: e.target.value as InitiativeFormData["status"] })}
              >
                <option value="DRAFT">Draft</option>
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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
