const SESSION_KEY_PREFIX = 'branchcraft_session_';
const ACTIVE_PLAY_KEY = 'branchcraft_active_play';

export interface ActivePlayPointer {
  storyId: string;
  sessionId: string;
}

export function getSavedSessionId(storyId: string): string | null {
  try {
    return window.localStorage.getItem(`${SESSION_KEY_PREFIX}${storyId}`);
  } catch {
    return null;
  }
}

export function saveSessionId(storyId: string, sessionId: string): void {
  try {
    window.localStorage.setItem(`${SESSION_KEY_PREFIX}${storyId}`, sessionId);
    window.localStorage.setItem(
      ACTIVE_PLAY_KEY,
      JSON.stringify({ storyId, sessionId } satisfies ActivePlayPointer),
    );
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function clearSavedSessionId(storyId: string): void {
  try {
    window.localStorage.removeItem(`${SESSION_KEY_PREFIX}${storyId}`);
    const active = getActivePlayPointer();
    if (active?.storyId === storyId) {
      window.localStorage.removeItem(ACTIVE_PLAY_KEY);
    }
  } catch {
    // ignore
  }
}

export function getActivePlayPointer(): ActivePlayPointer | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_PLAY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActivePlayPointer>;
    if (typeof parsed.storyId === 'string' && typeof parsed.sessionId === 'string') {
      return { storyId: parsed.storyId, sessionId: parsed.sessionId };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearActivePlayPointer(): void {
  try {
    window.localStorage.removeItem(ACTIVE_PLAY_KEY);
  } catch {
    // ignore
  }
}

export function formatItemLabel(key: string): string {
  return key
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
