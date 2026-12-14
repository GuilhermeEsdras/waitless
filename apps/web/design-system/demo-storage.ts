import { THEME_KEY } from "@/lib/theme-script";

/**
 * Local storage that lasts as long as the page. The published design system shares its address with
 * the product, so without this an example ticket would show up as a real one on the visitor's home
 * page. Only the theme goes to the real storage, because it is the same choice in both places.
 */
export function installDemoStorage() {
  const real = window.localStorage;
  class DemoStorage {
    [key: string]: unknown;
    getItem(key: string) {
      if (key === THEME_KEY) return real.getItem(key);
      return Object.hasOwn(this, key) ? String(this[key]) : null;
    }
    setItem(key: string, value: string) {
      if (key === THEME_KEY) real.setItem(key, value);
      else this[key] = String(value);
    }
    removeItem(key: string) {
      if (key === THEME_KEY) real.removeItem(key);
      else delete this[key];
    }
    clear() {
      for (const key of Object.keys(this)) delete this[key];
    }
  }
  const storage = new DemoStorage();
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
  return storage as unknown as Storage;
}
