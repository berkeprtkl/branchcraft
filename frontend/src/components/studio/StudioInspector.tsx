import { useState } from 'react';
import type { Edge } from '@xyflow/react';
import {
  ArrowRight,
  Lock,
  Plus,
  Settings,
  Trash2,
  Zap,
} from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';
import type {
  ConditionOperator,
  EffectOperation,
  NodeType,
  RuleCondition,
  RuleEffect,
} from '../../types/story';
import type { StoryFlowNode } from './StorySceneNode';

export interface StoryChoiceEdgeData extends Record<string, unknown> {
  label: string;
  displayOrder: number;
  conditions: RuleCondition[];
  effects: RuleEffect[];
}

export type StoryFlowEdge = Edge<StoryChoiceEdgeData>;

interface StudioInspectorProps {
  title: string;
  description: string;
  initialStats: Record<string, number>;
  initialInventory: string[];
  nodes: StoryFlowNode[];
  edges: StoryFlowEdge[];
  selectedNode: StoryFlowNode | null;
  selectedEdge: StoryFlowEdge | null;
  onUpdateStoryMeta: (patch: {
    title?: string;
    description?: string;
    initialStats?: Record<string, number>;
    initialInventory?: string[];
  }) => void;
  onDeleteStory: () => void;
  onUpdateNode: (
    nodeId: string,
    patch: Partial<{ nodeType: NodeType; title: string; content: string }>,
  ) => void;
  onDeleteNode: (nodeId: string) => void;
  onUpdateEdge: (
    edgeId: string,
    patch: Partial<{
      label: string;
      displayOrder: number;
      conditions: RuleCondition[];
      effects: RuleEffect[];
    }>,
  ) => void;
  onDeleteEdge: (edgeId: string) => void;
  onSelectEdge: (edgeId: string) => void;
}

const isInventoryOp = (op: ConditionOperator) =>
  op === 'HAS_ITEM' || op === 'LACKS_ITEM';

const isInventoryEffect = (op: EffectOperation) =>
  op === 'ADD_ITEM' || op === 'REMOVE_ITEM';

export function StudioInspector({
  title,
  description,
  initialStats,
  initialInventory,
  nodes,
  edges,
  selectedNode,
  selectedEdge,
  onUpdateStoryMeta,
  onDeleteStory,
  onUpdateNode,
  onDeleteNode,
  onUpdateEdge,
  onDeleteEdge,
  onSelectEdge,
}: StudioInspectorProps) {
  const { t } = useI18n();
  const [newStatKey, setNewStatKey] = useState('');
  const [newStatValue, setNewStatValue] = useState('10');
  const [newItemKey, setNewItemKey] = useState('');

  const conditionOperators: { value: ConditionOperator; label: string }[] = [
    { value: '>=', label: t('opGte') },
    { value: '<=', label: t('opLte') },
    { value: '==', label: t('opEq') },
    { value: 'HAS_ITEM', label: t('opHasItem') },
    { value: 'LACKS_ITEM', label: t('opLacksItem') },
  ];

  const effectOperations: { value: EffectOperation; label: string }[] = [
    { value: 'ADD', label: t('effAdd') },
    { value: 'SUBTRACT', label: t('effSubtract') },
    { value: 'SET', label: t('effSet') },
    { value: 'ADD_ITEM', label: t('effAddItem') },
    { value: 'REMOVE_ITEM', label: t('effRemoveItem') },
  ];

  // --- MODE 1: SAHNE (NODE) DÜZENLEYİCİ ---
  if (selectedNode) {
    const outgoingEdges = edges
      .filter((e) => e.source === selectedNode.id)
      .sort((a, b) => (a.data?.displayOrder ?? 0) - (b.data?.displayOrder ?? 0));

    return (
      <aside className="inspector-panel">
        <div className="inspector-header">
          <div>
            <span className="eyebrow">{t('inspectorSceneEyebrow')}</span>
            <h3>{selectedNode.data.title || t('nodeUntitled')}</h3>
          </div>
          <button
            className="btn btn-danger-ghost btn-sm"
            onClick={() => onDeleteNode(selectedNode.id)}
            title={t('inspectorDeleteNodeTitle')}
          >
            <Trash2 size={15} />
          </button>
        </div>

        <div className="inspector-body">
          <div className="form-group">
            <label htmlFor="node-type">{t('inspectorNodeType')}</label>
            <select
              id="node-type"
              className="form-control"
              value={selectedNode.data.nodeType}
              onChange={(e) =>
                onUpdateNode(selectedNode.id, {
                  nodeType: e.target.value as NodeType,
                })
              }
            >
              <option value="START">{t('inspectorNodeTypeStart')}</option>
              <option value="NORMAL">{t('inspectorNodeTypeNormal')}</option>
              <option value="ENDING">{t('inspectorNodeTypeEnding')}</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="node-title">{t('inspectorNodeTitle')}</label>
            <input
              id="node-title"
              type="text"
              className="form-control"
              value={selectedNode.data.title}
              onChange={(e) =>
                onUpdateNode(selectedNode.id, { title: e.target.value })
              }
              placeholder={t('inspectorNodeTitlePlaceholder')}
            />
          </div>

          <div className="form-group">
            <label htmlFor="node-content">{t('inspectorNodeContent')}</label>
            <textarea
              id="node-content"
              className="form-control form-textarea"
              rows={8}
              value={selectedNode.data.content}
              onChange={(e) =>
                onUpdateNode(selectedNode.id, { content: e.target.value })
              }
              placeholder={t('inspectorNodeContentPlaceholder')}
            />
          </div>

          <div className="inspector-section">
            <div className="section-head">
              <h4>
                {t('inspectorOutgoingEdges', { count: outgoingEdges.length })}
              </h4>
            </div>
            {outgoingEdges.length === 0 ? (
              <p className="muted-hint">{t('inspectorNoOutgoingEdges')}</p>
            ) : (
              <div className="mini-edge-list">
                {outgoingEdges.map((edge) => {
                  const targetNode = nodes.find((n) => n.id === edge.target);
                  return (
                    <button
                      key={edge.id}
                      className="mini-edge-item"
                      onClick={() => onSelectEdge(edge.id)}
                    >
                      <span className="mini-edge-label">
                        {edge.data?.label || t('inspectorUnnamedChoice')}
                      </span>
                      <span className="mini-edge-target">
                        <ArrowRight size={12} />{' '}
                        {targetNode?.data.title || t('inspectorTargetFallback')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="node-id-footer">ID: {selectedNode.id}</div>
        </div>
      </aside>
    );
  }

  // --- MODE 2: SEÇİM OKU (EDGE) KOŞUL & ETKİ DÜZENLEYİCİ ---
  if (selectedEdge) {
    const edgeData: StoryChoiceEdgeData = selectedEdge.data ?? {
      label: '',
      displayOrder: 0,
      conditions: [],
      effects: [],
    };
    const sourceNode = nodes.find((n) => n.id === selectedEdge.source);
    const targetNode = nodes.find((n) => n.id === selectedEdge.target);

    const addCondition = () => {
      const next: RuleCondition[] = [
        ...edgeData.conditions,
        { key: 'gold', operator: '>=', value: 10 },
      ];
      onUpdateEdge(selectedEdge.id, { conditions: next });
    };

    const updateCondition = (index: number, patch: Partial<RuleCondition>) => {
      const next = edgeData.conditions.map((cond, idx) => {
        if (idx !== index) return cond;
        const merged = { ...cond, ...patch };
        if (isInventoryOp(merged.operator)) {
          return { key: merged.key, operator: merged.operator, value: null };
        }
        return {
          key: merged.key,
          operator: merged.operator,
          value: merged.value ?? 0,
        };
      });
      onUpdateEdge(selectedEdge.id, { conditions: next });
    };

    const removeCondition = (index: number) => {
      const next = edgeData.conditions.filter((_, idx) => idx !== index);
      onUpdateEdge(selectedEdge.id, { conditions: next });
    };

    const addEffect = () => {
      const next: RuleEffect[] = [
        ...edgeData.effects,
        { key: 'hp', operation: 'SUBTRACT', value: 10 },
      ];
      onUpdateEdge(selectedEdge.id, { effects: next });
    };

    const updateEffect = (index: number, patch: Partial<RuleEffect>) => {
      const next = edgeData.effects.map((eff, idx) => {
        if (idx !== index) return eff;
        const merged = { ...eff, ...patch };
        if (isInventoryEffect(merged.operation)) {
          return { key: merged.key, operation: merged.operation, value: null };
        }
        return {
          key: merged.key,
          operation: merged.operation,
          value: merged.value ?? 0,
        };
      });
      onUpdateEdge(selectedEdge.id, { effects: next });
    };

    const removeEffect = (index: number) => {
      const next = edgeData.effects.filter((_, idx) => idx !== index);
      onUpdateEdge(selectedEdge.id, { effects: next });
    };

    return (
      <aside className="inspector-panel">
        <div className="inspector-header">
          <div>
            <span className="eyebrow">{t('inspectorEdgeEyebrow')}</span>
            <h3>{t('inspectorEdgeTitle')}</h3>
          </div>
          <button
            className="btn btn-danger-ghost btn-sm"
            onClick={() => onDeleteEdge(selectedEdge.id)}
            title={t('inspectorDeleteEdgeTitle')}
          >
            <Trash2 size={15} />
          </button>
        </div>

        <div className="inspector-body">
          <div className="edge-route-pill">
            <span>{sourceNode?.data.title || '?'}</span>
            <ArrowRight size={14} />
            <span>{targetNode?.data.title || '?'}</span>
          </div>

          <div className="form-group">
            <label htmlFor="edge-label">{t('inspectorEdgeLabel')}</label>
            <input
              id="edge-label"
              type="text"
              className="form-control"
              value={edgeData.label}
              onChange={(e) =>
                onUpdateEdge(selectedEdge.id, { label: e.target.value })
              }
              placeholder={t('inspectorEdgeLabelPlaceholder')}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edge-order">{t('inspectorEdgeOrder')}</label>
            <input
              id="edge-order"
              type="number"
              className="form-control"
              value={edgeData.displayOrder}
              onChange={(e) =>
                onUpdateEdge(selectedEdge.id, {
                  displayOrder: Number(e.target.value) || 0,
                })
              }
            />
          </div>

          {/* NO-CODE KOŞULLAR */}
          <div className="inspector-section">
            <div className="section-head">
              <h4>
                <Lock size={14} />{' '}
                {t('inspectorConditions', { count: edgeData.conditions.length })}
              </h4>
              <button className="btn btn-secondary btn-xs" onClick={addCondition}>
                <Plus size={13} /> {t('inspectorAddCondition')}
              </button>
            </div>

            {edgeData.conditions.length === 0 ? (
              <p className="muted-hint">{t('inspectorNoConditions')}</p>
            ) : (
              <div className="rule-list">
                {edgeData.conditions.map((cond, idx) => {
                  const inv = isInventoryOp(cond.operator);
                  return (
                    <div key={idx} className="rule-card">
                      <div className="rule-row-top">
                        <select
                          className="form-control form-control-sm"
                          value={cond.operator}
                          onChange={(e) => {
                            const nextOp = e.target.value as ConditionOperator;
                            updateCondition(idx, {
                              operator: nextOp,
                              key: isInventoryOp(nextOp)
                                ? cond.key === 'gold' || cond.key === 'hp'
                                  ? 'pasli_anahtar'
                                  : cond.key
                                : cond.key || 'gold',
                            });
                          }}
                        >
                          {conditionOperators.map((op) => (
                            <option key={op.value} value={op.value}>
                              {op.label}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn btn-danger-ghost btn-xs"
                          onClick={() => removeCondition(idx)}
                          title={t('inspectorDeleteConditionTitle')}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div className="rule-row-bottom">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={cond.key}
                          onChange={(e) =>
                            updateCondition(idx, { key: e.target.value })
                          }
                          placeholder={
                            inv
                              ? t('inspectorItemPlaceholder')
                              : t('inspectorStatPlaceholder')
                          }
                        />
                        {!inv && (
                          <input
                            type="number"
                            className="form-control form-control-sm rule-num-input"
                            value={cond.value ?? 0}
                            onChange={(e) =>
                              updateCondition(idx, {
                                value: Number(e.target.value),
                              })
                            }
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* NO-CODE ETKİLER */}
          <div className="inspector-section">
            <div className="section-head">
              <h4>
                <Zap size={14} />{' '}
                {t('inspectorEffects', { count: edgeData.effects.length })}
              </h4>
              <button className="btn btn-secondary btn-xs" onClick={addEffect}>
                <Plus size={13} /> {t('inspectorAddEffect')}
              </button>
            </div>

            {edgeData.effects.length === 0 ? (
              <p className="muted-hint">{t('inspectorNoEffects')}</p>
            ) : (
              <div className="rule-list">
                {edgeData.effects.map((eff, idx) => {
                  const inv = isInventoryEffect(eff.operation);
                  return (
                    <div key={idx} className="rule-card">
                      <div className="rule-row-top">
                        <select
                          className="form-control form-control-sm"
                          value={eff.operation}
                          onChange={(e) => {
                            const nextOp = e.target.value as EffectOperation;
                            updateEffect(idx, {
                              operation: nextOp,
                              key: isInventoryEffect(nextOp)
                                ? eff.key === 'hp' || eff.key === 'gold'
                                  ? 'yeni_esya'
                                  : eff.key
                                : eff.key || 'hp',
                            });
                          }}
                        >
                          {effectOperations.map((op) => (
                            <option key={op.value} value={op.value}>
                              {op.label}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn btn-danger-ghost btn-xs"
                          onClick={() => removeEffect(idx)}
                          title={t('inspectorDeleteEffectTitle')}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div className="rule-row-bottom">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={eff.key}
                          onChange={(e) =>
                            updateEffect(idx, { key: e.target.value })
                          }
                          placeholder={
                            inv
                              ? t('inspectorItemPlaceholder')
                              : t('inspectorEffectStatPlaceholder')
                          }
                        />
                        {!inv && (
                          <input
                            type="number"
                            className="form-control form-control-sm rule-num-input"
                            value={eff.value ?? 0}
                            onChange={(e) =>
                              updateEffect(idx, {
                                value: Number(e.target.value),
                              })
                            }
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>
    );
  }

  // --- MODE 3: HİKAYE GENEL AYARLARI (HİÇBİR ŞEY SEÇİLİ DEĞİLKEN) ---
  const handleAddStat = () => {
    const cleanKey = newStatKey.trim();
    if (!cleanKey) return;
    onUpdateStoryMeta({
      initialStats: {
        ...initialStats,
        [cleanKey]: Number(newStatValue) || 0,
      },
    });
    setNewStatKey('');
    setNewStatValue('10');
  };

  const handleUpdateStat = (key: string, val: number) => {
    onUpdateStoryMeta({
      initialStats: {
        ...initialStats,
        [key]: val,
      },
    });
  };

  const handleDeleteStat = (key: string) => {
    const next = { ...initialStats };
    delete next[key];
    onUpdateStoryMeta({ initialStats: next });
  };

  const handleAddItem = () => {
    const cleanItem = newItemKey.trim();
    if (!cleanItem || initialInventory.includes(cleanItem)) return;
    onUpdateStoryMeta({
      initialInventory: [...initialInventory, cleanItem],
    });
    setNewItemKey('');
  };

  const handleRemoveItem = (item: string) => {
    onUpdateStoryMeta({
      initialInventory: initialInventory.filter((i) => i !== item),
    });
  };

  return (
    <aside className="inspector-panel">
      <div className="inspector-header">
        <div>
          <span className="eyebrow">
            <Settings size={11} style={{ verticalAlign: 'middle' }} />{' '}
            {t('inspectorStoryEyebrow')}
          </span>
          <h3>{t('inspectorStoryTitle')}</h3>
        </div>
        <button
          className="btn btn-danger-ghost btn-sm"
          onClick={onDeleteStory}
          title={t('inspectorDeleteStoryTitle')}
        >
          <Trash2 size={15} />
        </button>
      </div>

      <div className="inspector-body">
        <p className="muted-hint">{t('inspectorStoryHint')}</p>

        <div className="form-group">
          <label htmlFor="story-title">{t('inspectorStoryName')}</label>
          <input
            id="story-title"
            type="text"
            className="form-control"
            value={title}
            onChange={(e) => onUpdateStoryMeta({ title: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label htmlFor="story-desc">{t('inspectorStoryDesc')}</label>
          <textarea
            id="story-desc"
            className="form-control form-textarea"
            rows={3}
            value={description}
            onChange={(e) => onUpdateStoryMeta({ description: e.target.value })}
          />
        </div>

        <div className="inspector-section">
          <div className="section-head">
            <h4>{t('inspectorInitialStats')}</h4>
          </div>
          <div className="kv-list">
            {Object.entries(initialStats).map(([key, val]) => (
              <div key={key} className="kv-row">
                <span className="kv-key">{key}</span>
                <input
                  type="number"
                  className="form-control form-control-sm rule-num-input"
                  value={val}
                  onChange={(e) =>
                    handleUpdateStat(key, Number(e.target.value) || 0)
                  }
                />
                <button
                  className="btn btn-danger-ghost btn-xs"
                  onClick={() => handleDeleteStat(key)}
                  title={t('inspectorDeleteStatTitle', { key })}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
          <div className="add-inline-row">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder={t('inspectorNewStatPlaceholder')}
              value={newStatKey}
              onChange={(e) => setNewStatKey(e.target.value)}
            />
            <input
              type="number"
              className="form-control form-control-sm rule-num-input"
              value={newStatValue}
              onChange={(e) => setNewStatValue(e.target.value)}
            />
            <button className="btn btn-secondary btn-xs" onClick={handleAddStat}>
              <Plus size={13} />
            </button>
          </div>
        </div>

        <div className="inspector-section">
          <div className="section-head">
            <h4>{t('inspectorInitialInventory')}</h4>
          </div>
          <div className="studio-inv-list">
            {initialInventory.length === 0 ? (
              <span className="muted-hint">{t('inspectorNoInitialItems')}</span>
            ) : (
              initialInventory.map((item) => (
                <span key={item} className="studio-inv-tag">
                  {item}
                  <button
                    className="tag-remove-btn"
                    onClick={() => handleRemoveItem(item)}
                    aria-label={t('inspectorRemoveItemLabel', { item })}
                  >
                    ×
                  </button>
                </span>
              ))
            )}
          </div>
          <div className="add-inline-row">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder={t('inspectorNewItemPlaceholder')}
              value={newItemKey}
              onChange={(e) => setNewItemKey(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddItem();
                }
              }}
            />
            <button className="btn btn-secondary btn-xs" onClick={handleAddItem}>
              <Plus size={13} /> {t('inspectorAddBtn')}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
