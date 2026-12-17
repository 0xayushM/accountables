import { NextRequest, NextResponse } from "next/server";
import { careersApiUrl } from "../../../../lib/careers";

// A candidate's application for a job posted from the dashboard.
//
// The browser posts here; this server passes it on to the Accountables API,
// signed with CAREERS_WEBSITE_KEY (the API refuses anything unsigned) and with
// the candidate's IP, which the API's per-candidate limit keys on. The API
// stores the application and resume, shows it in the dashboard, and emails it
// to the team's recipients with the resume attached.

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Resumes are capped at 4 MB in the form (Vercel refuses a body over 4.5 MB
// outright); leave room for the other fields.
const MAX_BODY_BYTES = 4.4 * 1024 * 1024;
const FIELDS = ["full_name", "email", "phone", "answers"] as const;
const UNAVAILABLE = "Applications can't be sent right now. Please try again later.";

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/**
 * The candidate's IP as our own proxy saw it. The last X-Forwarded-For entry is
 * the one the proxy added; earlier ones come from the client and can be faked
 * to get round the API's per-candidate limit.
 */
function candidateIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",").pop()?.trim();
  return (req.headers.get("x-real-ip")?.trim() || forwarded || "").slice(0, 64);
}

/** The API's error as one sentence for the candidate. */
function apiMessage(body: unknown): string | null {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  // FastAPI's own validation errors: a list of { loc, msg }.
  if (Array.isArray(detail) && detail.length) {
    const first = detail[0] as { loc?: unknown[]; msg?: string };
    const field = String(first.loc?.[first.loc.length - 1] ?? "").replace(/_/g, " ");
    if (field === "resume") return "Please attach your resume.";
    return field ? `Please check your ${field}.` : first.msg ?? null;
  }
  return null;
}

export async function POST(req: NextRequest, ctx: RouteContext<"/api/careers/[slug]/apply">) {
  const { slug } = await ctx.params;
  if (!SLUG.test(slug)) return fail(404, "This job is no longer open.");

  const url = careersApiUrl(`/jobs/${slug}/apply`);
  const key = process.env.CAREERS_WEBSITE_KEY;
  if (!url || !key) {
    console.error("Careers: ACCOUNTABLES_API_URL or CAREERS_WEBSITE_KEY is not set; application not sent");
    return fail(503, UNAVAILABLE);
  }

  if (Number(req.headers.get("content-length") || 0) > MAX_BODY_BYTES) {
    return fail(413, "Your resume is too large. Please keep it under 4 MB.");
  }

  let incoming: FormData;
  try {
    incoming = await req.formData();
  } catch {
    return fail(400, "Your application could not be read. Please try again.");
  }

  // Pass on only what the API expects.
  const outgoing = new FormData();
  for (const name of FIELDS) {
    const value = incoming.get(name);
    if (typeof value === "string") outgoing.append(name, value);
  }
  const resume = incoming.get("resume");
  if (!(resume instanceof File) || resume.size === 0) return fail(422, "Please attach your resume.");
  outgoing.append("resume", resume, resume.name);

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      body: outgoing,
      headers: { "X-Careers-Key": key, "X-Candidate-IP": candidateIp(req) },
      cache: "no-store",
    });
  } catch (err) {
    console.error(`Careers: could not reach ${url}`, err);
    return fail(503, UNAVAILABLE);
  }

  if (res.ok) return NextResponse.json({ ok: true }, { status: 201 });

  const body = await res.json().catch(() => null);
  if (res.status === 403 || res.status >= 500) {
    // 403 means the two CAREERS_WEBSITE_KEY values don't match: our problem, not the candidate's.
    console.error(`Careers: API refused application for ${slug} (${res.status})`, body);
    return fail(503, UNAVAILABLE);
  }
  return fail(res.status, apiMessage(body) ?? "Your application could not be sent. Please check the form.");
}
