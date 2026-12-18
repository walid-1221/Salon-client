import { redirect } from "next/navigation";

/**
 * Legacy entry point. Services are now managed from the admin dashboard.
 */
export default function AddPackagePage() {
  redirect("/admin/manage-services");
}
