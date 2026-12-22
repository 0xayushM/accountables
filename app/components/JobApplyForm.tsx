"use client";

import { useState } from "react";
import type { Job, JobQuestion } from "../lib/careers";

const INPUT =
  "h-10 px-3 border border-[var(--border)] rounded-xl text-[13.5px] text-[var(--text-primary)] bg-[var(--surface-soft)] outline-none focus:border-[var(--brand-blue)] transition-colors";
const LABEL = "text-[12px] font-semibold text-[var(--text-primary)]";
// 4 MB, though the API takes 5: the site runs on Vercel, which refuses a
// request body over 4.5 MB before our apply route ever sees it.
const MAX_RESUME_BYTES = 4 * 1024 * 1024;
const RESUME_TYPES = [".pdf", ".doc", ".docx"];

type Answer = string | string[];

function Field({ label, type, placeholder, name, required }: { label: string; type: string; placeholder: string; name: string; required?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className={LABEL}>{label}{required && " *"}</label>
      <input name={name} type={type} placeholder={placeholder} required={required} className={INPUT} />
    </div>
  );
}

function QuestionInput({ q, value, onChange }: { q: JobQuestion; value: Answer | undefined; onChange: (v: Answer) => void }) {
  const text = typeof value === "string" ? value : "";
  switch (q.type) {
    case "long_text":
      return (
        <textarea rows={3} value={text} required={q.required} maxLength={5000} onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2.5 border border-[var(--border)] rounded-xl text-[13.5px] text-[var(--text-primary)] bg-[var(--surface-soft)] outline-none focus:border-[var(--brand-blue)] transition-colors resize-none" />
      );
    case "single_choice":
      return (
        <select value={text} required={q.required} onChange={(e) => onChange(e.target.value)} className={`w-full ${INPUT}`}>
          <option value="">Select an option</option>
          {q.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
    case "yes_no":
      return (
        <div className="flex gap-5">
          {["Yes", "No"].map((o) => (
            <label key={o} className="flex items-center gap-2 text-[13.5px] text-[var(--text-primary)] cursor-pointer">
              <input type="radio" name={`q-${q.id}`} value={o} checked={text === o} required={q.required}
                onChange={() => onChange(o)} className="accent-[var(--brand-blue)]" />
              {o}
            </label>
          ))}
        </div>
      );
    case "multi_choice": {
      const picked = Array.isArray(value) ? value : [];
      return (
        <div className="flex flex-col gap-2">
          {q.options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-[13.5px] text-[var(--text-primary)] cursor-pointer">
              <input type="checkbox" checked={picked.includes(o)} className="accent-[var(--brand-blue)]"
                onChange={(e) => onChange(e.target.checked ? [...picked, o] : picked.filter((p) => p !== o))} />
              {o}
            </label>
          ))}
        </div>
      );
    }
    default: {
      const type = q.type === "number" ? "number" : q.type === "url" ? "url" : "text";
      const placeholder = q.type === "url" ? "https://" : "";
      return (
        <input type={type} value={text} required={q.required} placeholder={placeholder} step={q.type === "number" ? "any" : undefined}
          maxLength={q.type === "number" ? undefined : 500} onChange={(e) => onChange(e.target.value)} className={INPUT} />
      );
    }
  }
}

/** The application form for one job posted from the dashboard. */
export function JobApplyForm({ job }: { job: Pick<Job, "slug" | "title" | "questions"> }) {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const pickResume = (file: File | undefined) => {
    if (!file) return;
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!RESUME_TYPES.includes(ext)) return setError("Please upload your resume as a PDF or Word document.");
    if (file.size > MAX_RESUME_BYTES) return setError("Your resume is too large. Please keep it under 4 MB.");
    setError(null);
    setResumeFile(file);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!resumeFile) return setError("Please attach your resume.");
    const missing = job.questions.find((q) => q.required && q.type === "multi_choice" && !(answers[q.id] as string[] | undefined)?.length);
    if (missing) return setError(`${missing.label}: please pick at least one.`);

    setStatus("submitting");
    setError(null);
    const form = new FormData(e.currentTarget);
    const fd = new FormData();
    for (const name of ["full_name", "email", "phone"]) fd.append(name, String(form.get(name) ?? ""));
    fd.append("answers", JSON.stringify(answers));
    fd.append("resume", resumeFile);
    try {
      const res = await fetch(`/api/careers/${job.slug}/apply`, { method: "POST", body: fd });
      if (res.ok) return setStatus("done");
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "Your application could not be sent. Please try again.");
    } catch {
      setError("Your application could not be sent. Please check your connection and try again.");
    }
    setStatus("idle");
  };

  if (status === "done") {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <div className="h-12 w-12 rounded-full bg-emerald-500 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 12l4 4L19 6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <p className="text-[15px] font-semibold text-[var(--text-primary)]">Application submitted!</p>
        <p className="text-[13px] text-[var(--text-muted)] text-center">Thanks for applying for {job.title}. Our team will review your application and get in touch.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left">
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Full Name" name="full_name" type="text" placeholder="Your full name" required />
        <Field label="Email Address" name="email" type="email" placeholder="you@example.com" required />
      </div>
      <Field label="Phone Number" name="phone" type="tel" placeholder="+91 XXXXX XXXXX" required />

      {job.questions.map((q) => (
        <div key={q.id} className="flex flex-col gap-1.5">
          <label className={LABEL}>{q.label}{q.required && " *"}</label>
          {q.help_text && <p className="text-[12px] text-[var(--text-muted)] -mt-0.5">{q.help_text}</p>}
          <QuestionInput q={q} value={answers[q.id]} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />
        </div>
      ))}

      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>Resume / CV *</label>
        <label
          className="border-2 border-dashed border-[var(--border)] rounded-xl p-4 text-center cursor-pointer hover:border-[var(--brand-blue)] transition-colors"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pickResume(e.dataTransfer.files?.[0]); }}
        >
          <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => pickResume(e.target.files?.[0])} />
          {resumeFile
            ? <p className="text-[13px] text-[var(--brand-blue)] font-medium">✓ {resumeFile.name}</p>
            : <p className="text-[12.5px] text-[var(--text-muted)]"><span className="font-semibold text-[var(--brand-blue)]">Click to upload</span> or drag &amp; drop<br />PDF or Word, max 4 MB</p>
          }
        </label>
      </div>

      {error && <p role="alert" className="text-[13px] text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">{error}</p>}

      <button type="submit" disabled={status === "submitting"} className="btn-primary w-full justify-center !h-11">
        {status === "submitting" ? "Submitting…" : "Submit Application"}
      </button>
    </form>
  );
}
