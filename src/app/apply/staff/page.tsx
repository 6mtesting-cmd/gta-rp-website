import { redirect } from "next/navigation";

// The staff/Moderator application is now served by the generic applications
// engine. The "moderator" type is seeded by the backend.
export default function StaffApplyPage() {
  redirect("/applications/moderator");
}
