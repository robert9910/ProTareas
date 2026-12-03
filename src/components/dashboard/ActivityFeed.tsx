import Link from "next/link";
import type { FeedEvent } from "@/lib/dashboard/types";
import { timeAgo } from "@/lib/dashboard/format";
import { TONE } from "./ui";

// Línea de tiempo de eventos reales (cada uno con su fecha en la base).
export function ActivityFeed({ events, empty }: { events: FeedEvent[]; empty: string }) {
  if (!events.length) return <p className="py-6 text-[14px] text-night/50">{empty}</p>;
  return (
    <ol className="relative mt-1">
      <span aria-hidden="true" className="absolute bottom-3 left-[5px] top-3 w-px bg-night/10" />
      {events.map((e) => (
        <li key={e.id}>
          <Link
            href={e.href}
            className="group relative flex gap-4 rounded py-2.5 pr-2 focus-visible:outline-2 focus-visible:outline-brand-dark"
          >
            <span className={`relative z-10 mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-paper ${TONE[e.tone].dot}`} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-[14px] font-medium text-night group-hover:underline group-hover:decoration-night/30 group-hover:underline-offset-4">
                  {e.title}
                </span>
                <time dateTime={e.at} className="shrink-0 font-mono text-[10.5px] text-night/40">
                  {timeAgo(e.at)}
                </time>
              </span>
              {e.detail && <span className="mt-0.5 block truncate text-[13px] text-night/55">{e.detail}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
