export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export type TaskStatus =
  | 'assigned'
  | 'accepted'
  | 'done'
  | 'declined'
  | 'cancelled';

export type MemberRole = 'leader' | 'member';

export interface TaskList {
  id: string;
  owner_id: string;
  name: string;
  created_at: string;
}

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  is_done: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  role: MemberRole;
  // Optional. Members can use the app without a profile picture.
  photo_url: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: Priority;
  status: TaskStatus;
  owner_id: string;
  assigned_to: string | null;
  // The leader who assigned this task. Null for personal tasks.
  assigned_by: string | null;
  team_id: string | null;
  list_id: string | null;
  is_starred: boolean;
  estimated_days: number | null;
  accepted_at: string | null;
  // Deadline stored as YYYY-MM-DD so it is easy to read and compare.
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
}

export type NotificationType =
  | 'task_assigned'
  | 'task_reassigned'
  | 'deadline_changed'
  | 'extension_requested'
  | 'extension_approved'
  | 'extension_declined';

export interface AppNotification {
  id: string;
  user_id: string;
  task_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface TaskHistoryEntry {
  id: string;
  task_id: string;
  // Kept so history stays readable even if the task is later deleted.
  task_title: string;
  actor_id: string | null;
  action: string;
  details: string;
  created_at: string;
}

export type ExtensionRequestStatus = 'pending' | 'approved' | 'declined';

export interface ExtensionRequest {
  id: string;
  task_id: string;
  requested_by: string;
  requested_due_date: string;
  reason: string;
  status: ExtensionRequestStatus;
  created_at: string;
  decided_by: string | null;
  decided_at: string | null;
}

export interface TaskDraft {
  title: string;
  description: string;
  priority: Priority;
  list_id: string;
  is_starred: boolean;
  due_date: string | null;
  assigned_to: string | null;
  assigned_by: string | null;
  team_id: string | null;
  subtasks: { id?: string; title: string; is_done: boolean }[];
}
