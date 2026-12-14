// Storybook builds with Vite, which lists files at build time.
interface ImportMeta {
  glob(pattern: string): Record<string, unknown>;
}
