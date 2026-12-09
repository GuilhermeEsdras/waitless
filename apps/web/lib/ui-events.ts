// Window events the landing scene listens to, so the header, the menu and the 3D background
// can react to each other without sharing React state.
export const MENU_EVENT = "waitless:menu";

export type MenuEventDetail = { open: boolean };

export const emitMenu = (open: boolean) =>
  window.dispatchEvent(new CustomEvent<MenuEventDetail>(MENU_EVENT, { detail: { open } }));
