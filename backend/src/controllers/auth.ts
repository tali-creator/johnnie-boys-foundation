import { Request, Response } from "express";
import { prisma } from "../index";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import crypto from "crypto";

const BCRYPT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

const LEGACY_SHA256 = /^[a-f0-9]{64}$/;

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (LEGACY_SHA256.test(hash)) {
    // Accounts created before the bcrypt migration stored unsalted sha256
    const legacy = crypto.createHash("sha256").update(plain).digest();
    const stored = Buffer.from(hash, "hex");
    return legacy.length === stored.length && crypto.timingSafeEqual(legacy, stored);
  }
  return bcrypt.compare(plain, hash);
}

// Fail fast — never run with an unsafe fallback secret
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("❌ JWT_SECRET environment variable is not set. Refusing to start.");
  process.exit(1);
}

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

function signToken(id: string, email: string): string {
  return jwt.sign({ id, email }, JWT_SECRET!, {
    expiresIn: JWT_EXPIRES_IN as any,
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;

    const admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    if (typeof password !== "string") {
      res.status(400).json({ error: "Password is required" });
      return;
    }

    const valid = await verifyPassword(password, admin.password);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    // Upgrade legacy sha256 hashes to bcrypt on successful login
    if (LEGACY_SHA256.test(admin.password)) {
      await prisma.admin.update({
        where: { id: admin.id },
        data: { password: await hashPassword(password) },
      });
    }

    const token = signToken(admin.id, admin.email);

    res.json({
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
}

export async function register(req: Request, res: Response): Promise<void> {
  // Only allow registration in development or if no admins exist yet (first-run setup)
  try {
    const adminCount = await prisma.admin.count();
    if (process.env.NODE_ENV === "production" && adminCount > 0) {
      res.status(403).json({ error: "Registration is disabled." });
      return;
    }

    const { email, password, name } = req.body;

    const existing = await prisma.admin.findUnique({ where: { email } });
    if (existing) {
      res.status(400).json({ error: "Email already registered" });
      return;
    }

    const admin = await prisma.admin.create({
      data: {
        email,
        password: await hashPassword(password),
        name,
      },
    });

    const token = signToken(admin.id, admin.email);

    res.status(201).json({
      token,
      admin: { id: admin.id, email: admin.email, name: admin.name },
    });
  } catch (error) {
    res.status(500).json({ error: "Registration failed" });
  }
}

export async function getProfile(req: any, res: Response): Promise<void> {
  try {
    const admin = await prisma.admin.findUnique({
      where: { id: req.adminId },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!admin) {
      res.status(404).json({ error: "Admin not found" });
      return;
    }

    res.json(admin);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
}
