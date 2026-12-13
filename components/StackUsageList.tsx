import type { StackUsage } from '@/lib/content';
import HoverPrefetchLink from './HoverPrefetchLink';
import StackIcon from './StackIcon';

/**
 * Technologies counted from the manifests, each row linking to a lab search.
 * A logo says "I have heard of Keycloak"; a count says how many shipped
 * projects depend on it, and it can't drift from them. Server component
 * (StackIcon reads simple-icons).
 */
export default function StackUsageList({
  items,
  countLabel,
}: {
  items: StackUsage[];
  countLabel: (count: number) => string;
}) {
  return (
    <div className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
      {items.map((tech) => (
        <HoverPrefetchLink
          key={tech.name}
          href={`/lab?q=${encodeURIComponent(tech.name)}`}
          className="group flex min-h-touch items-center gap-3 border-b border-line py-2.5 no-underline transition-colors duration-(--dur-hover) ease-standard hover:border-line-strong focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
        >
          <StackIcon name={tech.name} fallback className="size-5 shrink-0 text-subtle transition-colors group-hover:text-ink" />
          <span className="text-body text-prose transition-colors group-hover:text-ink">{tech.name}</span>
          <span className="ml-auto text-label text-muted tabular-nums">{countLabel(tech.count)}</span>
        </HoverPrefetchLink>
      ))}
    </div>
  );
}
