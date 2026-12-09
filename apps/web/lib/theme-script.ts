// Shared by the server layout (the inline script) and the client theme helpers in lib/theme.ts.
export type ThemePref = "system" | "light" | "dark";
export type Theme = "light" | "dark";

export const THEME_KEY = "waitless-theme";
export const THEME_EVENT = "waitless:theme";
const BROWSER_BAR = { light: "#f8f9fb", dark: "#0e1525" } as const;

/**
 * Runs in <head> before the first paint, so a stored choice never flashes the other theme. It
 * sets data-theme (what the tokens key on) and data-theme-pref, and keeps following the system
 * while the choice is "system".
 */
export const themeScript = `(()=>{const r=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),c=${JSON.stringify(BROWSER_BAR)};const a=()=>{let p="system";try{p=localStorage.getItem("${THEME_KEY}")||"system"}catch(e){}const t=p==="system"?(m.matches?"dark":"light"):p;r.dataset.theme=t;r.dataset.themePref=p;document.querySelectorAll('meta[name="theme-color"]').forEach(e=>e.setAttribute("content",c[t]))};a();window.__waitlessTheme=a;m.addEventListener("change",()=>{a();dispatchEvent(new Event("${THEME_EVENT}"))})})()`;

