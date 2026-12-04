import { useState } from "react";

/**
 * True from the first time `isOpen` is true, and from then on. Lets a lazy
 * modal stay out of the bundle until first opened, then stay mounted so its
 * close animation and state behave as before.
 */
export function useOpenedOnce(isOpen: boolean): boolean {
  const [opened, setOpened] = useState(isOpen);
  if (isOpen && !opened) setOpened(true);
  return opened || isOpen;
}
