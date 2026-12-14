/** The line as dots, one per person, with a count for the ones that do not fit. Decoration: say the number in text. */
export function PeopleDots({ count, max, className = "" }: { count: number; max: number; className?: string }) {
  return (
    <span aria-hidden className={`people-dots ${className}`}>
      {Array.from({ length: Math.min(count, max) }, (_, i) => (
        <span key={i} />
      ))}
      {count > max && <b>+{count - max}</b>}
    </span>
  );
}
