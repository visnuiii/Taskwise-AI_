import type {
  AiRecommendation,
  AiRecommendationListParams,
  AiStatus,
  AuthResponse,
  Course,
  CoursePayload,
  Criterion,
  DashboardSummary,
  LoginPayload,
  PaginatedResponse,
  PriorityInsightResponse,
  RegisterPayload,
  Task,
  TaskBreakdownResponse,
  TaskListParams,
  TaskPayload,
  TaskStatus,
  User,
} from '@/types/api'

export const TOKEN_STORAGE_KEY = 'taskwise_token'

export class ApiError extends Error {
  status: number
  errors?: Record<string, string[]>

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

type UnauthorizedHandler = () => void

let onUnauthorizedHandler: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorizedHandler = handler
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Abaikan error storage bila browser membatasi localStorage.
  }
}

interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, headers: customHeaders, ...rest } = options
  const token = getStoredToken()

  const headers = new Headers(customHeaders)
  headers.set('Accept', 'application/json')

  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`/api${path}`, {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const contentType = response.headers.get('content-type') ?? ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? ((await response.json().catch(() => null)) as Record<string, unknown> | null) : null

  if (!response.ok) {
    const isAuthCredentialEndpoint =
      path.startsWith('/auth/login') || path.startsWith('/auth/register')

    if (response.status === 401 && !isAuthCredentialEndpoint) {
      setStoredToken(null)
      onUnauthorizedHandler?.()
    }

    const message =
      (payload && typeof payload.message === 'string' && payload.message) ||
      `Permintaan gagal dengan status HTTP ${response.status}.`

    const errors =
      payload && typeof payload.errors === 'object' && payload.errors !== null
        ? (payload.errors as Record<string, string[]>)
        : undefined

    throw new ApiError(message, response.status, errors)
  }

  return payload as T
}

export const authApi = {
  login: (payload: LoginPayload) =>
    apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: payload }),

  register: (payload: RegisterPayload) =>
    apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: payload }),

  me: () => apiRequest<{ user: User }>('/auth/me'),

  logout: () => apiRequest<{ message: string }>('/auth/logout', { method: 'POST' }),
}

export const criteriaApi = {
  list: () => apiRequest<{ data: Criterion[] }>('/criteria'),
}

export const dashboardApi = {
  summary: () => apiRequest<{ data: DashboardSummary }>('/dashboard/summary'),
}

export const coursesApi = {
  list: () => apiRequest<{ data: Course[] }>('/courses'),

  create: (payload: CoursePayload) =>
    apiRequest<{ message: string; data: Course }>('/courses', { method: 'POST', body: payload }),

  update: (id: number, payload: Partial<CoursePayload>) =>
    apiRequest<{ message: string; data: Course }>(`/courses/${id}`, { method: 'PUT', body: payload }),

  remove: (id: number) =>
    apiRequest<{ message: string }>(`/courses/${id}`, { method: 'DELETE' }),
}

export const tasksApi = {
  list: (params: TaskListParams = {}) => {
    const query = new URLSearchParams()
    if (params.status) query.set('status', params.status)
    if (params.course_id !== undefined) query.set('course_id', String(params.course_id))
    if (params.priority_label) query.set('priority_label', params.priority_label)
    if (params.search) query.set('search', params.search)
    if (params.sort) query.set('sort', params.sort)
    if (params.per_page !== undefined) query.set('per_page', String(params.per_page))
    if (params.page !== undefined) query.set('page', String(params.page))

    const qs = query.toString()
    return apiRequest<PaginatedResponse<Task>>(`/tasks${qs ? `?${qs}` : ''}`)
  },

  get: (id: number) => apiRequest<{ data: Task }>(`/tasks/${id}`),

  create: (payload: TaskPayload) =>
    apiRequest<{ message: string; data: Task }>('/tasks', { method: 'POST', body: payload }),

  update: (id: number, payload: Partial<TaskPayload>) =>
    apiRequest<{ message: string; data: Task }>(`/tasks/${id}`, { method: 'PUT', body: payload }),

  updateStatus: (id: number, status: TaskStatus) =>
    apiRequest<{ message: string; data: Task }>(`/tasks/${id}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  remove: (id: number) =>
    apiRequest<{ message: string }>(`/tasks/${id}`, { method: 'DELETE' }),
}

export const aiApi = {
  status: () => apiRequest<{ data: AiStatus }>('/ai/status'),

  list: (params: AiRecommendationListParams = {}) => {
    const query = new URLSearchParams()
    if (params.type) query.set('type', params.type)
    if (params.task_id !== undefined) query.set('task_id', String(params.task_id))
    if (params.page !== undefined) query.set('page', String(params.page))
    if (params.per_page !== undefined) query.set('per_page', String(params.per_page))

    const qs = query.toString()
    return apiRequest<PaginatedResponse<AiRecommendation>>(`/ai/recommendations${qs ? `?${qs}` : ''}`)
  },

  generateBreakdown: (taskId: number) =>
    apiRequest<{ message: string; data: AiRecommendation<TaskBreakdownResponse> }>(
      `/ai/tasks/${taskId}/breakdown`,
      { method: 'POST' },
    ),

  generatePriorityInsight: () =>
    apiRequest<{ message: string; data: AiRecommendation<PriorityInsightResponse> }>(
      '/ai/priority-insight',
      { method: 'POST' },
    ),

  remove: (id: number) =>
    apiRequest<{ message: string }>(`/ai/recommendations/${id}`, { method: 'DELETE' }),
}
