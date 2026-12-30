import { Request, Response } from "express";
import { prisma } from "../index";
import { getParam } from "../utils/request";
import { handlePrismaError } from "../utils/prismaError";
import { Prisma } from "@prisma/client";

export async function listInitiatives(req: Request, res: Response): Promise<void> {
  try {
    // Filter out DRAFT initiatives for public API
    const initiatives = await prisma.initiative.findMany({
      where: {
        status: { not: "DRAFT" },
      },
      orderBy: { order: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        tagline: true,
        summary: true,
        status: true,
        heroImage: true,
        stats: true,
        partners: true,
        progressCurrent: true,
        progressGoal: true,
        progressLabel: true,
        order: true,
        createdAt: true,
      },
    });
    res.json(initiatives);
  } catch (error) {
    handlePrismaError(error, res, "Failed to fetch initiatives");
  }
}

export async function getInitiativeBySlug(req: Request, res: Response): Promise<void> {
  try {
    const slug = getParam(req, "slug");
    const initiative = await prisma.initiative.findUnique({ where: { slug } });
    if (!initiative) {
      res.status(404).json({ error: "Initiative not found" });
      return;
    }
    // Don't expose DRAFT initiatives to public
    if (initiative.status === "DRAFT") {
      res.status(404).json({ error: "Initiative not found" });
      return;
    }
    res.json(initiative);
  } catch (error) {
    handlePrismaError(error, res, "Failed to fetch initiative");
  }
}

export async function getInitiativeById(req: Request, res: Response): Promise<void> {
  try {
    const id = getParam(req, "id");
    const initiative = await prisma.initiative.findUnique({ where: { id } });
    if (!initiative) {
      res.status(404).json({ error: "Initiative not found" });
      return;
    }
    // Admin endpoint - allow access to DRAFT initiatives
    res.json(initiative);
  } catch (error) {
    handlePrismaError(error, res, "Failed to fetch initiative");
  }
}

export async function createInitiative(req: Request, res: Response): Promise<void> {
  try {
    const data = res.locals.validated as Prisma.InitiativeCreateInput;
    const initiative = await prisma.initiative.create({ data });
    res.status(201).json(initiative);
  } catch (error) {
    handlePrismaError(error, res, "Failed to create initiative");
  }
}

export async function updateInitiative(req: Request, res: Response): Promise<void> {
  try {
    const id = getParam(req, "id");
    // Only validated fields are written — id/createdAt/updatedAt etc. from the client are stripped
    const data = res.locals.validated as Prisma.InitiativeUpdateInput;
    const initiative = await prisma.initiative.update({ where: { id }, data });
    res.json(initiative);
  } catch (error) {
    handlePrismaError(error, res, "Failed to update initiative");
  }
}

export async function deleteInitiative(req: Request, res: Response): Promise<void> {
  try {
    const id = getParam(req, "id");
    await prisma.initiative.delete({ where: { id } });
    res.json({ message: "Initiative deleted" });
  } catch (error) {
    handlePrismaError(error, res, "Failed to delete initiative");
  }
}
