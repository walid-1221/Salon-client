export interface Service {
  id?: string; // serialized by backend (preferred)
  _id?: string; // fallback for raw docs
  serviceName: string;
  category: string;
  description: string;
  price: number;
  duration: number; // minutes
  image: string;
  status?: "active" | "inactive";
}

export interface AppointmentCreatePayload {
  serviceId: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: string;
  message?: string;
}

export interface Appointment {
  id?: string;
  _id?: string;
  serviceId: string;
  serviceName: string;
  category?: string;
  price: number;
  appointmentDate: string;
  appointmentTime?: string;
  timeSlot?: string;
  duration?: number;
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus: "unpaid" | "paid";
  message?: string;
  createdAt?: string;
}
