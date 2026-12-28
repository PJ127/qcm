import { useSyncExternalStore } from "react";

// Same width as in the style sheets.
const query = window.matchMedia?.("(min-width: 1000px)");

const subscribe = (onChange) => {
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
};

// True on a computer, where the page has two sides.
export default function useIsWide() {
  return useSyncExternalStore(subscribe, () => query?.matches ?? false);
}
