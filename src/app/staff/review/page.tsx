import { redirect } from "next/navigation";

// The review board lives at /reviewboard; redirect the older /staff/review path
// (and any bookmarks pointing at it) there.
export default function StaffReviewRedirect() {
  redirect("/reviewboard");
}
