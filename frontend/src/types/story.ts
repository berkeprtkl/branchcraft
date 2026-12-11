export type NodeType = 'START' | 'NORMAL' | 'ENDING';

export type SessionStatus = 'IN_PROGRESS' | 'COMPLETED' | 'DEFEATED';

export type ConditionOperator = '>=' | '<=' | '==' | 'HAS_ITEM' | 'LACKS_ITEM';

export type EffectOperation = 'ADD' | 'SUBTRACT' | 'SET' | 'ADD_ITEM' | 'REMOVE_ITEM';

export type ValidationIssueType =
  | 'MISSING_START'
  | 'MULTIPLE_STARTS'
  | 'MISSING_ENDING'
  | 'UNREACHABLE_NODE'
  | 'DEAD_END'
  | 'TRAP_CYCLE';

export interface RuleCondition {
  key: string;
  operator: ConditionOperator;
  value?: number | null;
}

export interface RuleEffect {
  key: string;
  operation: EffectOperation;
  value?: number | null;
}

export interface StorySummaryDto {
  id: string;
  title: string;
  description: string;
  initialStats: Record<string, number>;
  initialInventory: string[];
  nodeCount: number;
  edgeCount: number;
  updatedAt: string;
}

export interface StoryNodeDto {
  id: string;
  nodeType: NodeType;
  title: string;
  content: string;
  posX: number;
  posY: number;
}

export interface StoryEdgeDto {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  label: string;
  displayOrder: number;
  conditions: RuleCondition[];
  effects: RuleEffect[];
}

export interface StoryGraphDto {
  id: string;
  title: string;
  description: string;
  initialStats: Record<string, number>;
  initialInventory: string[];
  updatedAt: string;
  nodes: StoryNodeDto[];
  edges: StoryEdgeDto[];
}

export interface CreateStoryRequest {
  title: string;
  description: string;
  initialStats?: Record<string, number>;
  initialInventory?: string[];
}

export interface SaveStoryGraphRequest {
  title: string;
  description: string;
  initialStats: Record<string, number>;
  initialInventory: string[];
  nodes: StoryNodeDto[];
  edges: StoryEdgeDto[];
}

export interface ValidationIssue {
  type: ValidationIssueType;
  nodeIds: string[];
  message: string;
}

export interface GraphValidationResult {
  valid: boolean;
  totalNodes: number;
  totalEdges: number;
  invalidNodeIds: string[];
  issues: ValidationIssue[];
}

export interface VisitedStep {
  nodeId: string;
  nodeTitle: string;
  viaEdgeId?: string | null;
  viaEdgeLabel?: string | null;
  visitedAt: string;
}

export interface CurrentSceneDto {
  nodeId: string;
  nodeType: NodeType;
  title: string;
  content: string;
}

export interface PlayerChoiceDto {
  edgeId: string;
  label: string;
  unlocked: boolean;
  unmetReasons: string[];
  effects: RuleEffect[];
}

export interface EndingBreakdownDto {
  endingNodeId: string;
  endingTitle: string;
  reachedCount: number;
  percentage: number;
  currentEnding: boolean;
}

export interface EndingStatsDto {
  reachedEndingNodeId: string;
  reachedEndingTitle: string;
  reachedCount: number;
  totalCompletedSessions: number;
  percentage: number;
  summaryText: string;
  allEndings: EndingBreakdownDto[];
}

export interface PlaySessionStateDto {
  sessionId: string;
  storyId: string;
  storyTitle: string;
  status: SessionStatus;
  stats: Record<string, number>;
  inventory: string[];
  currentScene: CurrentSceneDto;
  choices: PlayerChoiceDto[];
  visitedPath: VisitedStep[];
  endingStats: EndingStatsDto | null;
  startedAt: string;
  completedAt: string | null;
}

export interface ApiErrorResponse {
  status: number;
  error: string;
  details: string[];
  timestamp: string;
}
