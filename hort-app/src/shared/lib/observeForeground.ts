import { focusManager } from '@tanstack/react-query';

type FocusSource = {
  isFocused: () => boolean;
  subscribe: (listener: (focused: boolean) => void) => () => void;
};

// A route can stay focused while the application is suspended. Keep read
// lifetimes tied to both; each start owns its cancellation cleanup.
export function observeForeground(
  start: () => () => void,
  source: FocusSource = focusManager,
) {
  let cleanup: (() => void) | undefined;
  let active = false;
  const update = (focused: boolean) => {
    if (focused === active) return;
    active = focused;
    if (focused) cleanup = start();
    else {
      cleanup?.();
      cleanup = undefined;
    }
  };
  const unsubscribe = source.subscribe(update);
  update(source.isFocused());
  return () => {
    unsubscribe();
    update(false);
  };
}
