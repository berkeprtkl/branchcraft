import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Globe, Layers, Moon, Sparkles, Sun } from 'lucide-react';
import { storyApi } from './api/client';
import { StoryLobby } from './components/StoryLobby';
import { StoryPlayer } from './components/StoryPlayer';
import { StoryStudio } from './components/studio/StoryStudio';
import { useI18n } from './contexts/I18nContext';
import { useTheme } from './contexts/ThemeContext';
import type { StorySummaryDto } from './types/story';
import {
  clearActivePlayPointer,
  getActivePlayPointer,
} from './utils/sessionStorage';

type AppMode = 'player' | 'studio';

interface ActivePlayState {
  storyId: string;
  sessionId: string | null;
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLang, t } = useI18n();

  const [mode, setMode] = useState<AppMode>('player');
  const [stories, setStories] = useState<StorySummaryDto[]>([]);
  const [storiesLoading, setStoriesLoading] = useState(true);
  const [storiesError, setStoriesError] = useState<string | null>(null);

  // Sayfa yenilendiğinde devam eden oyun varsa doğrudan kaldığı sahneye döner
  const [activePlay, setActivePlay] = useState<ActivePlayState | null>(() => {
    const saved = getActivePlayPointer();
    return saved ? { storyId: saved.storyId, sessionId: saved.sessionId } : null;
  });

  const [studioStoryId, setStudioStoryId] = useState<string | null>(null);

  const loadStories = useCallback(async () => {
    setStoriesLoading(true);
    setStoriesError(null);
    try {
      const list = await storyApi.listStories();
      setStories(list);
    } catch (err) {
      setStoriesError(
        err instanceof Error ? err.message : t('lobbyLoadError'),
      );
    } finally {
      setStoriesLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  const handlePlayStory = (storyId: string, resumeSessionId?: string | null) => {
    setMode('player');
    setActivePlay({
      storyId,
      sessionId: resumeSessionId ?? null,
    });
  };

  const handleExitPlayer = () => {
    clearActivePlayPointer();
    setActivePlay(null);
    loadStories();
  };

  const handleOpenStudio = (storyId?: string) => {
    clearActivePlayPointer();
    setActivePlay(null);
    setStudioStoryId(storyId ?? stories[0]?.id ?? null);
    setMode('studio');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          className="brand-button"
          onClick={() => {
            clearActivePlayPointer();
            setActivePlay(null);
            setMode('player');
            loadStories();
          }}
        >
          <Sparkles size={18} className="brand-icon" />
          <span className="brand">
            Branch<span>craft</span>
          </span>
        </button>

        <nav className="mode-tabs" aria-label="Modes">
          <button
            className={`mode-tab ${mode === 'player' ? 'active' : ''}`}
            onClick={() => setMode('player')}
          >
            <BookOpen size={15} />
            {t('navPlayer')}
          </button>
          <button
            className={`mode-tab ${mode === 'studio' ? 'active' : ''}`}
            onClick={() => handleOpenStudio(studioStoryId ?? undefined)}
          >
            <Layers size={15} />
            {t('navStudio')}
          </button>
        </nav>

        <div className="topbar-controls">
          <button
            className="icon-btn-pill"
            onClick={toggleLang}
            title={t('langSwitchLabel')}
            aria-label={t('langSwitchLabel')}
          >
            <Globe size={14} />
            <span>{lang.toUpperCase()}</span>
          </button>

          <button
            className="icon-btn-pill"
            onClick={toggleTheme}
            title={theme === 'dark' ? t('themeToLight') : t('themeToDark')}
            aria-label={theme === 'dark' ? t('themeToLight') : t('themeToDark')}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      <main className="app-content">
        {mode === 'player' ? (
          activePlay ? (
            <StoryPlayer
              key={`${activePlay.storyId}-${activePlay.sessionId ?? 'new'}`}
              storyId={activePlay.storyId}
              initialSessionId={activePlay.sessionId}
              onExit={handleExitPlayer}
            />
          ) : (
            <StoryLobby
              stories={stories}
              loading={storiesLoading}
              error={storiesError}
              onRefresh={loadStories}
              onPlayStory={handlePlayStory}
              onOpenStudio={handleOpenStudio}
            />
          )
        ) : (
          <StoryStudio
            stories={stories}
            initialStoryId={studioStoryId}
            onStoriesChanged={loadStories}
            onPlayStory={(storyId) => handlePlayStory(storyId, null)}
          />
        )}
      </main>
    </div>
  );
}

export default App;
