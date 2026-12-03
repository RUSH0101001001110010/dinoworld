import { useSyncExternalStore } from 'react';
import { DINOSAURS, type DinoId } from '../data/dinosaurs';

const KEY = 'dinoworld.progress.v1';

export interface Progress {
  collected: DinoId[];
  hatched: DinoId[];
  soundOn: boolean;
  voiceOn: boolean;
  introSeen: boolean;
  reunionSeen: boolean;
}

const DEFAULT: Progress = {
  collected: [],
  hatched: [],
  soundOn: true,
  voiceOn: true,
  introSeen: false,
  reunionSeen: false,
};

const validIds = new Set(DINOSAURS.map((d) => d.id));

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    const p = JSON.parse(raw) as Partial<Progress>;
    return {
      ...DEFAULT,
      ...p,
      collected: (p.collected ?? []).filter((id) => validIds.has(id)),
      hatched: (p.hatched ?? []).filter((id) => validIds.has(id)),
    };
  } catch {
    return { ...DEFAULT };
  }
}

let state: Progress = load();
const listeners = new Set<() => void>();

function set(next: Progress) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ }
  listeners.forEach((l) => l());
}

export const progress = {
  get: () => state,
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  markHatched(id: DinoId) {
    if (!state.hatched.includes(id)) set({ ...state, hatched: [...state.hatched, id] });
  },
  collect(id: DinoId) {
    if (state.collected.includes(id)) return;
    set({ ...state, collected: [...state.collected, id], hatched: state.hatched.includes(id) ? state.hatched : [...state.hatched, id] });
  },
  isCollected: (id: DinoId) => state.collected.includes(id),
  /** next baby that hasn't been befriended yet, in story order */
  nextMissing(): DinoId | null {
    return DINOSAURS.find((d) => !state.collected.includes(d.id))?.id ?? null;
  },
  setSound(on: boolean) { set({ ...state, soundOn: on }); },
  setVoice(on: boolean) { set({ ...state, voiceOn: on }); },
  setIntroSeen() { if (!state.introSeen) set({ ...state, introSeen: true }); },
  setReunionSeen() { if (!state.reunionSeen) set({ ...state, reunionSeen: true }); },
  reset() { set({ ...DEFAULT, soundOn: state.soundOn, voiceOn: state.voiceOn }); },
};

export function useProgress(): Progress {
  return useSyncExternalStore(progress.subscribe, progress.get, progress.get);
}
