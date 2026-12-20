import { Request, Response } from "express";
import { prisma } from "../index";
import { getParam } from "../utils/request";
import { handlePrismaError } from "../utils/prismaError";

export async function listTrustees(req: Request, res: Response): Promise<void> {
  try {
    const trustees = await prisma.trustee.findMany({
      orderBy: { order: "asc" },
      select: { id: true, name: true, role: true, photoUrl: true, order: true },
    });
    res.json(trustees);
  } catch (error) {
    handlePrismaError(error, res, "Failed to fetch trustees");
  }
}

export async function createTrustee(req: Request, res: Response): Promise<void> {
  try {
    const trustee = await prisma.trustee.create({ data: res.locals.validated });
    res.status(201).json(trustee);
  } catch (error) {
    handlePrismaError(error, res, "Failed to create trustee");
  }
}

export async function updateTrustee(req: Request, res: Response): Promise<void> {
  try {
    const id = getParam(req, "id");
    const trustee = await prisma.trustee.update({ where: { id }, data: res.locals.validated });
    res.json(trustee);
  } catch (error) {
    handlePrismaError(error, res, "Failed to update trustee");
  }
}

export async function deleteTrustee(req: Request, res: Response): Promise<void> {
  try {
    const id = getParam(req, "id");
    await prisma.trustee.delete({ where: { id } });
    res.json({ message: "Trustee deleted" });
  } catch (error) {
    handlePrismaError(error, res, "Failed to delete trustee");
  }
}
