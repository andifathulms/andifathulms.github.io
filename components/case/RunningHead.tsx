'use client';

import { useEffect, useRef, useState } from 'react';

export interface ContentsItem {
  slug: string;
  text: string;
  level: 2 | 3;
}

interface Props {
  title: string;
  /** "5 min read", already localised. */
  readingTime: string;
  contentsLabel: string;
  items: ContentsItem[];
}

/**
 * The case-study running head: appears once the masthead has scrolled away,
 * shows title · current chapter · reading time · "Contents ▾" (a native
 * popover with 44 px rows). The progress rule is CSS (animation-timeline).
 * Replaces the right-rail table of contents and the reading-progress bar.
 */
export default function RunningHead({ title, readingTime, contentsLabel, items }: Props) {
  const [on, setOn] = useState(false);
  const [chapter, setChapter] = useState('');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  // Show the bar once the masthead has scrolled up and out of view.
  useEffect(() => {
    const masthead = document.querySelector('[data-masthead]');
    if (!masthead) return;
    const io = new IntersectionObserver(([entry]) => {
      setOn(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(masthead);
    return () => io.disconnect();
  }, []);

  // The chapter being read: the last [data-chapter] section whose top has
  // passed under the bar.
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'));
    if (sections.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const header = document.getElementById('site-header');
      const line = (header ? header.getBoundingClientRect().bottom : 64) + 44 + 8;
      let current = '';
      for (const s of sections) {
        if (s.getBoundingClientRect().top <= line) current = s.dataset.chapter ?? '';
      }
      setChapter(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Place the popover under its button (popovers live in the top layer).
  useEffect(() => {
    const pop = popRef.current;
    const button = buttonRef.current;
    if (!pop || !button) return;
    const place = (e: Event) => {
      if ((e as ToggleEvent).newState !== 'open') return;
      const r = button.getBoundingClientRect();
      pop.style.top = `${Math.round(r.bottom + 4)}px`;
      pop.style.right = `${Math.max(8, Math.round(window.innerWidth - r.right))}px`;
    };
    pop.addEventListener('beforetoggle', place);
    return () => pop.removeEventListener('beforetoggle', place);
  }, []);

  // Close the popover when the bar hides.
  useEffect(() => {
    if (!on && popRef.current?.matches(':popover-open')) popRef.current.hidePopover();
  }, [on]);

  return (
    <nav aria-label={contentsLabel} inert={!on} data-on={on ? '' : undefined} className="cs-running">
      <div className="cs-running-row">
        <b className="min-w-0 truncate font-heading text-base font-normal text-ink">{title}</b>
        <span data-running-chapter className="hidden min-w-0 truncate text-label text-muted sm:inline">
          {chapter}
        </span>
        <span className="ms-auto flex shrink-0 items-center gap-4 text-label text-muted">
          <span className="hidden sm:inline">{readingTime}</span>
          <button
            ref={buttonRef}
            type="button"
            popoverTarget="cs-contents"
            className="inline-flex min-h-touch items-center gap-1 font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {contentsLabel}
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M4 6l4 4 4-4" />
            </svg>
          </button>
        </span>
      </div>
      <span aria-hidden="true" className="cs-progress" />
      <div id="cs-contents" ref={popRef} popover="auto" className="cs-contents">
        <ul>
          {items.map((item) => (
            <li key={item.slug}>
              <a
                href={`#${item.slug}`}
                onClick={() => popRef.current?.hidePopover()}
                className={`flex min-h-touch items-center px-4 py-2 text-ink no-underline hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${
                  item.level === 3 ? 'ps-8 text-small' : 'text-body font-medium'
                }`}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
