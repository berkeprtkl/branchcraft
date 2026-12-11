import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  ChevronRight,
  Coins,
  Compass,
  Heart,
  History,
  Lock,
  RotateCcw,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { ApiError, sessionApi } from '../api/client';
import { useI18n } from '../contexts/I18nContext';
import type { PlaySessionStateDto } from '../types/story';
import {
  clearSavedSessionId,
  formatItemLabel,
  saveSessionId,
} from '../utils/sessionStorage';

interface StoryPlayerProps {
  storyId: string;
  initialSessionId: string | null;
  onExit: () => void;
}

interface DeltaFeedback {
  id: string;
  label: string;
  tone: 'positive' | 'negative' | 'neutral';
}

function computeDeltas(
  prev: PlaySessionStateDto | null,
  next: PlaySessionStateDto,
  hpLabel: string,
  goldLabel: string,
): DeltaFeedback[] {
  if (!prev || prev.sessionId !== next.sessionId) return [];
  const feedback: DeltaFeedback[] = [];

  const allStatKeys = new Set([
    ...Object.keys(prev.stats),
    ...Object.keys(next.stats),
  ]);

  for (const key of allStatKeys) {
    if (key === 'maxHp') continue;
    const before = prev.stats[key] ?? 0;
    const after = next.stats[key] ?? 0;
    const diff = after - before;
    if (diff !== 0) {
      const displayKey = key === 'hp' ? hpLabel : key === 'gold' ? goldLabel : key;
      feedback.push({
        id: `stat-${key}`,
        label: `${diff > 0 ? '+' : ''}${diff} ${displayKey}`,
        tone: diff > 0 ? 'positive' : 'negative',
      });
    }
  }

  for (const item of next.inventory) {
    if (!prev.inventory.includes(item)) {
      feedback.push({
        id: `add-${item}`,
        label: `+ ${formatItemLabel(item)}`,
        tone: 'positive',
      });
    }
  }

  for (const item of prev.inventory) {
    if (!next.inventory.includes(item)) {
      feedback.push({
        id: `rem-${item}`,
        label: `- ${formatItemLabel(item)}`,
        tone: 'neutral',
      });
    }
  }

  return feedback;
}

export function StoryPlayer({
  storyId,
  initialSessionId,
  onExit,
}: StoryPlayerProps) {
  const { lang, t } = useI18n();
  const [session, setSession] = useState<PlaySessionStateDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [choosingEdgeId, setChoosingEdgeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deltas, setDeltas] = useState<DeltaFeedback[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const startFreshSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    setDeltas([]);
    try {
      const fresh = await sessionApi.startSession(storyId);
      saveSessionId(storyId, fresh.sessionId);
      setSession(fresh);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('playerStartError'),
      );
    } finally {
      setLoading(false);
    }
  }, [storyId, t]);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setLoading(true);
      setError(null);
      setDeltas([]);

      if (initialSessionId) {
        try {
          const existing = await sessionApi.getSession(initialSessionId);
          if (!cancelled) {
            saveSessionId(storyId, existing.sessionId);
            setSession(existing);
            setLoading(false);
            return;
          }
        } catch (err) {
          if (err instanceof ApiError && err.status === 404) {
            clearSavedSessionId(storyId);
          }
        }
      }

      if (!cancelled) {
        await startFreshSession();
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [storyId, initialSessionId, startFreshSession]);

  // Dil değiştiğinde mevcut oturumu yeniden çekerek kilit nedenlerini/istatistik özetini güncel dilde al
  useEffect(() => {
    if (!session?.sessionId) return;
    let cancelled = false;
    sessionApi
      .getSession(session.sessionId)
      .then((refreshed) => {
        if (!cancelled) setSession(refreshed);
      })
      .catch(() => {
        // ignore background refresh error on lang change
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const handleChoose = async (edgeId: string) => {
    if (!session || choosingEdgeId) return;
    setChoosingEdgeId(edgeId);
    setError(null);

    try {
      const updated = await sessionApi.makeChoice(session.sessionId, edgeId);
      setDeltas(computeDeltas(session, updated, t('statHp'), t('statGold')));
      setSession(updated);
      saveSessionId(storyId, updated.sessionId);
    } catch (err) {
      if (err instanceof ApiError && err.details.length > 0) {
        setError(`${err.message} (${err.details.join(' · ')})`);
      } else {
        setError(err instanceof Error ? err.message : t('playerChoiceError'));
      }
    } finally {
      setChoosingEdgeId(null);
    }
  };

  if (loading && !session) {
    return (
      <div className="player-shell">
        <div className="empty-state">{t('playerLoadingScene')}</div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="player-shell">
        <div className="alert-banner alert-error">
          <div>{error ?? t('playerSessionError')}</div>
          <div className="inline-actions">
            <button className="btn btn-sm btn-primary" onClick={startFreshSession}>
              {t('lobbyRetry')}
            </button>
            <button className="btn btn-sm btn-ghost" onClick={onExit}>
              {t('playerBackToList')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hp = session.stats.hp;
  const maxHp = session.stats.maxHp ?? (hp !== undefined ? Math.max(hp, 100) : 100);
  const hpPercent = hp !== undefined && maxHp > 0 ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 0;
  const hpTone = hpPercent <= 25 ? 'critical' : hpPercent <= 55 ? 'warning' : 'healthy';

  const gold = session.stats.gold;
  const extraStats = Object.entries(session.stats).filter(
    ([key]) => key !== 'hp' && key !== 'maxHp' && key !== 'gold',
  );

  const sceneClass =
    session.status === 'DEFEATED'
      ? 'scene-card scene-defeated'
      : session.status === 'COMPLETED'
        ? 'scene-card scene-ending'
        : 'scene-card';

  return (
    <div className="player-shell">
      {/* ÜST KARAKTER HUD ÇUBUĞU */}
      <div className="hud-bar">
        <div className="hud-left">
          <button className="btn btn-ghost btn-sm" onClick={onExit}>
            <ArrowLeft size={15} />
            {t('playerBackToStories')}
          </button>
          <div className="hud-story-title">{session.storyTitle}</div>
        </div>

        <div className="hud-stats">
          {hp !== undefined && (
            <div className={`hud-hp-group tone-${hpTone}`} title={t('playerHpTitle')}>
              <div className="hud-hp-label">
                <Heart size={15} />
                <span>
                  {hp} / {maxHp}
                </span>
              </div>
              <div className="hp-track">
                <div className="hp-fill" style={{ width: `${hpPercent}%` }} />
              </div>
            </div>
          )}

          {gold !== undefined && (
            <div className="hud-pill hud-gold" title={t('playerGoldTitle')}>
              <Coins size={15} />
              <span>{t('playerGoldUnit', { val: gold })}</span>
            </div>
          )}

          {extraStats.map(([key, value]) => (
            <div key={key} className="hud-pill hud-custom">
              <span>{key}:</span>
              <strong>{value}</strong>
            </div>
          ))}

          <div className="hud-inventory" title={t('playerInventoryTitle')}>
            <Backpack size={15} className="inv-icon" />
            {session.inventory.length === 0 ? (
              <span className="inv-empty">{t('playerBagEmpty')}</span>
            ) : (
              <div className="inv-chips">
                {session.inventory.map((item) => (
                  <span
                    key={item}
                    className="inv-chip"
                    title={t('playerItemKeyTitle', { key: item })}
                  >
                    {formatItemLabel(item)}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="hud-right">
          <button
            className={`btn btn-ghost btn-sm ${showHistory ? 'active-toggle' : ''}`}
            onClick={() => setShowHistory((prev) => !prev)}
          >
            <History size={15} />
            {t('playerHistoryBtn', { count: session.visitedPath.length })}
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={startFreshSession}
            disabled={loading}
          >
            <RotateCcw size={14} />
            {t('playerRestartBtn')}
          </button>
        </div>
      </div>

      {/* ANA OYUN ALANI */}
      <div className={`player-layout ${showHistory ? 'with-history' : ''}`}>
        <div className="player-main">
          {error && (
            <div className="alert-banner alert-error">
              <div>{error}</div>
            </div>
          )}

          {deltas.length > 0 && (
            <div className="delta-strip" aria-live="polite">
              {deltas.map((delta) => (
                <span key={delta.id} className={`delta-pill delta-${delta.tone}`}>
                  {delta.label}
                </span>
              ))}
            </div>
          )}

          {/* SAHNE KARTI */}
          <article className={sceneClass}>
            <div className="scene-badge-row">
              {session.status === 'DEFEATED' ? (
                <span className="scene-tag tag-defeated">
                  <Skull size={14} /> {t('playerTagDefeated')}
                </span>
              ) : session.currentScene.nodeType === 'START' ? (
                <span className="scene-tag tag-start">
                  <Compass size={14} /> {t('playerTagStart')}
                </span>
              ) : session.currentScene.nodeType === 'ENDING' ? (
                <span className="scene-tag tag-ending">
                  <Trophy size={14} /> {t('playerTagEnding')}
                </span>
              ) : (
                <span className="scene-tag tag-normal">
                  <Sparkles size={14} />{' '}
                  {t('playerTagNormal', { step: session.visitedPath.length })}
                </span>
              )}
            </div>

            <h1 className="scene-title">{session.currentScene.title}</h1>
            <p className="scene-content">{session.currentScene.content}</p>
          </article>

          {/* DEFEATED KARTI */}
          {session.status === 'DEFEATED' && (
            <section className="outcome-card outcome-defeated">
              <div className="outcome-header">
                <Skull size={28} />
                <div>
                  <h2>{t('playerDefeatedTitle')}</h2>
                  <p>{t('playerDefeatedDesc')}</p>
                </div>
              </div>
              <div className="outcome-actions">
                <button className="btn btn-primary" onClick={startFreshSession}>
                  <RotateCcw size={16} />
                  {t('playerPlayAgain')}
                </button>
                <button className="btn btn-ghost" onClick={onExit}>
                  {t('playerBackToList')}
                </button>
              </div>
            </section>
          )}

          {/* COMPLETED & GERÇEK %X İSTATİSTİK KARTI */}
          {session.status === 'COMPLETED' && session.endingStats && (
            <section className="outcome-card outcome-completed">
              <div className="outcome-header">
                <Trophy size={28} />
                <div>
                  <span className="eyebrow">{t('playerStatsEyebrow')}</span>
                  <h2>{session.endingStats.summaryText}</h2>
                  <p>
                    {t('playerStatsDetail', {
                      total: session.endingStats.totalCompletedSessions,
                      reached: session.endingStats.reachedCount,
                      title: session.endingStats.reachedEndingTitle,
                    })}
                  </p>
                </div>
              </div>

              <div className="ending-breakdown-list">
                {session.endingStats.allEndings.map((item) => (
                  <div
                    key={item.endingNodeId}
                    className={`ending-bar-row ${item.currentEnding ? 'is-current' : ''}`}
                  >
                    <div className="ending-bar-meta">
                      <span>
                        {item.endingTitle}
                        {item.currentEnding && (
                          <strong className="current-pill">
                            {t('playerYourEnding')}
                          </strong>
                        )}
                      </span>
                      <span className="ending-bar-pct">
                        %{item.percentage} ({item.reachedCount})
                      </span>
                    </div>
                    <div className="ending-bar-track">
                      <div
                        className="ending-bar-fill"
                        style={{ width: `${Math.max(item.percentage, 2)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="outcome-actions">
                <button className="btn btn-primary" onClick={startFreshSession}>
                  <RotateCcw size={16} />
                  {t('playerDiscoverOtherEnding')}
                </button>
                <button className="btn btn-ghost" onClick={onExit}>
                  {t('playerBackToList')}
                </button>
              </div>
            </section>
          )}

          {/* SEÇİMLER LİSTESİ (DEVAM EDEN OTURUMLAR) */}
          {session.status === 'IN_PROGRESS' && (
            <section className="choices-section">
              <h3 className="choices-heading">{t('playerWhatWillYouDo')}</h3>
              {session.choices.length === 0 ? (
                <div className="alert-banner alert-error">
                  {t('playerDeadEndWarn')}
                </div>
              ) : (
                <div className="choices-list">
                  {session.choices.map((choice, index) => {
                    const isBusy = choosingEdgeId === choice.edgeId;

                    if (!choice.unlocked) {
                      return (
                        <div
                          key={choice.edgeId}
                          className="choice-card choice-locked"
                          aria-disabled="true"
                        >
                          <div className="choice-main-row">
                            <span className="choice-index locked-icon">
                              <Lock size={15} />
                            </span>
                            <span className="choice-label">{choice.label}</span>
                          </div>
                          <div className="lock-reasons">
                            {choice.unmetReasons.map((reason) => (
                              <span key={reason} className="lock-reason-pill">
                                <Lock size={12} /> {reason}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={choice.edgeId}
                        className="choice-card choice-unlocked"
                        disabled={choosingEdgeId !== null}
                        onClick={() => handleChoose(choice.edgeId)}
                      >
                        <div className="choice-main-row">
                          <span className="choice-index">{index + 1}</span>
                          <span className="choice-label">
                            {isBusy ? t('playerProcessing') : choice.label}
                          </span>
                          <ChevronRight size={18} className="choice-arrow" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>

        {/* YOL GEÇMİŞİ ÇEKMECESİ */}
        {showHistory && (
          <aside className="history-panel">
            <h3>{t('playerPathHistory')}</h3>
            <ol className="history-timeline">
              {session.visitedPath.map((step, idx) => (
                <li key={`${step.nodeId}-${idx}`} className="history-step">
                  <span className="history-dot">{idx + 1}</span>
                  <div>
                    {step.viaEdgeLabel && (
                      <div className="history-edge">↳ {step.viaEdgeLabel}</div>
                    )}
                    <div className="history-node">{step.nodeTitle}</div>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        )}
      </div>
    </div>
  );
}
