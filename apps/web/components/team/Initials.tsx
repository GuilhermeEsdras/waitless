/** "Marina Duarte" reads MD, "bruno@example.com" reads B. Decoration: the full name is always beside it. */
export function initials(name: string): string {
  const words = name.split("@")[0].split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => [...word][0].toLocaleUpperCase()).join("");
}

export function Initials({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="grid size-11 place-items-center rounded-full bg-fg/8 text-sm font-semibold text-fg select-none"
    >
      {initials(name)}
    </span>
  );
}
