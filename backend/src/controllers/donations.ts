import { Request, Response } from "express";
import { prisma } from "../index";
import { getParam, getQueryParam } from "../utils/request";
import crypto from "crypto";
import {
  initializePayment,
  verifyPayment,
  generateReference,
} from "../services/payment";
import { PaymentStatus } from "@prisma/client";

export async function initializeDonation(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { donorName, email, amount, currency } = req.body;
    const reference = generateReference();

    const donation = await prisma.donation.create({
      data: {
        donorName,
        email,
        amount,
        currency: currency || "NGN",
        paystackReference: reference,
        status: "PENDING",
      },
    });

    // Use first URL from comma-separated FRONTEND_URL
    const frontendUrls = (process.env.FRONTEND_URL || "http://localhost:3000").split(",");
    const frontendUrl = frontendUrls[0].trim();
    const callbackUrl = `${frontendUrl}/donate/success?reference=${reference}`;

    const paystackResponse = await initializePayment({
      email,
      amount: Math.round(amount * 100),
      currency: currency || "NGN",
      reference,
      callback_url: callbackUrl,
      metadata: {
        donationId: donation.id,
        donorName: donorName || "Anonymous",
      },
    });

    res.status(201).json({
      authorization_url: paystackResponse.data.authorization_url,
      reference,
      donation_id: donation.id,
    });
  } catch (error) {
    console.error("Donation init error:", error);
    res.status(500).json({ error: "Failed to initialize donation" });
  }
}

export async function verifyDonation(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const reference = getParam(req, "reference");

    const paystackResponse = await verifyPayment(reference);

    // Map all Paystack status values correctly
    if (paystackResponse.data.status === "success") {
      const donation = await prisma.donation.update({
        where: { paystackReference: reference },
        data: {
          status: "SUCCESS",
          // Store only safe metadata - no card or customer details
          metadata: {
            channel: paystackResponse.data.channel,
            amount: paystackResponse.data.amount,
            currency: paystackResponse.data.currency,
            paid_at: paystackResponse.data.paid_at,
          } as any,
        },
      });

      res.json({ status: "success", donation: {
        id: donation.id,
        donorName: donation.donorName,
        amount: donation.amount,
        currency: donation.currency,
        status: donation.status,
        createdAt: donation.createdAt,
      } });
    } else if (paystackResponse.data.status === "ongoing" || paystackResponse.data.status === "pending") {
      // Don't mark as FAILED if payment is still in progress
      res.json({ status: "pending" });
    } else {
      await prisma.donation.update({
        where: { paystackReference: reference },
        data: { status: "FAILED" },
      });

      res.json({ status: "failed" });
    }
  } catch (error) {
    console.error("Donation verify error:", error);
    res.status(500).json({ error: "Failed to verify donation" });
  }
}

export async function handleWebhook(
  req: Request,
  res: Response
): Promise<void> {
  try {
    // Verify the request actually came from Paystack
    // Paystack signs webhooks with your secret key (there is no separate webhook secret)
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      console.error("❌ PAYSTACK_SECRET_KEY not set — rejecting webhook");
      res.status(500).json({ error: "Webhook not configured" });
      return;
    }
    const rawBody =
      (req as unknown as { rawBody?: Buffer }).rawBody ?? Buffer.from(JSON.stringify(req.body));
    const expected = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");
    const signature = req.headers["x-paystack-signature"];
    if (
      typeof signature !== "string" ||
      signature.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    ) {
      res.status(401).json({ error: "Invalid signature" });
      return;
    }

    const event = req.body;

    if (event.event === "charge.success") {
      const { reference } = event.data;

      await prisma.donation.update({
        where: { paystackReference: reference },
        data: {
          status: "SUCCESS",
          metadata: event.data as any,
        },
      });

      console.log(`💰 Donation confirmed: ${reference}`);
    }

    res.sendStatus(200);
  } catch (error) {
    console.error("Webhook error:", error);
    res.sendStatus(200);
  }
}

export async function listDonations(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const status = getQueryParam(req, "status");
    const where = status
      ? { status: status as PaymentStatus }
      : {};

    const donations = await prisma.donation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        donorName: true,
        email: true,
        amount: true,
        currency: true,
        status: true,
        createdAt: true,
      },
    });

    res.json(donations);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch donations" });
  }
}
