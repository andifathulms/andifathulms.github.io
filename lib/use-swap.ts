import { useEffect, type RefObject } from 'react';

/** Hover intent before a row swaps the plate (DESIGN-SPEC §2.9 --swap-intent). */
export const SWAP_INTENT_MS = 80;
/** The old layer stays under the new one while it fades in (--dur-swap 120 ms + 20 ms). */
const OVERLAP_MS = 140;
const WIDE = '(min-width: 1024px)';

/**
 * Rows: [data-preview="<slug>"]. Layers: [data-layer="<slug>"], exactly one
 * without `hidden`. Both live inside the element `scopeRef` points at.
 */
export function useSwap(scopeRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;
    const wide = window.matchMedia(WIDE);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let detach: (() => void) | null = null;

    const attach = () => {
      const rows = Array.from(scope.querySelectorAll<HTMLElement>('[data-preview]'));
      const layers = Array.from(scope.querySelectorAll<HTMLElement>('[data-layer]'));
      const layerOf = (slug: string) => layers.find((l) => l.dataset.layer === slug) ?? null;
      let current = layers.find((l) => !l.hidden) ?? null;
      let pending: string | null = null;
      let token = 0;
      let timer = 0;
      let hideTimer = 0;

      const show = async (slug: string, row: HTMLElement) => {
        const next = layerOf(slug);
        if (!next || next === current) return;
        const mine = ++token;
        pending = slug;
        for (const r of rows) r.toggleAttribute('data-active', r === row);
        next.classList.add('is-entering');
        next.setAttribute('data-top', '');
        next.hidden = false;
        const img = next.querySelector('img');
        if (img) {
          img.loading = 'eager';
          try {
            await img.decode();
          } catch {
            // A broken or slow image: show the layer anyway rather than stick.
          }
        }
        if (mine !== token) {
          // A newer swap started while this image decoded. Put this layer away
          // unless the newer swap wants the very same layer.
          if (pending !== slug && next !== current) {
            next.hidden = true;
            next.classList.remove('is-entering');
            next.removeAttribute('data-top');
          }
          return;
        }
        pending = null;
        const prev = current;
        current = next;
        prev?.removeAttribute('data-top');
        requestAnimationFrame(() => next.classList.remove('is-entering'));
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(
          () => {
            for (const l of layers) if (l !== current) l.hidden = true;
          },
          reduce.matches ? 0 : OVERLAP_MS
        );
      };

      const offs = rows.map((row) => {
        const slug = row.dataset.preview ?? '';
        const onEnter = (e: PointerEvent) => {
          if (e.pointerType === 'touch') return;
          window.clearTimeout(timer);
          timer = window.setTimeout(() => void show(slug, row), SWAP_INTENT_MS);
        };
        const onLeave = () => window.clearTimeout(timer);
        const onFocus = () => {
          window.clearTimeout(timer);
          void show(slug, row);
        };
        row.addEventListener('pointerenter', onEnter);
        row.addEventListener('pointerleave', onLeave);
        row.addEventListener('focusin', onFocus);
        return () => {
          row.removeEventListener('pointerenter', onEnter);
          row.removeEventListener('pointerleave', onLeave);
          row.removeEventListener('focusin', onFocus);
        };
      });

      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(hideTimer);
        token++;
        offs.forEach((off) => off());
      };
    };

    const sync = () => {
      detach?.();
      detach = wide.matches ? attach() : null;
    };
    sync();
    wide.addEventListener('change', sync);
    return () => {
      wide.removeEventListener('change', sync);
      detach?.();
    };
  }, [scopeRef]);
}
