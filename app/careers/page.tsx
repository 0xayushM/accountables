import type { Metadata } from "next";
import CareersClient from "./CareersClient";
import { listJobs } from "../lib/careers";

// Openings are posted, edited and closed by staff in the dashboard (Careers → Jobs).
// The page re-checks the API at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Careers - Accountables",
  description: "Current openings at Accountables, and how careers grow in our finance team.",
};

export default async function CareersPage() {
  const openings = await listJobs();
  return <CareersClient openings={openings} />;
}
