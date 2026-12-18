import { ObjectId, type Document, type WithId } from "mongodb";

import { COLLECTIONS, getDb } from "./db";
import { findServiceById, isInactiveService } from "./services";
import {
  assertCustomerOwns,
  type SessionUser,
} from "./auth-guard";
import {
  HttpError,
  serialize,
  serializeMany,
  toObjectId,
} from "./api-response";

export const TIME_SLOTS = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
] as const;

const TIME_SLOT_SET = new Set<string>(TIME_SLOTS);

function isValidDateString(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
  );
}

function todayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export interface PageInfo {
  page: number;
  limit: number;
  skip: number;
}

export async function createAppointment(
  user: SessionUser,
  body: Record<string, unknown>
) {
  const db = getDb();

  const serviceId = String(body.serviceId ?? "").trim();
  const appointmentDate = String(body.appointmentDate ?? "").trim();
  const timeSlot = String(body.timeSlot ?? body.appointmentTime ?? "").trim();
  const message = String(body.message ?? "").trim();

  if (!serviceId) {
    throw new HttpError(400, "Service is required. Please provide a valid serviceId.");
  }
  if (!appointmentDate || !isValidDateString(appointmentDate)) {
    throw new HttpError(400, "A valid appointment date is required (YYYY-MM-DD).");
  }
  if (appointmentDate < todayDateString()) {
    throw new HttpError(400, "Appointment date must be today or a future date.");
  }
  if (!timeSlot) throw new HttpError(400, "A time slot is required.");
  if (!TIME_SLOT_SET.has(timeSlot)) {
    throw new HttpError(400, "Invalid time slot. Please select a valid slot.");
  }
  if (message.length > 300) {
    throw new HttpError(400, "Message must be 300 characters or less.");
  }

  const service = await findServiceById(serviceId);
  if (!service) throw new HttpError(404, "Service not found.");
  if (isInactiveService(service)) throw new HttpError(400, "Service is inactive.");

  const serviceRecord = service as unknown as Record<string, unknown>;
  const customerId = String(user.id);

  // Prevent duplicate active appointments for the same customer/date/time slot.
  // The partial unique index `appointment_active_slot_uidx` (src/lib/db.ts)
  // enforces this atomically; the findOne gives the friendly 409 in the
  // common case and the insert catch below covers the race window.
  const duplicate = await db.collection(COLLECTIONS.appointments).findOne({
    customerId,
    appointmentDate,
    $or: [{ timeSlot }, { appointmentTime: timeSlot }],
    status: { $in: ["pending", "confirmed"] },
  });
  if (duplicate) {
    throw new HttpError(
      409,
      "You already have an active appointment for this date and time slot."
    );
  }

  const now = new Date();
  const doc = {
    serviceId: String(serviceRecord._id),
    customerId,
    customerName: user.name || "",
    customerEmail: user.email || "",
    appointmentDate,
    timeSlot,
    appointmentTime: timeSlot, // compatibility with existing UI labels
    message,
    // Price/name/image are always snapshotted from the database,
    // never trusted from client input.
    serviceName:
      (serviceRecord.serviceName as string) ||
      (serviceRecord.title as string) ||
      (serviceRecord.name as string) ||
      "Service",
    serviceImage: (serviceRecord.image as string) || "",
    category: (serviceRecord.category as string) || "",
    price: Number(serviceRecord.price) || 0,
    servicePrice: Number(serviceRecord.price) || 0,
    duration: Number(serviceRecord.duration) || 0,
    paymentStatus: "unpaid",
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };

  let result;
  try {
    result = await db.collection(COLLECTIONS.appointments).insertOne(doc);
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      throw new HttpError(
        409,
        "You already have an active appointment for this date and time slot."
      );
    }
    throw error;
  }

  return serialize({ _id: result.insertedId, ...doc });
}

export async function listMyAppointments(
  customerId: string,
  { page, limit, skip }: PageInfo
) {
  const db = getDb();
  const filter = { customerId };
  const [appointments, total] = await Promise.all([
    db
      .collection(COLLECTIONS.appointments)
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    db.collection(COLLECTIONS.appointments).countDocuments(filter),
  ]);

  return {
    appointments: serializeMany(appointments),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getMyAppointmentStats(customerId: string) {
  const db = getDb();
  const base = { customerId };
  const [total, pending, confirmed, cancelled] = await Promise.all([
    db.collection(COLLECTIONS.appointments).countDocuments(base),
    db.collection(COLLECTIONS.appointments).countDocuments({ ...base, status: "pending" }),
    db.collection(COLLECTIONS.appointments).countDocuments({ ...base, status: "confirmed" }),
    db.collection(COLLECTIONS.appointments).countDocuments({ ...base, status: "cancelled" }),
  ]);
  return { total, pending, confirmed, cancelled };
}

export async function getOwnedAppointment(
  user: SessionUser,
  rawId: string
): Promise<WithId<Document>> {
  const db = getDb();
  const _id = toObjectId(rawId);
  if (!_id) throw new HttpError(400, "Invalid appointment id.");

  const appointment = await db.collection(COLLECTIONS.appointments).findOne({ _id });
  if (!appointment) throw new HttpError(404, "Appointment not found.");

  assertCustomerOwns(user, appointment.customerId, "This appointment is not yours.");
  return appointment;
}

export async function cancelMyAppointment(user: SessionUser, rawId: string) {
  const db = getDb();
  const _id = toObjectId(rawId);
  if (!_id) throw new HttpError(400, "Invalid appointment id.");

  const appointment = await db.collection(COLLECTIONS.appointments).findOne({ _id });
  if (!appointment) throw new HttpError(404, "Appointment not found.");

  assertCustomerOwns(user, appointment.customerId, "You cannot cancel this appointment.");
  if (appointment.status !== "pending") {
    throw new HttpError(400, "Only pending appointments can be cancelled.");
  }

  await db
    .collection(COLLECTIONS.appointments)
    .updateOne({ _id }, { $set: { status: "cancelled", updatedAt: new Date() } });

  return { status: "cancelled" as const };
}

export async function listAdminAppointments(
  { page, limit, skip }: PageInfo,
  statusParam?: string | null
) {
  const db = getDb();
  const filter: Record<string, unknown> = {};
  if (statusParam) {
    filter.status = String(statusParam).trim().toLowerCase();
  }

  const [appointments, total] = await Promise.all([
    db
      .collection(COLLECTIONS.appointments)
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    db.collection(COLLECTIONS.appointments).countDocuments(filter),
  ]);

  const normalized = serializeMany(appointments).map((a) => {
    const id = String(a?._id || a?.id || "").trim();
    return { ...a, _id: id, id };
  });

  return {
    appointments: normalized,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

function requireAppointmentObjectId(rawId: string): ObjectId {
  const id = String(rawId || "").trim();
  if (!id || !ObjectId.isValid(id)) {
    throw new HttpError(400, "Invalid appointment id.");
  }
  return new ObjectId(id);
}

export async function getAdminAppointment(rawId: string) {
  const db = getDb();
  const _id = requireAppointmentObjectId(rawId);
  const appointment = await db.collection(COLLECTIONS.appointments).findOne({ _id });
  if (!appointment) throw new HttpError(404, "Appointment not found.");
  return serialize(appointment);
}

export function parseAdminAppointmentStatus(
  body: Record<string, unknown>
): "confirmed" | "cancelled" {
  const nextStatus = String(body?.status || "").trim().toLowerCase();
  if (!["confirmed", "cancelled"].includes(nextStatus)) {
    throw new HttpError(400, "Status must be confirmed or cancelled.");
  }
  return nextStatus as "confirmed" | "cancelled";
}

export async function setAdminAppointmentStatus(
  rawId: string,
  nextStatus: "confirmed" | "cancelled"
) {
  const db = getDb();
  const _id = requireAppointmentObjectId(rawId);

  const appointment = await db.collection(COLLECTIONS.appointments).findOne({ _id });
  if (!appointment) throw new HttpError(404, "Appointment not found.");

  const current = String(appointment.status || "pending").toLowerCase();
  if (nextStatus === "confirmed" && current !== "pending") {
    throw new HttpError(400, "Only pending appointments can be confirmed.");
  }
  if (nextStatus === "cancelled" && !["pending", "confirmed"].includes(current)) {
    throw new HttpError(400, "Only pending or confirmed appointments can be cancelled.");
  }

  await db
    .collection(COLLECTIONS.appointments)
    .updateOne({ _id }, { $set: { status: nextStatus, updatedAt: new Date() } });

  const updated = await db.collection(COLLECTIONS.appointments).findOne({ _id });
  return {
    status: nextStatus,
    appointment: updated ? serialize(updated) : null,
  };
}

