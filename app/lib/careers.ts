// Jobs posted by staff in the dashboard (Careers → Jobs), read from the
// Accountables API. Only published jobs are ever returned; drafts and closed
// jobs are a 404 there, so they simply disappear from the site.
//
// Server-side only: ACCOUNTABLES_API_URL is not exposed to the browser.
// Applications go through app/api/careers/[slug]/apply/route.ts for the same
// reason (it signs them with CAREERS_WEBSITE_KEY).

export type JobQuestionType =
  | "short_text"
  | "long_text"
  | "single_choice"
  | "multi_choice"
  | "yes_no"
  | "number"
  | "url";

export type JobQuestion = {
  id: string;
  label: string;
  type: JobQuestionType;
  required: boolean;
  help_text?: string | null;
  options: string[];
};

export type JobSection = { heading: string; bullets: string[] };
export type WhyJoinItem = { title: string; body: string };

export type Job = {
  id: string;
  slug: string;
  title: string;
  location: string;
  employment_type: string;
  qualification: string;
  exposure: string;
  summary: string;
  /** Staff switch this on in the dashboard to show a "Hiring Now" tag. */
  hiring_now?: boolean;
  responsibilities: string[];
  skills: string[];
  intro: string[];
  working_on: JobSection[];
  looking_for: JobSection[];
  thrive_list: string[];
  why_join: WhyJoinItem[];
  questions: JobQuestion[];
  published_at: string | null;
};

/** How long a page may show a job before checking the API again (seconds). */
export const JOBS_REVALIDATE_SECONDS = 60;

export function careersApiUrl(path: string): string | null {
  const base = process.env.ACCOUNTABLES_API_URL?.replace(/\/+$/, "");
  return base ? `${base}/v1/careers${path}` : null;
}

async function getJson<T>(path: string): Promise<T | null> {
  const url = careersApiUrl(path);
  if (!url) {
    console.error("Careers: ACCOUNTABLES_API_URL is not set, so no jobs are shown");
    return null;
  }
  try {
    const res = await fetch(url, { next: { revalidate: JOBS_REVALIDATE_SECONDS } });
    if (res.status === 404) return null;
    if (!res.ok) {
      console.error(`Careers: ${url} answered ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`Careers: could not reach ${url}`, err);
    return null;
  }
}

/** Every job live on the website, newest first. Empty if the API can't be reached. */
export async function listJobs(): Promise<Job[]> {
  return (await getJson<Job[]>("/jobs")) ?? [];
}

/** One live job, or null if it is unknown, a draft or closed. */
export async function getJob(slug: string): Promise<Job | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return getJson<Job>(`/jobs/${slug}`);
}
