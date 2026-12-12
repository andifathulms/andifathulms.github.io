import type { Decision } from '@/lib/case-study';

/** "Key decisions": the ### headings of What I built as anchor rows. No numbers, no arrows. */
export default function DecisionIndex({ decisions, label }: { decisions: Decision[]; label: string }) {
  return (
    <nav aria-label={label} className="mb-10 font-sans">
      <p className="text-label font-semibold text-ink">{label}</p>
      <ol className="mt-2 border-t border-ink">
        {decisions.map((d) => (
          <li key={d.slug}>
            <a
              href={`#${d.slug}`}
              className="flex min-h-12 items-center border-b border-line px-2 py-2 text-body font-medium leading-snug text-ink no-underline transition-colors duration-(--dur-hover) hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
            >
              {d.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
