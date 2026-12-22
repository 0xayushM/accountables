// Small bits shown on both the job card (/careers) and the job page (/careers/[slug]).

/** The amber "Hiring Now" tag, switched on per job in the dashboard. */
export function HiringNowTag({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-block text-[10px] font-bold uppercase tracking-[0.14em] rounded-full px-3 py-1 whitespace-nowrap leading-none ${className}`}
      style={{ color: "#92400e", background: "#fef3c7", border: "1.5px solid #fbbf24" }}
    >
      ⚡ Hiring Now
    </span>
  );
}

/**
 * "22 December 2026". Always in India time, so the server and the browser
 * agree on the day (a different day would break React hydration).
 */
export function formatPostedDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}
