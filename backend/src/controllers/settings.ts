import { Request, Response } from "express";
import { prisma } from "../index";

export async function getSettings(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const settings = await prisma.siteSetting.findMany();
    const settingsMap = settings.reduce(
      (acc, s) => ({ ...acc, [s.key]: s.value }),
      {} as Record<string, string>
    );
    res.json(settingsMap);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch settings" });
  }
}

export async function updateSettings(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const updates = res.locals.validated as Record<string, string>;

    await prisma.$transaction(
      Object.entries(updates).map(([key, value]) =>
        prisma.siteSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        })
      )
    );

    res.json({ message: "Settings updated" });
  } catch (error) {
    res.status(500).json({ error: "Failed to update settings" });
  }
}
