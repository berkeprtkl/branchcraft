import type {
  ApiErrorResponse,
  CreateStoryRequest,
  GraphValidationResult,
  PlaySessionStateDto,
  SaveStoryGraphRequest,
  StoryGraphDto,
  StorySummaryDto,
} from '../types/story';

const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  details: string[];

  constructor(status: number, message: string, details: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let lang = 'tr';
  try {
    const saved = window.localStorage.getItem('branchcraft_lang');
    if (saved === 'en' || saved === 'tr') lang = saved;
  } catch {
    // ignore
  }

  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      'Accept-Language': lang,
      ...(options.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    let errorMessage = `İstek başarısız oldu (HTTP ${response.status})`;
    let details: string[] = [];
    try {
      const parsed = (await response.json()) as Partial<ApiErrorResponse>;
      if (parsed.error) {
        errorMessage = parsed.error;
      }
      if (Array.isArray(parsed.details)) {
        details = parsed.details;
      }
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(response.status, errorMessage, details);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const storyApi = {
  listStories: () => request<StorySummaryDto[]>('/stories'),

  createStory: (body: CreateStoryRequest) =>
    request<StoryGraphDto>('/stories', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getStoryGraph: (storyId: string) => request<StoryGraphDto>(`/stories/${storyId}`),

  saveStoryGraph: (storyId: string, body: SaveStoryGraphRequest) =>
    request<StoryGraphDto>(`/stories/${storyId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteStory: (storyId: string) =>
    request<void>(`/stories/${storyId}`, {
      method: 'DELETE',
    }),

  validateSavedStory: (storyId: string) =>
    request<GraphValidationResult>(`/stories/${storyId}/validate`),

  validateDraftGraph: (body: SaveStoryGraphRequest) =>
    request<GraphValidationResult>('/stories/validate-draft', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};

export const sessionApi = {
  startSession: (storyId: string) =>
    request<PlaySessionStateDto>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ storyId }),
    }),

  getSession: (sessionId: string) =>
    request<PlaySessionStateDto>(`/sessions/${sessionId}`),

  makeChoice: (sessionId: string, edgeId: string) =>
    request<PlaySessionStateDto>(`/sessions/${sessionId}/choose`, {
      method: 'POST',
      body: JSON.stringify({ edgeId }),
    }),
};
