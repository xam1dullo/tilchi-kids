import { createStore } from "@tanstack/store";

// Shared UI preferences for the play session. Mute lives here so every screen
// (header, lessons, mini-games, training) reads and toggles the same value.
export type UiState = {
  muted: boolean;
};

function initialMuted() {
  try {
    return sessionStorage.getItem("tilchi_muted") === "yes";
  } catch {
    return false;
  }
}

export const uiStore = createStore<UiState>({ muted: typeof window === "undefined" ? false : initialMuted() });

export function setMuted(muted: boolean) {
  uiStore.setState((state) => (state.muted === muted ? state : { ...state, muted }));
  try {
    sessionStorage.setItem("tilchi_muted", muted ? "yes" : "no");
  } catch {
    /* private mode */
  }
}

export function toggleMuted() {
  setMuted(!uiStore.state.muted);
}
