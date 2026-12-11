import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { AlertTriangle, Compass, Sparkles, Trophy } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';
import type { NodeType } from '../../types/story';

export interface StorySceneNodeData extends Record<string, unknown> {
  nodeType: NodeType;
  title: string;
  content: string;
  isInvalid?: boolean;
  outgoingCount?: number;
}

export type StoryFlowNode = Node<StorySceneNodeData, 'storyScene'>;

export function StorySceneNode({ data, selected }: NodeProps<StoryFlowNode>) {
  const { t } = useI18n();

  const typeClass =
    data.nodeType === 'START'
      ? 'rf-node-start'
      : data.nodeType === 'ENDING'
        ? 'rf-node-ending'
        : 'rf-node-normal';

  const badgeLabel =
    data.nodeType === 'START'
      ? t('nodeBadgeStart')
      : data.nodeType === 'ENDING'
        ? t('nodeBadgeEnding')
        : t('nodeBadgeNormal');

  return (
    <div
      className={`rf-scene-node ${typeClass} ${selected ? 'is-selected' : ''} ${
        data.isInvalid ? 'is-invalid' : ''
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="rf-handle rf-handle-target"
      />

      <div className="rf-node-header">
        <span className="rf-node-badge">
          {data.nodeType === 'START' && <Compass size={12} />}
          {data.nodeType === 'NORMAL' && <Sparkles size={12} />}
          {data.nodeType === 'ENDING' && <Trophy size={12} />}
          {badgeLabel}
        </span>

        {data.isInvalid ? (
          <span className="rf-error-badge" title={t('nodeInvalidTitle')}>
            <AlertTriangle size={12} /> {t('nodeInvalidLabel')}
          </span>
        ) : (
          <span className="rf-out-count">
            {t('nodeOutCount', { count: data.outgoingCount ?? 0 })}
          </span>
        )}
      </div>

      <div className="rf-node-title">{data.title || t('nodeUntitled')}</div>
      <div className="rf-node-preview">
        {data.content || t('nodePreviewEmpty')}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="rf-handle rf-handle-source"
      />
    </div>
  );
}
