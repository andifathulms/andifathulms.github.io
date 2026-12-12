import type { ReactNode } from 'react';
import { Button } from './ui/Button';
import { Container } from './ui/Container';

/**
 * Home H1 (DESIGN-SPEC §6.1): the name, where and what time it is there, the
 * claim, the sub, View CV + Contact and the availability line. Nothing here
 * animates. `text-name` sets its own weight (300 from 30rem) and tracking.
 */
export default function FirstScreen({
  name,
  location,
  localTime,
  claim,
  sub,
  cv,
  contact,
  availability,
}: {
  name: string;
  location: string;
  /** home.hero.local_time rendered with t.rich, the clock already inside. */
  localTime: ReactNode;
  claim: string;
  sub: string;
  cv: string;
  contact: string;
  availability: string;
}) {
  return (
    <Container as="section" aria-labelledby="name-h" className="pt-[clamp(1.75rem,1rem+2.6vw,3rem)]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <h1 id="name-h" className="text-balance font-heading text-name text-ink">
          {name}
        </h1>
        <p className="text-small text-muted sm:whitespace-nowrap sm:pt-3 sm:text-right">
          <b className="font-medium text-ink">{location}</b>
          <br />
          {localTime}
        </p>
      </div>
      <p className="mt-[clamp(0.75rem,0.5rem+1vw,1.25rem)] max-w-[34ch] text-balance font-heading text-claim text-ink min-[75rem]:max-w-none">
        {claim}
      </p>
      <div className="mt-[clamp(1.25rem,0.9rem+1.2vw,1.75rem)] grid grid-cols-12 items-end gap-x-(--col-gap) gap-y-6">
        <p className="col-span-12 max-w-[34rem] text-pretty text-lead text-prose lg:col-span-6">{sub}</p>
        <div className="col-span-12 lg:col-span-5 lg:col-start-8">
          <div className="flex flex-wrap gap-3 max-sm:[&>*]:flex-1">
            <Button href="/cv" variant="primary" size="lg">
              {cv}
            </Button>
            <Button href="/contact" variant="secondary" size="lg">
              {contact}
            </Button>
          </div>
          <p className="mt-3.5 flex items-baseline gap-2.5 text-small text-muted">
            <span aria-hidden="true" className="size-2 shrink-0 -translate-y-px rounded-full bg-live" />
            {availability}
          </p>
        </div>
      </div>
    </Container>
  );
}
