import { Response } from "express";

/**
 * Handle Prisma errors uniformly across controllers.
 * - P2025: Record not found → 404
 * - P2002: Unique constraint violation → 409
 * - Everything else → 500
 */
export function handlePrismaError(error: unknown, res: Response, context: string): void {
  const err = error as any;
  if (err?.code === "P2025") {
    res.status(404).json({ error: "Record not found" });
    return;
  }
  if (err?.code === "P2002") {
    const field = err?.meta?.target?.[0] ?? "field";
    res.status(409).json({ error: `A record with this ${field} already exists` });
    return;
  }
  console.error(`❌ ${context}:`, err?.message ?? err);
  res.status(500).json({ error: context });
}
