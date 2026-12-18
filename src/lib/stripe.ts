import Stripe from "stripe";
import { ObjectId, type Document, type WithId } from "mongodb";
import { NextResponse } from "next/server";

import { COLLECTIONS, getDb } from "./db";
import type { PageInfo } from "./appointments";
import type { SessionUser } from "./auth-guard";
import {
  HttpError,
  isValidUrl,
  serialize,
  serializeMany,
  toObjectId,
} from "./api-response";

/**
 * Server-only Stripe integration, ported from the Express backend
 * routes/payments.js. The secret key and webhook secret are read
 * from server environment only. Payment status is finalized ONLY by
 * the verified webhook (markAppointmentPaidFromSession); the
 * verify/checkout endpoints never write payment state.
 */

export const APPOINTMENT_PAYMENT_PURPOSE = "appointment_payment";

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  const secretKey = String(process.env.STRIPE_SECRET_KEY || "").trim();
  if (!secretKey) {
    throw new HttpError(500, "Stripe is not configured. Set STRIPE_SECRET_KEY in .env.");
  }
  if (!/^sk_(test|live)_/.test(secretKey)) {
    throw new HttpError(
      500,
      "Stripe is not configured. STRIPE_SECRET_KEY must start with sk_test_ or sk_live_."
    );
  }
  if (!stripeClient) {
    stripeClient = new Stripe(secretKey);
  }
  return stripeClient;
}

async function findAppointmentById(
  rawId: unknown
): Promise<WithId<Document> | null> {
  const id = String(rawId || "").trim();
  if (!id) return null;

  const db = getDb();
  const oid = toObjectId(id);
  if (oid) {
    const byOid = await db.collection(COLLECTIONS.appointments).findOne({ _id: oid });
    if (byOid) return byOid;
  }
  const byString = await db
    .collection(COLLECTIONS.appointments)
    .findOne({ _id: id } as unknown as { _id: ObjectId });
  if (byString) return byString;
  return db.collection(COLLECTIONS.appointments).findOne({ id } as { id: string });
}

type MarkPaidResult =
  | { ok: true; reason: "paid"; appointment: WithId<Document> | null; transaction: WithId<Document> | null }
  | { ok: false; reason: string; appointment?: WithId<Document> | null };

/**
 * Idempotent payment finalization used by the Stripe webhook.
 * - Only marks paid when Stripe reports the session as paid.
 * - Uses stripeSessionId (unique index) as the transaction idempotency key.
 * - Never marks cancelled or pending appointments as paid.
 */
export async function markAppointmentPaidFromSession(
  session: Stripe.Checkout.Session
): Promise<MarkPaidResult> {
  const db = getDb();
  const stripeSessionId = String(session?.id || "");
  const appointmentId = String(session?.metadata?.appointmentId || "").trim();
  const customerIdFromMeta = String(session?.metadata?.customerId || "").trim();

  if (!stripeSessionId.startsWith("cs_")) {
    return { ok: false, reason: "invalid_session_id" };
  }
  if (!appointmentId) {
    return { ok: false, reason: "missing_appointment_id" };
  }

  const appointment = await findAppointmentById(appointmentId);
  if (!appointment) {
    return { ok: false, reason: "appointment_not_found" };
  }

  const record = appointment as unknown as Record<string, unknown>;
  const appointmentStatus = String(record.status || "").toLowerCase();
  if (appointmentStatus === "cancelled") {
    return { ok: false, reason: "appointment_cancelled", appointment };
  }
  if (appointmentStatus !== "confirmed") {
    return { ok: false, reason: "appointment_not_confirmed", appointment };
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || null;

  const amountTotal = Number(session.amount_total);
  const amount = Number.isFinite(amountTotal)
    ? amountTotal / 100
    : Number(record.price ?? record.servicePrice ?? 0);
  const currency = String(session.currency || "usd").toLowerCase();
  const now = new Date();
  const resolvedAppointmentId = String(record._id);
  const resolvedCustomerId = String(customerIdFromMeta || record.customerId || "");

  const txResult = await db.collection(COLLECTIONS.transactions).updateOne(
    { stripeSessionId },
    {
      $setOnInsert: {
        appointmentId: resolvedAppointmentId,
        customerId: resolvedCustomerId,
        amount,
        currency,
        stripeSessionId,
        status: "paid",
        createdAt: now,
        customerName: (record.customerName as string) || "",
        customerEmail: (record.customerEmail as string) || "",
        serviceName: (record.serviceName as string) || "",
        appointmentDate: (record.appointmentDate as string) || "",
        appointmentTime:
          (record.appointmentTime as string) || (record.timeSlot as string) || "",
        serviceId: record.serviceId ? String(record.serviceId) : "",
        stripePaymentIntentId: paymentIntentId,
      },
    },
    { upsert: true }
  );

  console.log("[payments] transaction upsert", {
    stripeSessionId,
    appointmentId: resolvedAppointmentId,
    matched: txResult.matchedCount,
    upserted: txResult.upsertedCount,
  });

  const apptFilter = { _id: appointment._id };
  const apptResult = await db
    .collection(COLLECTIONS.appointments)
    .updateOne(
      { ...apptFilter, status: { $ne: "cancelled" } },
      {
        $set: {
          status: "confirmed",
          paymentStatus: "paid",
          paidAt: now,
          stripeSessionId,
          stripePaymentIntentId: paymentIntentId,
          updatedAt: now,
        },
      }
    );

  console.log("[payments] appointment marked paid", {
    stripeSessionId,
    appointmentId: resolvedAppointmentId,
    matched: apptResult.matchedCount,
    modified: apptResult.modifiedCount,
  });

  const updatedAppointment = await findAppointmentById(resolvedAppointmentId);
  const transaction = await db
    .collection(COLLECTIONS.transactions)
    .findOne({ stripeSessionId });

  return { ok: true, reason: "paid", appointment: updatedAppointment, transaction };
}

/**
 * Stripe webhook processor. `rawBody` MUST be the exact request bytes
 * (Buffer); signature verification fails on parsed/re-serialized JSON.
 * Returns a Response mirroring the Express handler's statuses/bodies.
 */
export async function handleStripeWebhook(
  rawBody: Buffer,
  signature: string | null
): Promise<Response> {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[stripe-webhook] STRIPE_WEBHOOK_SECRET is missing.");
    return new NextResponse("Webhook Error: STRIPE_WEBHOOK_SECRET is not configured", {
      status: 500,
    });
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(rawBody, signature || "", webhookSecret);
  } catch (err) {
    console.error(
      "[stripe-webhook] Signature verification failed:",
      err instanceof Error ? err.message : err
    );
    return new NextResponse("Webhook Error: Invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session?.payment_status !== "paid") {
          console.log("[stripe-webhook] Session not paid yet, skipping DB update.", {
            type: event.type,
            sessionId: session?.id,
            paymentStatus: session?.payment_status,
          });
          break;
        }

        const appointmentId = String(session?.metadata?.appointmentId || "").trim();
        const customerId = String(session?.metadata?.customerId || "").trim();
        if (!appointmentId) {
          console.warn("[stripe-webhook] Missing appointmentId metadata; ignoring.", {
            type: event.type,
            sessionId: session?.id,
            customerId,
          });
          break;
        }

        const result = await markAppointmentPaidFromSession(session);
        if (!result.ok) {
          console.warn("[stripe-webhook] Payment not applied.", {
            type: event.type,
            sessionId: session?.id,
            appointmentId,
            reason: result.reason,
          });
        } else {
          console.log("[stripe-webhook] Appointment payment marked paid (idempotent).", {
            type: event.type,
            sessionId: session?.id,
            appointmentId,
            customerId,
          });
        }
        break;
      }

      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.log("[stripe-webhook] Payment not completed.", {
          type: event.type,
          sessionId: session?.id,
          appointmentId: session?.metadata?.appointmentId,
        });
        break;
      }

      default:
        console.log(`[stripe-webhook] Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err) {
    console.error("[stripe-webhook] Handler error:", err);
    // Return 500 so Stripe retries (DB writes here are idempotent).
    return NextResponse.json(
      { ok: false, error: "Webhook handler failed." },
      { status: 500 }
    );
  }
}

export async function createCheckoutSession(
  user: SessionUser,
  appointmentIdRaw: unknown,
  origin: string
): Promise<{ url: string; sessionId: string }> {
  // Config check first, preserving the Express error ordering.
  const stripe = getStripe();

  const appointmentId = String(appointmentIdRaw || "").trim();
  if (!appointmentId) {
    throw new HttpError(400, "appointmentId is required.");
  }
  if (!ObjectId.isValid(appointmentId)) {
    throw new HttpError(400, "Invalid appointment id.");
  }

  const appointment = await findAppointmentById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");

  const record = appointment as unknown as Record<string, unknown>;
  const apptStatus = String(record.status || "").toLowerCase();
  const apptPaymentStatus = String(record.paymentStatus || "unpaid").toLowerCase();

  if (String(record.customerId) !== String(user.id)) {
    throw new HttpError(403, "This appointment is not yours.");
  }
  if (apptStatus !== "confirmed") {
    throw new HttpError(400, "Only confirmed appointments can be paid for.");
  }
  if (apptPaymentStatus === "paid") {
    throw new HttpError(400, "This appointment is already paid.");
  }

  // Amount always comes from the database record, never the client.
  const amount = Number(record.price ?? record.servicePrice);
  const amountCents = Math.round(amount * 100);
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    throw new HttpError(400, "Invalid appointment price.");
  }

  const resolvedAppointmentId = String(record._id);
  const metadata: Stripe.MetadataParam = {
    appointmentId: resolvedAppointmentId,
    customerId: String(user.id),
    userId: String(user.id), // backward compat
    purpose: APPOINTMENT_PAYMENT_PURPOSE,
  };

  const serviceImage = record.serviceImage as string | undefined;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email || undefined,
    client_reference_id: String(user.id),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: amountCents,
          product_data: {
            name: (record.serviceName as string) || "Salon Service",
            description: `Appointment on ${record.appointmentDate || "-"} at ${record.appointmentTime || record.timeSlot || "-"}`,
            ...(serviceImage && isValidUrl(serviceImage)
              ? { images: [serviceImage] }
              : {}),
          },
        },
      },
    ],
    metadata,
    payment_intent_data: {
      receipt_email: user.email || undefined,
      metadata,
    },
    success_url: `${origin}/dashboard/appointments?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/dashboard/appointments?payment=cancel`,
  });

  if (!session?.url) {
    console.error("[payments:create-checkout-session] Stripe session created without URL", {
      sessionId: session?.id,
    });
    throw new HttpError(500, "Stripe checkout session did not return a URL.");
  }

    console.log("[payments:create-checkout-session] session created", {
    sessionId: session.id,
    appointmentId: resolvedAppointmentId,
  });

  return { url: session.url, sessionId: session.id };
}

/**
 * Read-only verification: checks the Stripe session and returns the
 * current DB state without writing. The webhook is the only path
 * that finalizes payment status; there is intentionally no API to
 * manually mark a payment as paid.
 */
export async function verifyPaymentForUser(user: SessionUser, sessionIdRaw: unknown) {
  const sessionId = String(sessionIdRaw || "").trim();
  if (!sessionId.startsWith("cs_")) {
    throw new HttpError(400, "A valid Stripe Checkout session id is required.");
  }

  const stripe = getStripe();
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["payment_intent"],
    });
  } catch {
    throw new HttpError(404, "Stripe Checkout session not found.");
  }

  if (session.metadata?.purpose !== APPOINTMENT_PAYMENT_PURPOSE) {
    throw new HttpError(400, "This payment is not for an appointment.");
  }
  const metaCustomerId = String(
    session.metadata?.customerId || session.metadata?.userId || ""
  );
  if (
    metaCustomerId !== String(user.id) ||
    (session.client_reference_id && String(session.client_reference_id) !== String(user.id))
  ) {
    throw new HttpError(403, "This payment does not belong to your account.");
  }

  const appointmentId = String(session.metadata?.appointmentId || "");
  if (!appointmentId) throw new HttpError(400, "Invalid appointment reference.");

  const db = getDb();
  const appointment = await findAppointmentById(appointmentId);
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  if (String((appointment as unknown as Record<string, unknown>).customerId) !== String(user.id)) {
    throw new HttpError(403, "This appointment is not yours.");
  }

  const transaction = await db
    .collection(COLLECTIONS.transactions)
    .findOne({ stripeSessionId: session.id });

  const record = appointment as unknown as Record<string, unknown>;
  return {
    paid: String(record.paymentStatus || "").toLowerCase() === "paid",
    paymentStatus: (record.paymentStatus as string) || "unpaid",
    stripePaymentStatus: session.payment_status,
    message:
      session.payment_status === "paid"
        ? "Stripe payment verified. The webhook finalizes appointment payment status."
        : "Payment has not been completed.",
    appointment: serialize(appointment),
    transaction: transaction ? serialize(transaction) : null,
  };
}

export async function listMyTransactions(userId: string) {
  const db = getDb();
  const transactions = await db
    .collection(COLLECTIONS.transactions)
    .find({ $or: [{ customerId: userId }, { userId }] })
    .sort({ createdAt: -1 })
    .toArray();
  return serializeMany(transactions);
}

export async function listAdminTransactions(
  { page, limit, skip }: PageInfo,
  statusParam?: string | null
) {
  const db = getDb();
  const filter: Record<string, unknown> = {};
  if (statusParam) filter.status = String(statusParam);

  const [transactions, total] = await Promise.all([
    db
      .collection(COLLECTIONS.transactions)
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    db.collection(COLLECTIONS.transactions).countDocuments(filter),
  ]);

  return {
    transactions: serializeMany(transactions),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}
