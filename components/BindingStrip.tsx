/** The folio band between the career record and the lab (DESIGN-SPEC §4.3, placement 4). */
export default function BindingStrip() {
  return (
    <div role="presentation" className="relative mt-(--section) h-12 border-y border-line text-ink">
      <span aria-hidden="true" className="pattern-folio inset-0 opacity-[0.07] [--tile:3rem]" />
    </div>
  );
}
