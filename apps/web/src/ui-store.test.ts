import { beforeEach, expect, it, vi } from "vitest";
import { setMuted, toggleMuted, uiStore } from "./ui-store";

const stored = new Map<string, string>();

beforeEach(() => {
  stored.clear();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  });
  setMuted(false);
});

it("toggles mute and remembers it for the session", () => {
  expect(uiStore.state.muted).toBe(false);
  toggleMuted();
  expect(uiStore.state.muted).toBe(true);
  expect(stored.get("tilchi_muted")).toBe("yes");
  toggleMuted();
  expect(uiStore.state.muted).toBe(false);
  expect(stored.get("tilchi_muted")).toBe("no");
});

it("notifies subscribers when mute changes", () => {
  const seen: boolean[] = [];
  const subscription = uiStore.subscribe((state) => seen.push(state.muted));
  setMuted(true);
  setMuted(true);
  subscription.unsubscribe();
  setMuted(false);
  expect(seen).toEqual([true]);
});
