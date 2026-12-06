import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  AppNotification,
  ExtensionRequest,
  NotificationType,
  Priority,
  Subtask,
  Task,
  TaskHistoryEntry,
  TaskList,
  TaskStatus,
  TeamMember,
} from '@/types/taskflow';
import { addDaysDateOnly, parseDateOnly } from '@/utils/dates';

const STORAGE_KEY = 'taskflow_local_v1';
const BACKUP_KEY = 'taskflow_local_v1_backup';

export const LOCAL_OWNER_ID = 'local-user';
export const LOCAL_TEAM_ID = 'local-team';
export const TEAM_LIST_ID = 'list-team-tasks';

export interface LocalStoreState {
  lists: TaskList[];
  tasks: Task[];
  subtasks: Subtask[];
  members: TeamMember[];
  currentUserId: string;
  notifications: AppNotification[];
  history: TaskHistoryEntry[];
  extensionRequests: ExtensionRequest[];
}

export interface LoadResult {
  state: LocalStoreState;
  notice: string | null;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function createSeedMembers(now: string): TeamMember[] {
  return [
    {
      id: 'member-you',
      name: 'You',
      role: 'leader',
      photo_url: null,
      created_at: now,
    },
    {
      id: 'member-ali',
      name: 'Ali',
      role: 'member',
      photo_url: null,
      created_at: now,
    },
    {
      id: 'member-sara',
      name: 'Sara',
      role: 'member',
      photo_url: null,
      created_at: now,
    },
  ];
}

export function createSeedState(): LocalStoreState {
  const now = new Date().toISOString();
  const myTasksId = 'list-my-tasks';
  const workId = 'list-work';
  const errandsId = 'list-errands';

  const task1Id = 'task-welcome-1';
  const task2Id = 'task-welcome-2';
  const task3Id = 'task-welcome-3';
  const teamTaskId = 'task-team-1';

  return {
    lists: [
      { id: myTasksId, owner_id: LOCAL_OWNER_ID, name: 'My Tasks', created_at: now },
      { id: workId, owner_id: LOCAL_OWNER_ID, name: 'Work', created_at: now },
      { id: errandsId, owner_id: LOCAL_OWNER_ID, name: 'Errands', created_at: now },
      {
        id: TEAM_LIST_ID,
        owner_id: LOCAL_OWNER_ID,
        name: 'Team Tasks',
        created_at: now,
      },
    ],
    members: createSeedMembers(now),
    currentUserId: 'member-you',
    tasks: [
      {
        id: task1Id,
        title: 'Explore TaskFlow personal tasks',
        description:
          'Tap a task to edit details, add subtasks, set priority, star important work, or set a deadline.',
        priority: 'high',
        status: 'accepted',
        owner_id: LOCAL_OWNER_ID,
        assigned_to: null,
        assigned_by: null,
        team_id: null,
        list_id: myTasksId,
        is_starred: true,
        estimated_days: null,
        accepted_at: null,
        due_date: null,
        completed_at: null,
        created_at: now,
      },
      {
        id: task2Id,
        title: 'Prepare weekly project notes',
        description: 'Outline key deliverables and blockers before team sync.',
        priority: 'medium',
        status: 'accepted',
        owner_id: LOCAL_OWNER_ID,
        assigned_to: null,
        assigned_by: null,
        team_id: null,
        list_id: workId,
        is_starred: false,
        estimated_days: null,
        accepted_at: null,
        due_date: null,
        completed_at: null,
        created_at: now,
      },
      {
        id: task3Id,
        title: 'Pick up groceries',
        description: null,
        priority: 'low',
        status: 'done',
        owner_id: LOCAL_OWNER_ID,
        assigned_to: null,
        assigned_by: null,
        team_id: null,
        list_id: errandsId,
        is_starred: false,
        estimated_days: null,
        accepted_at: null,
        due_date: null,
        completed_at: now,
        created_at: now,
      },
      {
        id: teamTaskId,
        title: 'Prepare team update',
        description: 'Share progress and blockers with the leader.',
        priority: 'high',
        status: 'assigned',
        owner_id: LOCAL_OWNER_ID,
        assigned_to: 'member-ali',
        assigned_by: 'member-you',
        team_id: LOCAL_TEAM_ID,
        list_id: TEAM_LIST_ID,
        is_starred: false,
        estimated_days: null,
        accepted_at: null,
        due_date: addDaysDateOnly(1),
        completed_at: null,
        created_at: now,
      },
    ],
    subtasks: [
      {
        id: 'sub-1',
        task_id: task1Id,
        title: 'Try tapping the checkbox to mark done',
        is_done: true,
      },
      {
        id: 'sub-2',
        task_id: task1Id,
        title: 'Star a task to see it in Starred view',
        is_done: false,
      },
      {
        id: 'sub-3',
        task_id: task2Id,
        title: 'Review pending milestones',
        is_done: false,
      },
      {
        id: 'sub-team-1',
        task_id: teamTaskId,
        title: 'Write progress notes',
        is_done: true,
      },
      {
        id: 'sub-team-2',
        task_id: teamTaskId,
        title: 'Add blockers',
        is_done: false,
      },
    ],
    notifications: [
      {
        id: 'notification-team-1',
        user_id: 'member-ali',
        task_id: teamTaskId,
        type: 'task_assigned',
        title: 'New task assigned',
        message: 'You assigned "Prepare team update" to Ali.',
        is_read: false,
        created_at: now,
      },
    ],
    history: [
      {
        id: 'history-team-1',
        task_id: teamTaskId,
        task_title: 'Prepare team update',
        actor_id: 'member-you',
        action: 'assigned',
        details: 'You assigned this task to Ali.',
        created_at: now,
      },
    ],
    extensionRequests: [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function asDateTime(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  return Number.isNaN(new Date(value).getTime()) ? fallback : value;
}

function asPriority(value: unknown): Priority {
  return value === 'low' || value === 'medium' || value === 'high' || value === 'urgent'
    ? value
    : 'medium';
}

function asStatus(value: unknown): TaskStatus {
  return value === 'assigned' ||
    value === 'accepted' ||
    value === 'done' ||
    value === 'declined' ||
    value === 'cancelled'
    ? value
    : 'accepted';
}

function asNotificationType(value: unknown): NotificationType | null {
  return value === 'task_assigned' ||
    value === 'task_reassigned' ||
    value === 'deadline_changed' ||
    value === 'extension_requested' ||
    value === 'extension_approved' ||
    value === 'extension_declined'
    ? value
    : null;
}

function sanitizeState(raw: unknown): { state: LocalStoreState; repaired: boolean } {
  const seed = createSeedState();
  const now = new Date().toISOString();

  if (!isRecord(raw)) {
    return { state: seed, repaired: true };
  }

  let repaired = false;

  const rawLists = Array.isArray(raw.lists) ? raw.lists : [];
  if (!Array.isArray(raw.lists)) repaired = true;

  const lists: TaskList[] = [];
  for (const item of rawLists) {
    if (!isRecord(item)) {
      repaired = true;
      continue;
    }
    const id = asString(item.id);
    const name = asString(item.name);
    if (!id || !name) {
      repaired = true;
      continue;
    }
    lists.push({
      id,
      owner_id: asString(item.owner_id) ?? LOCAL_OWNER_ID,
      name: name.trim(),
      created_at: asDateTime(item.created_at, now),
    });
  }

  if (lists.length === 0) {
    lists.push(...seed.lists);
    repaired = true;
  }
  if (!lists.some((list) => list.id === TEAM_LIST_ID)) {
    lists.push({
      id: TEAM_LIST_ID,
      owner_id: LOCAL_OWNER_ID,
      name: 'Team Tasks',
      created_at: now,
    });
  }

  const rawMembers = Array.isArray(raw.members) ? raw.members : [];
  if (!Array.isArray(raw.members)) repaired = true;

  const members: TeamMember[] = [];
  for (const item of rawMembers) {
    if (!isRecord(item)) {
      repaired = true;
      continue;
    }
    const id = asString(item.id);
    const name = asString(item.name);
    if (!id || !name) {
      repaired = true;
      continue;
    }
    members.push({
      id,
      name: name.trim(),
      role: item.role === 'leader' ? 'leader' : 'member',
      photo_url: asNullableString(item.photo_url),
      created_at: asDateTime(item.created_at, now),
    });
  }

  if (members.length === 0) {
    members.push(...createSeedMembers(now));
    repaired = true;
  }
  if (!members.some((member) => member.role === 'leader')) {
    members[0] = { ...members[0], role: 'leader' };
    repaired = true;
  }

  const memberIds = new Set(members.map((member) => member.id));
  const listIds = new Set(lists.map((list) => list.id));
  const fallbackListId = lists[0].id;

  const rawTasks = Array.isArray(raw.tasks) ? raw.tasks : [];
  if (!Array.isArray(raw.tasks)) repaired = true;

  const tasks: Task[] = [];
  for (const item of rawTasks) {
    if (!isRecord(item)) {
      repaired = true;
      continue;
    }
    const id = asString(item.id);
    const title = asString(item.title);
    if (!id || !title) {
      repaired = true;
      continue;
    }

    const assignedToRaw = asNullableString(item.assigned_to);
    const assignedTo =
      assignedToRaw && memberIds.has(assignedToRaw) ? assignedToRaw : null;
    const assignedByRaw = asNullableString(item.assigned_by);
    const assignedBy =
      assignedByRaw && memberIds.has(assignedByRaw) ? assignedByRaw : null;
    const listIdRaw = asNullableString(item.list_id);
    const listId = listIdRaw && listIds.has(listIdRaw) ? listIdRaw : fallbackListId;
    const dueDate = parseDateOnly(
      typeof item.due_date === 'string' ? item.due_date : null
    );

    if (assignedToRaw !== assignedTo || assignedByRaw !== assignedBy || listIdRaw !== listId) {
      repaired = true;
    }
    if (item.due_date !== null && item.due_date !== undefined && dueDate === null) {
      repaired = true;
    }

    tasks.push({
      id,
      title: title.trim(),
      description: asNullableString(item.description),
      priority: asPriority(item.priority),
      status: asStatus(item.status),
      owner_id: asString(item.owner_id) ?? LOCAL_OWNER_ID,
      assigned_to: assignedTo,
      assigned_by: assignedBy,
      team_id: assignedTo ? LOCAL_TEAM_ID : asNullableString(item.team_id),
      list_id: listId,
      is_starred: item.is_starred === true,
      estimated_days:
        typeof item.estimated_days === 'number' && Number.isFinite(item.estimated_days)
          ? item.estimated_days
          : null,
      accepted_at:
        typeof item.accepted_at === 'string' ? asDateTime(item.accepted_at, now) : null,
      due_date: dueDate,
      completed_at:
        typeof item.completed_at === 'string' ? asDateTime(item.completed_at, now) : null,
      created_at: asDateTime(item.created_at, now),
    });
  }

  const taskIds = new Set(tasks.map((task) => task.id));

  const rawSubtasks = Array.isArray(raw.subtasks) ? raw.subtasks : [];
  if (!Array.isArray(raw.subtasks)) repaired = true;

  const subtasks: Subtask[] = [];
  for (const item of rawSubtasks) {
    if (!isRecord(item)) {
      repaired = true;
      continue;
    }
    const id = asString(item.id);
    const taskId = asString(item.task_id);
    const title = asString(item.title);
    if (!id || !taskId || !title || !taskIds.has(taskId)) {
      repaired = true;
      continue;
    }
    subtasks.push({ id, task_id: taskId, title: title.trim(), is_done: item.is_done === true });
  }

  const rawNotifications = Array.isArray(raw.notifications) ? raw.notifications : [];
  const notifications: AppNotification[] = [];
  for (const item of rawNotifications) {
    if (!isRecord(item)) continue;
    const id = asString(item.id);
    const userId = asString(item.user_id);
    const taskId = asString(item.task_id);
    const type = asNotificationType(item.type);
    const title = asString(item.title);
    const message = asString(item.message);
    if (!id || !userId || !taskId || !type || !title || !message) continue;
    if (!memberIds.has(userId) || !taskIds.has(taskId)) continue;
    notifications.push({
      id,
      user_id: userId,
      task_id: taskId,
      type,
      title,
      message,
      is_read: item.is_read === true,
      created_at: asDateTime(item.created_at, now),
    });
  }

  const rawHistory = Array.isArray(raw.history) ? raw.history : [];
  const history: TaskHistoryEntry[] = [];
  for (const item of rawHistory) {
    if (!isRecord(item)) continue;
    const id = asString(item.id);
    const taskId = asString(item.task_id);
    const taskTitle = asString(item.task_title);
    const action = asString(item.action);
    const details = asString(item.details);
    if (!id || !taskId || !taskTitle || !action || !details) continue;
    const actorRaw = asNullableString(item.actor_id);
    history.push({
      id,
      task_id: taskId,
      task_title: taskTitle,
      actor_id: actorRaw && memberIds.has(actorRaw) ? actorRaw : null,
      action,
      details,
      created_at: asDateTime(item.created_at, now),
    });
  }

  const rawRequests = Array.isArray(raw.extensionRequests) ? raw.extensionRequests : [];
  const extensionRequests: ExtensionRequest[] = [];
  for (const item of rawRequests) {
    if (!isRecord(item)) continue;
    const id = asString(item.id);
    const taskId = asString(item.task_id);
    const requestedBy = asString(item.requested_by);
    const requestedDueDate = parseDateOnly(
      typeof item.requested_due_date === 'string' ? item.requested_due_date : null
    );
    if (!id || !taskId || !requestedBy || !requestedDueDate) continue;
    if (!taskIds.has(taskId) || !memberIds.has(requestedBy)) continue;
    const decidedByRaw = asNullableString(item.decided_by);
    extensionRequests.push({
      id,
      task_id: taskId,
      requested_by: requestedBy,
      requested_due_date: requestedDueDate,
      reason: typeof item.reason === 'string' ? item.reason : '',
      status:
        item.status === 'approved' || item.status === 'declined' ? item.status : 'pending',
      created_at: asDateTime(item.created_at, now),
      decided_by: decidedByRaw && memberIds.has(decidedByRaw) ? decidedByRaw : null,
      decided_at:
        typeof item.decided_at === 'string' ? asDateTime(item.decided_at, now) : null,
    });
  }

  const currentRaw = asString(raw.currentUserId);
  const currentUserId =
    currentRaw && memberIds.has(currentRaw)
      ? currentRaw
      : (members.find((member) => member.role === 'leader')?.id ?? members[0].id);

  return {
    state: {
      lists,
      tasks,
      subtasks,
      members,
      currentUserId,
      notifications,
      history,
      extensionRequests,
    },
    repaired,
  };
}

export async function loadLocalStore(): Promise<LoadResult> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      await saveLocalStore(seed);
      return { state: seed, notice: null };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (parseError) {
      console.warn('Saved TaskFlow data was damaged:', parseError);
      try {
        await AsyncStorage.setItem(BACKUP_KEY, raw);
      } catch {
        // Keeping a backup is best effort. Safe sample data is still returned.
      }
      const seed = createSeedState();
      await saveLocalStore(seed);
      return {
        state: seed,
        notice:
          'Saved data was damaged, so TaskFlow restored safe sample data. A backup was kept on this device.',
      };
    }

    const { state, repaired } = sanitizeState(parsed);
    if (repaired) {
      await saveLocalStore(state);
    }
    return {
      state,
      notice: repaired
        ? 'Some saved data was old or incomplete, so TaskFlow repaired it safely.'
        : null,
    };
  } catch (error) {
    console.warn('Failed to load local tasks, falling back to seed:', error);
    return {
      state: createSeedState(),
      notice: 'TaskFlow could not read saved data, so safe sample data was loaded.',
    };
  }
}

export async function saveLocalStore(state: LocalStoreState): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.warn('Failed to save local tasks:', error);
    return false;
  }
}
