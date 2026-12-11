import {
  Backpack,
  BookOpen,
  Coins,
  GitBranch,
  Heart,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import type { StorySummaryDto } from '../types/story';
import { formatItemLabel, getSavedSessionId } from '../utils/sessionStorage';

interface StoryLobbyProps {
  stories: StorySummaryDto[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onPlayStory: (storyId: string, resumeSessionId?: string | null) => void;
  onOpenStudio: (storyId: string) => void;
}

export function StoryLobby({
  stories,
  loading,
  error,
  onRefresh,
  onPlayStory,
  onOpenStudio,
}: StoryLobbyProps) {
  const { t } = useI18n();

  return (
    <section className="lobby-container">
      <div className="lobby-hero">
        <div>
          <span className="eyebrow">{t('lobbyEyebrow')}</span>
          <h1>{t('lobbyTitle')}</h1>
          <p>{t('lobbySubtitle')}</p>
        </div>
        <button className="btn btn-ghost" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          {t('lobbyRefresh')}
        </button>
      </div>

      {error && (
        <div className="alert-banner alert-error">
          <div>
            <strong>{t('lobbyBackendError')}</strong> {error}
          </div>
          <button className="btn btn-sm btn-ghost" onClick={onRefresh}>
            {t('lobbyRetry')}
          </button>
        </div>
      )}

      {loading && stories.length === 0 ? (
        <div className="empty-state">{t('lobbyLoading')}</div>
      ) : stories.length === 0 ? (
        <div className="empty-state">
          <BookOpen size={36} />
          <h3>{t('lobbyEmptyTitle')}</h3>
          <p>{t('lobbyEmptyDesc')}</p>
        </div>
      ) : (
        <div className="story-grid">
          {stories.map((story) => {
            const savedSessionId = getSavedSessionId(story.id);
            const hp = story.initialStats?.hp;
            const gold = story.initialStats?.gold;

            return (
              <article key={story.id} className="story-card">
                <div className="story-card-header">
                  <h2>{story.title}</h2>
                  <span className="story-meta-pill">
                    <GitBranch size={13} />
                    {t('lobbyMetaCounts', {
                      nodes: story.nodeCount,
                      edges: story.edgeCount,
                    })}
                  </span>
                </div>

                <p className="story-card-desc">
                  {story.description || t('lobbyNoDesc')}
                </p>

                <div className="story-preview-stats">
                  {hp !== undefined && (
                    <span className="mini-badge badge-hp">
                      <Heart size={13} /> {t('lobbyHpUnit', { val: hp })}
                    </span>
                  )}
                  {gold !== undefined && (
                    <span className="mini-badge badge-gold">
                      <Coins size={13} /> {t('lobbyGoldUnit', { val: gold })}
                    </span>
                  )}
                  {story.initialInventory.length > 0 && (
                    <span className="mini-badge badge-item">
                      <Backpack size={13} />{' '}
                      {story.initialInventory.map(formatItemLabel).join(', ')}
                    </span>
                  )}
                </div>

                <div className="story-card-actions">
                  {savedSessionId ? (
                    <>
                      <button
                        className="btn btn-primary"
                        onClick={() => onPlayStory(story.id, savedSessionId)}
                      >
                        <Play size={15} />
                        {t('lobbyResume')}
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => onPlayStory(story.id, null)}
                        title={t('lobbyRestartTitle')}
                      >
                        <RotateCcw size={15} />
                        {t('lobbyRestart')}
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn btn-primary"
                      onClick={() => onPlayStory(story.id, null)}
                    >
                      <Play size={15} />
                      {t('lobbyStart')}
                    </button>
                  )}

                  <button
                    className="btn btn-ghost btn-icon-right"
                    onClick={() => onOpenStudio(story.id)}
                    title={t('lobbyStudioTitle')}
                  >
                    <Pencil size={14} />
                    {t('lobbyStudioBtn')}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
