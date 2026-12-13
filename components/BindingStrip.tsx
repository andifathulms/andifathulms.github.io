/** The walasuji band between the career record and the lab (DESIGN-SPEC §4.4, placement 1). */
export default function BindingStrip() {
  return (
    <div role="presentation" className="relative mt-(--section) h-12 border-y border-line text-ink">
      <span aria-hidden="true" className="pattern-walasuji inset-0 opacity-[0.09] [--tile:3rem]" />
    </div>
  );
}
