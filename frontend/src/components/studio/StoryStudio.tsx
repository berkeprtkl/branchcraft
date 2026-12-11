import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Play,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { storyApi } from '../../api/client';
import { useI18n } from '../../contexts/I18nContext';
import { useTheme, type ThemeMode } from '../../contexts/ThemeContext';
import type {
  GraphValidationResult,
  NodeType,
  RuleCondition,
  RuleEffect,
  SaveStoryGraphRequest,
  StoryEdgeDto,
  StoryGraphDto,
  StoryNodeDto,
  StorySummaryDto,
} from '../../types/story';
import { StorySceneNode, type StoryFlowNode } from './StorySceneNode';
import {
  StudioInspector,
  type StoryChoiceEdgeData,
  type StoryFlowEdge,
} from './StudioInspector';

interface StoryStudioProps {
  stories: StorySummaryDto[];
  initialStoryId: string | null;
  onStoriesChanged: () => void;
  onPlayStory: (storyId: string) => void;
}

const NODE_TYPES = {
  storyScene: StorySceneNode,
};

function formatEdgeCanvasLabel(
  data: StoryChoiceEdgeData,
  fallbackLabel: string,
): string {
  const raw = data.label?.trim() || fallbackLabel;
  const short = raw.length > 32 ? `${raw.slice(0, 30)}…` : raw;
  const prefix = data.conditions.length > 0 ? '🔒 ' : '';
  const suffix = data.effects.length > 0 ? ' ⚡' : '';
  return `${prefix}${short}${suffix}`;
}

function buildFlowEdge(
  dto: StoryEdgeDto,
  theme: ThemeMode,
  fallbackLabel: string,
  selected = false,
): StoryFlowEdge {
  const data: StoryChoiceEdgeData = {
    label: dto.label,
    displayOrder: dto.displayOrder,
    conditions: dto.conditions ?? [],
    effects: dto.effects ?? [],
  };
  const hasConditions = data.conditions.length > 0;
  const strokeColor = selected
    ? theme === 'light'
      ? '#6344e5'
      : '#a78bfa'
    : hasConditions
      ? '#d97706'
      : theme === 'light'
        ? '#94a3b8'
        : '#64748b';

  return {
    id: dto.id,
    source: dto.sourceNodeId,
    target: dto.targetNodeId,
    label: formatEdgeCanvasLabel(data, fallbackLabel),
    type: 'smoothstep',
    animated: selected,
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 18,
      height: 18,
      color: strokeColor,
    },
    style: {
      stroke: strokeColor,
      strokeWidth: selected ? 2.5 : 1.8,
    },
    labelStyle: {
      fill: theme === 'light' ? '#1e293b' : '#e2e8f0',
      fontSize: 11,
      fontWeight: 600,
    },
    labelBgStyle: {
      fill: theme === 'light' ? '#ffffff' : '#131624',
      fillOpacity: 0.94,
      stroke: hasConditions
        ? '#d97706'
        : theme === 'light'
          ? '#cbd5e1'
          : '#334155',
      strokeWidth: 1,
    },
    labelBgPadding: [6, 4],
    labelBgBorderRadius: 6,
    data,
  };
}

function StoryStudioCanvas({
  stories,
  initialStoryId,
  onStoriesChanged,
  onPlayStory,
}: StoryStudioProps) {
  const { fitView, setCenter } = useReactFlow();
  const { theme } = useTheme();
  const { t } = useI18n();

  const [activeStoryId, setActiveStoryId] = useState<string | null>(
    initialStoryId ?? stories[0]?.id ?? null,
  );
  const [storyTitle, setStoryTitle] = useState('');
  const [storyDescription, setStoryDescription] = useState('');
  const [initialStats, setInitialStats] = useState<Record<string, number>>({
    hp: 100,
    maxHp: 100,
    gold: 15,
  });
  const [initialInventory, setInitialInventory] = useState<string[]>([]);

  const [nodes, setNodes, onNodesChange] = useNodesState<StoryFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<StoryFlowEdge>([]);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationResult, setValidationResult] =
    useState<GraphValidationResult | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newStoryTitle, setNewStoryTitle] = useState('');
  const [newStoryDesc, setNewStoryDesc] = useState('');

  useEffect(() => {
    if (!activeStoryId && stories.length > 0) {
      setActiveStoryId(stories[0].id);
    }
  }, [activeStoryId, stories]);

  const hydrateGraph = useCallback(
    (graph: StoryGraphDto) => {
      setStoryTitle(graph.title);
      setStoryDescription(graph.description ?? '');
      setInitialStats(graph.initialStats ?? {});
      setInitialInventory(graph.initialInventory ?? []);

      const outgoingMap = new Map<string, number>();
      for (const edge of graph.edges) {
        outgoingMap.set(
          edge.sourceNodeId,
          (outgoingMap.get(edge.sourceNodeId) ?? 0) + 1,
        );
      }

      const flowNodes: StoryFlowNode[] = graph.nodes.map((n) => ({
        id: n.id,
        type: 'storyScene',
        position: { x: n.posX, y: n.posY },
        data: {
          nodeType: n.nodeType,
          title: n.title,
          content: n.content,
          isInvalid: false,
          outgoingCount: outgoingMap.get(n.id) ?? 0,
        },
      }));

      const flowEdges: StoryFlowEdge[] = graph.edges.map((e) =>
        buildFlowEdge(e, theme, t('studioDefaultChoice'), false),
      );

      setNodes(flowNodes);
      setEdges(flowEdges);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setValidationResult(null);
      setDirty(false);
      setErrorMessage(null);

      window.setTimeout(() => {
        fitView({ padding: 0.2, duration: 250 });
      }, 40);
    },
    [fitView, setEdges, setNodes, t, theme],
  );

  useEffect(() => {
    if (!activeStoryId) return;
    let cancelled = false;

    async function loadGraph() {
      setLoading(true);
      setErrorMessage(null);
      try {
        const graph = await storyApi.getStoryGraph(activeStoryId!);
        if (!cancelled) {
          hydrateGraph(graph);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error ? err.message : t('studioLoadGraphError'),
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadGraph();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStoryId]);

  const decoratedNodes = useMemo(() => {
    const invalidSet = new Set(validationResult?.invalidNodeIds ?? []);
    const outgoingCount = new Map<string, number>();
    for (const edge of edges) {
      outgoingCount.set(edge.source, (outgoingCount.get(edge.source) ?? 0) + 1);
    }

    return nodes.map((n) => ({
      ...n,
      selected: n.id === selectedNodeId,
      data: {
        ...n.data,
        isInvalid: invalidSet.has(n.id),
        outgoingCount: outgoingCount.get(n.id) ?? 0,
      },
    }));
  }, [nodes, edges, selectedNodeId, validationResult]);

  const decoratedEdges = useMemo(() => {
    const fallback = t('studioDefaultChoice');
    return edges.map((e) => {
      const data: StoryChoiceEdgeData = e.data ?? {
        label: fallback,
        displayOrder: 0,
        conditions: [],
        effects: [],
      };
      const isSelected = e.id === selectedEdgeId;
      const hasConditions = data.conditions.length > 0;
      const strokeColor = isSelected
        ? theme === 'light'
          ? '#6344e5'
          : '#a78bfa'
        : hasConditions
          ? '#d97706'
          : theme === 'light'
            ? '#94a3b8'
            : '#64748b';

      return {
        ...e,
        selected: isSelected,
        animated: isSelected,
        label: formatEdgeCanvasLabel(data, fallback),
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 18,
          height: 18,
          color: strokeColor,
        },
        style: {
          stroke: strokeColor,
          strokeWidth: isSelected ? 2.6 : 1.8,
        },
        labelStyle: {
          fill: theme === 'light' ? '#1e293b' : '#e2e8f0',
          fontSize: 11,
          fontWeight: 600,
        },
        labelBgStyle: {
          fill: theme === 'light' ? '#ffffff' : '#131624',
          fillOpacity: 0.94,
          stroke: isSelected
            ? theme === 'light'
              ? '#6344e5'
              : '#a78bfa'
            : hasConditions
              ? '#d97706'
              : theme === 'light'
                ? '#cbd5e1'
                : '#334155',
          strokeWidth: isSelected ? 1.5 : 1,
        },
      };
    });
  }, [edges, selectedEdgeId, t, theme]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) ?? null,
    [edges, selectedEdgeId],
  );

  const buildSavePayload = useCallback((): SaveStoryGraphRequest => {
    const nodeDtos: StoryNodeDto[] = nodes.map((n) => ({
      id: n.id,
      nodeType: n.data.nodeType,
      title: n.data.title.trim() || t('nodeUntitled'),
      content: n.data.content ?? '',
      posX: Math.round(n.position.x),
      posY: Math.round(n.position.y),
    }));

    const edgeDtos: StoryEdgeDto[] = edges.map((e, idx) => ({
      id: e.id,
      sourceNodeId: e.source,
      targetNodeId: e.target,
      label: e.data?.label?.trim() || t('studioDefaultChoice'),
      displayOrder: e.data?.displayOrder ?? idx,
      conditions: e.data?.conditions ?? [],
      effects: e.data?.effects ?? [],
    }));

    return {
      title: storyTitle.trim() || t('studioUntitledStory'),
      description: storyDescription,
      initialStats,
      initialInventory,
      nodes: nodeDtos,
      edges: edgeDtos,
    };
  }, [
    nodes,
    edges,
    storyTitle,
    storyDescription,
    initialStats,
    initialInventory,
    t,
  ]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      const newEdgeId = crypto.randomUUID();
      const outgoingCount = edges.filter(
        (e) => e.source === connection.source,
      ).length;

      const dto: StoryEdgeDto = {
        id: newEdgeId,
        sourceNodeId: connection.source,
        targetNodeId: connection.target,
        label: t('studioNewChoice'),
        displayOrder: outgoingCount,
        conditions: [],
        effects: [],
      };

      const flowEdge = buildFlowEdge(dto, theme, t('studioDefaultChoice'), true);
      setEdges((eds) => addEdge(flowEdge, eds));
      setSelectedNodeId(null);
      setSelectedEdgeId(newEdgeId);
      setDirty(true);
      setValidationResult(null);
    },
    [edges, setEdges, t, theme],
  );

  const handleAddScene = (nodeType: NodeType) => {
    const newId = crypto.randomUUID();
    const offset = (nodes.length % 6) * 35;
    const maxX = nodes.reduce((acc, n) => Math.max(acc, n.position.x), 80);
    const posX = nodes.length === 0 ? 120 : maxX + 120 + offset;
    const posY = 140 + offset;

    const defaultTitle =
      nodeType === 'START'
        ? t('studioNewStartTitle')
        : nodeType === 'ENDING'
          ? t('studioNewEndingTitle')
          : t('studioNewSceneTitle', { num: nodes.length + 1 });

    const newNode: StoryFlowNode = {
      id: newId,
      type: 'storyScene',
      position: { x: posX, y: posY },
      data: {
        nodeType,
        title: defaultTitle,
        content: t('studioNewSceneContent'),
        isInvalid: false,
        outgoingCount: 0,
      },
    };

    setNodes((nds) => [...nds, newNode]);
    setSelectedEdgeId(null);
    setSelectedNodeId(newId);
    setDirty(true);
    setValidationResult(null);

    window.setTimeout(() => {
      setCenter(posX + 120, posY + 60, { zoom: 0.9, duration: 250 });
    }, 30);
  };

  const handleUpdateStoryMeta = (patch: {
    title?: string;
    description?: string;
    initialStats?: Record<string, number>;
    initialInventory?: string[];
  }) => {
    if (patch.title !== undefined) setStoryTitle(patch.title);
    if (patch.description !== undefined) setStoryDescription(patch.description);
    if (patch.initialStats !== undefined) setInitialStats(patch.initialStats);
    if (patch.initialInventory !== undefined)
      setInitialInventory(patch.initialInventory);
    setDirty(true);
  };

  const handleUpdateNode = (
    nodeId: string,
    patch: Partial<{ nodeType: NodeType; title: string; content: string }>,
  ) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    );
    setDirty(true);
    if (patch.nodeType) {
      setValidationResult(null);
    }
  };

  const handleDeleteNode = (nodeId: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) =>
      eds.filter((e) => e.source !== nodeId && e.target !== nodeId),
    );
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
    setDirty(true);
    setValidationResult(null);
  };

  const handleUpdateEdge = (
    edgeId: string,
    patch: Partial<{
      label: string;
      displayOrder: number;
      conditions: RuleCondition[];
      effects: RuleEffect[];
    }>,
  ) => {
    setEdges((eds) =>
      eds.map((e) => {
        if (e.id !== edgeId) return e;
        const nextData: StoryChoiceEdgeData = {
          label: patch.label ?? e.data?.label ?? '',
          displayOrder: patch.displayOrder ?? e.data?.displayOrder ?? 0,
          conditions: patch.conditions ?? e.data?.conditions ?? [],
          effects: patch.effects ?? e.data?.effects ?? [],
        };
        return {
          ...e,
          label: formatEdgeCanvasLabel(nextData, t('studioDefaultChoice')),
          data: nextData,
        };
      }),
    );
    setDirty(true);
  };

  const handleDeleteEdge = (edgeId: string) => {
    setEdges((eds) => eds.filter((e) => e.id !== edgeId));
    if (selectedEdgeId === edgeId) setSelectedEdgeId(null);
    setDirty(true);
    setValidationResult(null);
  };

  const handleSave = async (): Promise<boolean> => {
    if (!activeStoryId) return false;
    setSaving(true);
    setErrorMessage(null);
    try {
      const saved = await storyApi.saveStoryGraph(
        activeStoryId,
        buildSavePayload(),
      );
      setStoryTitle(saved.title);
      setDirty(false);
      onStoriesChanged();
      showToast(t('studioSavedToast'));
      return true;
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t('studioSaveGraphError'),
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleValidate = async () => {
    setValidating(true);
    setErrorMessage(null);
    try {
      const result = await storyApi.validateDraftGraph(buildSavePayload());
      setValidationResult(result);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t('studioValidateError'),
      );
    } finally {
      setValidating(false);
    }
  };

  const handlePlayNow = async () => {
    if (!activeStoryId) return;
    if (dirty) {
      const ok = await handleSave();
      if (!ok) return;
    }
    onPlayStory(activeStoryId);
  };

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStoryTitle.trim()) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      const created = await storyApi.createStory({
        title: newStoryTitle.trim(),
        description: newStoryDesc.trim(),
      });
      setShowCreateModal(false);
      setNewStoryTitle('');
      setNewStoryDesc('');
      onStoriesChanged();
      setActiveStoryId(created.id);
      hydrateGraph(created);
      showToast(t('studioCreatedToast', { title: created.title }));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t('studioCreateError'),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStory = async () => {
    if (!activeStoryId) return;
    const confirmed = window.confirm(
      t('studioDeleteConfirm', { title: storyTitle }),
    );
    if (!confirmed) return;

    try {
      await storyApi.deleteStory(activeStoryId);
      onStoriesChanged();
      const remaining = stories.filter((s) => s.id !== activeStoryId);
      setActiveStoryId(remaining[0]?.id ?? null);
      if (remaining.length === 0) {
        setNodes([]);
        setEdges([]);
      }
      showToast(t('studioDeletedToast'));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t('studioDeleteError'),
      );
    }
  };

  const focusNodeById = (nodeId: string) => {
    const target = nodes.find((n) => n.id === nodeId);
    if (!target) return;
    setSelectedEdgeId(null);
    setSelectedNodeId(nodeId);
    setCenter(target.position.x + 120, target.position.y + 50, {
      zoom: 1,
      duration: 300,
    });
  };

  const hasStartNode = nodes.some((n) => n.data.nodeType === 'START');

  return (
    <div className="studio-shell">
      {/* ÜST STÜDYO ARAÇ ÇUBUĞU */}
      <div className="studio-toolbar">
        <div className="studio-toolbar-group">
          <select
            className="form-control form-control-sm studio-story-select"
            value={activeStoryId ?? ''}
            onChange={(e) => {
              if (dirty && !window.confirm(t('studioSwitchConfirm'))) {
                return;
              }
              setActiveStoryId(e.target.value);
            }}
            aria-label={t('studioSelectStoryAria')}
          >
            {stories.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus size={14} /> {t('studioNewStoryBtn')}
          </button>
        </div>

        <div className="studio-toolbar-group">
          {!hasStartNode && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => handleAddScene('START')}
            >
              <Compass size={14} /> {t('studioAddStart')}
            </button>
          )}
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => handleAddScene('NORMAL')}
            disabled={!activeStoryId}
          >
            <Sparkles size={14} /> {t('studioAddNormal')}
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => handleAddScene('ENDING')}
            disabled={!activeStoryId}
          >
            <Trophy size={14} /> {t('studioAddEnding')}
          </button>
        </div>

        <div className="studio-toolbar-group">
          {dirty && <span className="dirty-pill">{t('studioDirty')}</span>}

          <button
            className="btn btn-secondary btn-sm"
            onClick={handleValidate}
            disabled={!activeStoryId || validating}
          >
            <ShieldCheck size={15} />
            {validating ? t('studioValidating') : t('studioValidate')}
          </button>

          <button
            className="btn btn-primary btn-sm"
            onClick={handleSave}
            disabled={!activeStoryId || saving}
          >
            <Save size={15} />
            {saving ? t('studioSaving') : t('studioSave')}
          </button>

          <button
            className="btn btn-emerald btn-sm"
            onClick={handlePlayNow}
            disabled={!activeStoryId || saving}
          >
            <Play size={15} />
            {t('studioPlayNow')}
          </button>
        </div>
      </div>

      {/* ANA STÜDYO DÜZENİ: REACT FLOW TUVALİ + SAĞ DENETÇİ */}
      <div className="studio-workspace">
        <div className="studio-canvas-area">
          {statusMessage && (
            <div className="studio-toast toast-success">{statusMessage}</div>
          )}
          {errorMessage && (
            <div className="studio-toast toast-error">{errorMessage}</div>
          )}

          {loading ? (
            <div className="empty-state">{t('studioLoadingGraph')}</div>
          ) : !activeStoryId ? (
            <div className="empty-state">
              <h3>{t('studioNoStoriesTitle')}</h3>
              <p>{t('studioNoStoriesDesc')}</p>
            </div>
          ) : (
            <ReactFlow
              nodes={decoratedNodes}
              edges={decoratedEdges}
              nodeTypes={NODE_TYPES}
              onNodesChange={(changes) => {
                onNodesChange(changes);
                if (
                  changes.some(
                    (c) => c.type === 'position' || c.type === 'remove',
                  )
                ) {
                  setDirty(true);
                }
              }}
              onEdgesChange={(changes) => {
                onEdgesChange(changes);
                if (changes.some((c) => c.type === 'remove')) {
                  setDirty(true);
                }
              }}
              onConnect={handleConnect}
              onNodeClick={(_, node) => {
                setSelectedEdgeId(null);
                setSelectedNodeId(node.id);
              }}
              onEdgeClick={(_, edge: Edge) => {
                setSelectedNodeId(null);
                setSelectedEdgeId(edge.id);
              }}
              onPaneClick={() => {
                setSelectedNodeId(null);
                setSelectedEdgeId(null);
              }}
              fitView
              deleteKeyCode={['Delete']}
              colorMode={theme}
            >
              <Background
                color={theme === 'light' ? '#cbd5e1' : '#262d47'}
                gap={22}
                size={1.2}
              />
              <Controls />
              <MiniMap
                nodeStrokeWidth={3}
                maskColor={
                  theme === 'light'
                    ? 'rgba(244, 246, 251, 0.78)'
                    : 'rgba(11, 13, 20, 0.78)'
                }
                style={{
                  backgroundColor: theme === 'light' ? '#ffffff' : '#131624',
                }}
                nodeColor={(node) => {
                  const data = node.data as StoryFlowNode['data'];
                  if (data.isInvalid) return '#e11d48';
                  if (data.nodeType === 'START') return '#10b981';
                  if (data.nodeType === 'ENDING') return '#d97706';
                  return '#6344e5';
                }}
              />
            </ReactFlow>
          )}

          {/* GRAF DOĞRULAMA SONUÇ PANELİ */}
          {validationResult && (
            <div
              className={`validation-drawer ${
                validationResult.valid ? 'val-ok' : 'val-fail'
              }`}
            >
              <div className="validation-header">
                <div className="validation-title">
                  {validationResult.valid ? (
                    <>
                      <CheckCircle2 size={18} />
                      <span>
                        {t('valValidSummary', {
                          nodes: validationResult.totalNodes,
                          edges: validationResult.totalEdges,
                        })}
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={18} />
                      <span>
                        {t('valInvalidSummary', {
                          count: validationResult.issues.length,
                        })}
                      </span>
                    </>
                  )}
                </div>
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => setValidationResult(null)}
                  aria-label={t('valCloseAria')}
                >
                  <X size={14} />
                </button>
              </div>

              {!validationResult.valid && (
                <ul className="validation-issue-list">
                  {validationResult.issues.map((issue, idx) => (
                    <li key={idx} className="validation-issue-item">
                      <span className="issue-type-badge">{issue.type}</span>
                      <span className="issue-message">{issue.message}</span>
                      {issue.nodeIds.length > 0 && (
                        <div className="issue-jump-btns">
                          {issue.nodeIds.map((nid) => {
                            const found = nodes.find((n) => n.id === nid);
                            return (
                              <button
                                key={nid}
                                className="btn btn-secondary btn-xs"
                                onClick={() => focusNodeById(nid)}
                              >
                                {found?.data.title || nid.slice(0, 8)}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* SAĞ NO-CODE DENETÇİ PANELİ */}
        {activeStoryId && (
          <StudioInspector
            title={storyTitle}
            description={storyDescription}
            initialStats={initialStats}
            initialInventory={initialInventory}
            nodes={nodes}
            edges={edges}
            selectedNode={selectedNode}
            selectedEdge={selectedEdge}
            onUpdateStoryMeta={handleUpdateStoryMeta}
            onDeleteStory={handleDeleteStory}
            onUpdateNode={handleUpdateNode}
            onDeleteNode={handleDeleteNode}
            onUpdateEdge={handleUpdateEdge}
            onDeleteEdge={handleDeleteEdge}
            onSelectEdge={(edgeId) => {
              setSelectedNodeId(null);
              setSelectedEdgeId(edgeId);
            }}
          />
        )}
      </div>

      {/* YENİ HİKAYE OLUŞTURMA MODALI */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('modalTitle')}</h2>
              <button
                className="btn btn-ghost btn-xs"
                onClick={() => setShowCreateModal(false)}
              >
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleCreateStory} className="modal-form">
              <div className="form-group">
                <label htmlFor="new-story-title">
                  {t('modalStoryTitleLabel')}
                </label>
                <input
                  id="new-story-title"
                  type="text"
                  className="form-control"
                  value={newStoryTitle}
                  onChange={(e) => setNewStoryTitle(e.target.value)}
                  placeholder={t('modalStoryTitlePlaceholder')}
                  required
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-story-desc">
                  {t('modalStoryDescLabel')}
                </label>
                <textarea
                  id="new-story-desc"
                  className="form-control form-textarea"
                  rows={3}
                  value={newStoryDesc}
                  onChange={(e) => setNewStoryDesc(e.target.value)}
                  placeholder={t('modalStoryDescPlaceholder')}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowCreateModal(false)}
                >
                  {t('modalCancel')}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving || !newStoryTitle.trim()}
                >
                  {t('modalSubmit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function StoryStudio(props: StoryStudioProps) {
  return (
    <ReactFlowProvider>
      <StoryStudioCanvas {...props} />
    </ReactFlowProvider>
  );
}
