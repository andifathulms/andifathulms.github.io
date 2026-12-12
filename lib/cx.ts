/** Join class names, skipping falsy parts. No merging: never pass two classes for the same property. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
