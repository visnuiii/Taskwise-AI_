export interface User {
  id: number
  name: string
  email: string
  created_at?: string
}

export interface AuthResponse {
  message: string
  user: User
  token: string
}

export interface CriterionScale {
  score: number
  label: string
  description: string | null
}

export interface Criterion {
  id: number
  code: string
  name: string
  description: string | null
  type: 'benefit' | 'cost'
  default_weight: number
  sort_order: number
  scales: CriterionScale[]
}

export interface Course {
  id: number
  code: string | null
  name: string
  lecturer: string | null
  color: string
  tasks_count?: number
  created_at: string
  updated_at: string
}

export interface TaskCourseSummary {
  id: number
  code: string | null
  name: string
  color: string
}

export interface TaskScoreItem {
  criterion_code: string
  criterion_name: string
  weight: number
  raw_value: number
  utility_value: number
  weighted_value: number
}

export type PriorityLabel = 'critical' | 'high' | 'medium' | 'low'

export type TaskStatus = 'pending' | 'in_progress' | 'completed'

export interface Task {
  id: number
  course_id: number | null
  course?: TaskCourseSummary | null
  title: string
  description: string | null
  deadline: string | null
  status: TaskStatus
  estimated_hours: number | null
  is_team_task: boolean
  grade_weight_percent: number | null
  smart_score: number | null
  priority_label: PriorityLabel | null
  completed_at: string | null
  scores?: TaskScoreItem[]
  created_at: string
  updated_at: string
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: PaginationMeta
}

export interface DashboardSummary {
  total_courses: number
  total_tasks: number
  pending_tasks: number
  in_progress_tasks: number
  completed_tasks: number
  overdue_tasks: number
  due_soon_tasks: number
  priority_counts: Record<PriorityLabel, number>
  top_tasks: Task[]
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export interface CoursePayload {
  code?: string | null
  name: string
  lecturer?: string | null
  color?: string | null
}

export interface TaskPayload {
  course_id?: number | null
  title: string
  description?: string | null
  deadline?: string | null
  status?: TaskStatus
  estimated_hours?: number | null
  is_team_task?: boolean
  grade_weight_percent?: number | null
  scores: Record<string, number>
}

export interface TaskListParams {
  status?: TaskStatus
  course_id?: number
  priority_label?: PriorityLabel
  search?: string
  sort?: 'smart_score_desc' | 'smart_score_asc' | 'deadline_asc' | 'deadline_desc' | 'created_at_desc'
  per_page?: number
  page?: number
}

export type AiRecommendationType = 'task_breakdown' | 'priority_insight'

export interface AiStatus {
  configured: boolean
  model: string | null
}

export interface AiSubtask {
  step: number
  title: string
  description: string
  estimated_minutes: number
  priority: 'high' | 'medium' | 'low'
}

export interface TaskBreakdownResponse {
  summary: string
  estimated_total_hours: number
  subtasks: AiSubtask[]
  tips: string[]
}

export interface AiPriorityItem {
  task_id: number
  title: string
  reason: string
  suggested_action: string
}

export interface PriorityInsightResponse {
  overview: string
  recommended_order: AiPriorityItem[]
  weekly_focus: string[]
  risk_alerts: string[]
}

export interface AiRecommendationTaskSummary {
  id: number
  title: string
  smart_score: number | null
  priority_label: PriorityLabel | null
}

export interface AiRecommendation<T = TaskBreakdownResponse | PriorityInsightResponse> {
  id: number
  task_id: number | null
  task?: AiRecommendationTaskSummary | null
  type: AiRecommendationType
  prompt_summary: string | null
  response_json: T
  model_name: string | null
  created_at: string
}

export interface AiRecommendationListParams {
  type?: AiRecommendationType
  task_id?: number
  page?: number
  per_page?: number
}
