import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  createSeedState,
  generateId,
  loadLocalStore,
  LOCAL_OWNER_ID,
  LOCAL_TEAM_ID,
  LocalStoreState,
  saveLocalStore,
  TEAM_LIST_ID,
} from '@/storage/localTasksStorage';
import {
  AppNotification,
  ExtensionRequest,
  MemberRole,
  NotificationType,
  Subtask,
  Task,
  TaskDraft,
  TaskHistoryEntry,
  TaskList,
  TeamMember,
} from '@/types/taskflow';
import { formatDueDate, parseDateOnly } from '@/utils/dates';

export interface ClearCompletedOptions {
  listId?: string;
  starredOnly?: boolean;
}

interface TaskFlowContextValue {
  isLoading: boolean;
  lists: TaskList[];
  tasks: Task[];
  subtasks: Subtask[];
  members: TeamMember[];
  currentUser: TeamMember | null;
  currentUserId: string;
  notifications: AppNotification[];
  history: TaskHistoryEntry[];
  extensionRequests: ExtensionRequest[];
  storageError: string | null;
  loadNotice: string | null;
  clearStorageError: () => void;
  clearLoadNotice: () => void;
  setCurrentUser: (memberId: string) => void;
  addMember: (
    name: string,
    role: MemberRole,
    photoUrl?: string | null
  ) => TeamMember | null;
  updateMemberPhoto: (memberId: string, photoUrl: string | null) => void;
  deleteMember: (memberId: string) => void;
  createList: (name: string) => TaskList | null;
  renameList: (listId: string, name: string) => void;
  deleteList: (listId: string, moveTasksToListId?: string | null) => void;
  createTask: (draft: TaskDraft) => Task;
  updateTask: (taskId: string, draft: TaskDraft) => void;
  assignTask: (taskId: string, memberId: string | null) => void;
  toggleTaskDone: (taskId: string) => void;
  toggleTaskStar: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  toggleSubtask: (subtaskId: string) => void;
  clearCompletedTasks: (options?: ClearCompletedOptions) => void;
  requestExtension: (
    taskId: string,
    requestedDueDate: string,
    reason: string
  ) => void;
  decideExtension: (requestId: string, approve: boolean) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const TaskFlowContext = createContext<TaskFlowContextValue | null>(null);

const EMPTY_STATE: LocalStoreState = {
  lists: [],
  tasks: [],
  subtasks: [],
  members: [],
  currentUserId: '',
  notifications: [],
  history: [],
  extensionRequests: [],
};

function memberName(state: LocalStoreState, memberId: string | null): string {
  if (!memberId) return 'A member';
  return state.members.find((member) => member.id === memberId)?.name ?? 'A member';
}

function withHistory(
  state: LocalStoreState,
  task: Task,
  actorId: string | null,
  action: string,
  details: string
): TaskHistoryEntry[] {
  const entry: TaskHistoryEntry = {
    id: generateId('history'),
    task_id: task.id,
    task_title: task.title,
    actor_id: actorId,
    action,
    details,
    created_at: new Date().toISOString(),
  };
  return [entry, ...state.history].slice(0, 200);
}

function withNotification(
  state: LocalStoreState,
  userId: string | null,
  task: Task,
  type: NotificationType,
  title: string,
  message: string
): AppNotification[] {
  if (!userId) return state.notifications;
  const notification: AppNotification = {
    id: generateId('notification'),
    user_id: userId,
    task_id: task.id,
    type,
    title,
    message,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  return [notification, ...state.notifications].slice(0, 100);
}

export function getTaskProgress(task: Task, subtasks: Subtask[]): number {
  if (task.status === 'done') return 100;
  if (subtasks.length === 0) return 0;
  const done = subtasks.filter((subtask) => subtask.is_done).length;
  return Math.round((done / subtasks.length) * 100);
}

export function TaskFlowProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LocalStoreState>(EMPTY_STATE);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [loadNotice, setLoadNotice] = useState<string | null>(null);
  const stateRef = useRef<LocalStoreState>(EMPTY_STATE);

  useEffect(() => {
    let active = true;
    loadLocalStore().then((result) => {
      if (!active) return;
      stateRef.current = result.state;
      setState(result.state);
      setLoadNotice(result.notice);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback((next: LocalStoreState) => {
    void saveLocalStore(next).then((saved) => {
      setStorageError(
        saved
          ? null
          : 'Changes could not be saved on this device. Please try again.'
      );
    });
  }, []);

  const updateAndPersist = useCallback(
    (updater: (prev: LocalStoreState) => LocalStoreState) => {
      const next = updater(stateRef.current);
      stateRef.current = next;
      setState(next);
      persist(next);
    },
    [persist]
  );

  const currentUser = useMemo(
    () => state.members.find((member) => member.id === state.currentUserId) ?? null,
    [state.currentUserId, state.members]
  );

  const clearStorageError = useCallback(() => setStorageError(null), []);
  const clearLoadNotice = useCallback(() => setLoadNotice(null), []);

  const setCurrentUser = useCallback(
    (memberId: string) => {
      updateAndPersist((prev) =>
        prev.members.some((member) => member.id === memberId)
          ? { ...prev, currentUserId: memberId }
          : prev
      );
    },
    [updateAndPersist]
  );

  const addMember = useCallback(
    (name: string, role: MemberRole, photoUrl?: string | null): TeamMember | null => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const member: TeamMember = {
        id: generateId('member'),
        name: trimmed,
        role,
        photo_url: photoUrl?.trim() ? photoUrl.trim() : null,
        created_at: new Date().toISOString(),
      };
      updateAndPersist((prev) => ({ ...prev, members: [...prev.members, member] }));
      return member;
    },
    [updateAndPersist]
  );

  const updateMemberPhoto = useCallback(
    (memberId: string, photoUrl: string | null) => {
      updateAndPersist((prev) => ({
        ...prev,
        members: prev.members.map((member) =>
          member.id === memberId
            ? { ...member, photo_url: photoUrl?.trim() ? photoUrl.trim() : null }
            : member
        ),
      }));
    },
    [updateAndPersist]
  );

  const deleteMember = useCallback(
    (memberId: string) => {
      updateAndPersist((prev) => {
        const member = prev.members.find((item) => item.id === memberId);
        if (!member || prev.members.length <= 1) return prev;
        if (
          member.role === 'leader' &&
          prev.members.filter((item) => item.role === 'leader').length <= 1
        ) {
          return prev;
        }

        const members = prev.members.filter((item) => item.id !== memberId);
        const currentUserId =
          prev.currentUserId === memberId
            ? (members.find((item) => item.role === 'leader')?.id ?? members[0].id)
            : prev.currentUserId;

        return {
          ...prev,
          members,
          currentUserId,
          tasks: prev.tasks.map((task) => {
            const assignedTo = task.assigned_to === memberId ? null : task.assigned_to;
            return {
              ...task,
              assigned_to: assignedTo,
              assigned_by: task.assigned_by === memberId ? null : task.assigned_by,
              team_id: assignedTo ? task.team_id : null,
              status:
                !assignedTo && task.status === 'assigned' ? 'accepted' : task.status,
            };
          }),
          notifications: prev.notifications.filter(
            (notification) => notification.user_id !== memberId
          ),
          extensionRequests: prev.extensionRequests
            .filter((request) => request.requested_by !== memberId)
            .map((request) => ({
              ...request,
              decided_by: request.decided_by === memberId ? null : request.decided_by,
            })),
        };
      });
    },
    [updateAndPersist]
  );

  const createList = useCallback(
    (name: string): TaskList | null => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const newList: TaskList = {
        id: generateId('list'),
        owner_id: LOCAL_OWNER_ID,
        name: trimmed,
        created_at: new Date().toISOString(),
      };
      updateAndPersist((prev) => ({
        ...prev,
        lists: [...prev.lists, newList],
      }));
      return newList;
    },
    [updateAndPersist]
  );

  const renameList = useCallback(
    (listId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      updateAndPersist((prev) => ({
        ...prev,
        lists: prev.lists.map((list) =>
          list.id === listId ? { ...list, name: trimmed } : list
        ),
      }));
    },
    [updateAndPersist]
  );

  const deleteList = useCallback(
    (listId: string, moveTasksToListId?: string | null) => {
      updateAndPersist((prev) => {
        if (prev.lists.length <= 1) return prev;
        const remainingLists = prev.lists.filter((list) => list.id !== listId);
        const moveTarget =
          moveTasksToListId &&
          moveTasksToListId !== listId &&
          remainingLists.some((list) => list.id === moveTasksToListId)
            ? moveTasksToListId
            : null;
        const affectedTasks = prev.tasks.filter((task) => task.list_id === listId);
        const removedTaskIds = new Set(
          moveTarget ? [] : affectedTasks.map((task) => task.id)
        );

        let next: LocalStoreState = {
          ...prev,
          lists: remainingLists,
          tasks: moveTarget
            ? prev.tasks.map((task) =>
                task.list_id === listId ? { ...task, list_id: moveTarget } : task
              )
            : prev.tasks.filter((task) => task.list_id !== listId),
          subtasks: moveTarget
            ? prev.subtasks
            : prev.subtasks.filter((subtask) => !removedTaskIds.has(subtask.task_id)),
          notifications: moveTarget
            ? prev.notifications
            : prev.notifications.filter(
                (notification) => !removedTaskIds.has(notification.task_id)
              ),
          extensionRequests: moveTarget
            ? prev.extensionRequests
            : prev.extensionRequests.filter(
                (request) => !removedTaskIds.has(request.task_id)
              ),
        };

        if (moveTarget) {
          const targetName =
            remainingLists.find((list) => list.id === moveTarget)?.name ?? 'another list';
          for (const task of affectedTasks) {
            if (!task.team_id) continue;
            next = {
              ...next,
              history: withHistory(
                next,
                task,
                prev.currentUserId,
                'moved',
                `${memberName(prev, prev.currentUserId)} moved this task to ${targetName}.`
              ),
            };
          }
        }

        return next;
      });
    },
    [updateAndPersist]
  );

  const createTask = useCallback(
    (draft: TaskDraft): Task => {
      const now = new Date().toISOString();
      const taskId = generateId('task');
      const prev = stateRef.current;
      const assignedTo =
        draft.assigned_to && prev.members.some((member) => member.id === draft.assigned_to)
          ? draft.assigned_to
          : null;
      const assignedBy = assignedTo ? (draft.assigned_by ?? prev.currentUserId) : null;

      const newTask: Task = {
        id: taskId,
        title: draft.title.trim(),
        description: draft.description.trim() ? draft.description.trim() : null,
        priority: draft.priority,
        status: assignedTo ? 'assigned' : 'accepted',
        owner_id: LOCAL_OWNER_ID,
        assigned_to: assignedTo,
        assigned_by: assignedBy,
        team_id: assignedTo ? LOCAL_TEAM_ID : null,
        list_id: assignedTo ? TEAM_LIST_ID : draft.list_id,
        is_starred: draft.is_starred,
        estimated_days: null,
        accepted_at: null,
        due_date: parseDateOnly(draft.due_date),
        completed_at: null,
        created_at: now,
      };
      const newSubtasks: Subtask[] = draft.subtasks
        .map((subtask) => ({ ...subtask, title: subtask.title.trim() }))
        .filter((subtask) => subtask.title.length > 0)
        .map((subtask) => ({
          id: subtask.id ?? generateId('sub'),
          task_id: taskId,
          title: subtask.title,
          is_done: subtask.is_done,
        }));

      updateAndPersist((current) => {
        let next: LocalStoreState = {
          ...current,
          tasks: [newTask, ...current.tasks],
          subtasks: [...current.subtasks, ...newSubtasks],
        };
        if (assignedTo) {
          next = {
            ...next,
            history: withHistory(
              next,
              newTask,
              assignedBy,
              'assigned',
              `${memberName(current, assignedBy)} assigned this task to ${memberName(current, assignedTo)}.`
            ),
            notifications: withNotification(
              next,
              assignedTo === current.currentUserId ? null : assignedTo,
              newTask,
              'task_assigned',
              'New task assigned',
              `${memberName(current, assignedBy)} assigned "${newTask.title}" to you.`
            ),
          };
        }
        return next;
      });
      return newTask;
    },
    [updateAndPersist]
  );

  const updateTask = useCallback(
    (taskId: string, draft: TaskDraft) => {
      updateAndPersist((prev) => {
        const oldTask = prev.tasks.find((task) => task.id === taskId);
        if (!oldTask) return prev;

        const assignedTo =
          draft.assigned_to &&
          prev.members.some((member) => member.id === draft.assigned_to)
            ? draft.assigned_to
            : null;
        const assignmentChanged = assignedTo !== oldTask.assigned_to;
        const assignedBy = assignedTo
          ? assignmentChanged
            ? prev.currentUserId
            : (oldTask.assigned_by ?? draft.assigned_by ?? prev.currentUserId)
          : null;
        const actor = prev.members.find(
          (member) => member.id === prev.currentUserId
        );
        const canChangeDeadline = !oldTask.team_id || actor?.role === 'leader';
        const dueDate = canChangeDeadline
          ? parseDateOnly(draft.due_date)
          : oldTask.due_date;
        const deadlineChanged = dueDate !== oldTask.due_date;

        const nextTask: Task = {
          ...oldTask,
          title: draft.title.trim(),
          description: draft.description.trim() ? draft.description.trim() : null,
          priority: draft.priority,
          list_id: assignedTo ? TEAM_LIST_ID : draft.list_id,
          is_starred: draft.is_starred,
          due_date: dueDate,
          assigned_to: assignedTo,
          assigned_by: assignedBy,
          team_id: assignedTo ? LOCAL_TEAM_ID : null,
          status:
            oldTask.status === 'done'
              ? 'done'
              : assignedTo
                ? 'assigned'
                : oldTask.status === 'assigned'
                  ? 'accepted'
                  : oldTask.status,
        };

        const otherSubtasks = prev.subtasks.filter(
          (subtask) => subtask.task_id !== taskId
        );
        const updatedSubtasks: Subtask[] = draft.subtasks
          .map((subtask) => ({ ...subtask, title: subtask.title.trim() }))
          .filter((subtask) => subtask.title.length > 0)
          .map((subtask) => ({
            id: subtask.id ?? generateId('sub'),
            task_id: taskId,
            title: subtask.title,
            is_done: subtask.is_done,
          }));

        let next: LocalStoreState = {
          ...prev,
          tasks: prev.tasks.map((task) => (task.id === taskId ? nextTask : task)),
          subtasks: [...otherSubtasks, ...updatedSubtasks],
        };

        const isTeamTask = Boolean(oldTask.team_id || assignedTo);
        if (!isTeamTask) return next;

        const actorName = memberName(prev, prev.currentUserId);

        if (assignmentChanged) {
          next = {
            ...next,
            history: withHistory(
              next,
              nextTask,
              prev.currentUserId,
              assignedTo ? 'reassigned' : 'unassigned',
              assignedTo
                ? `${actorName} assigned this task to ${memberName(prev, assignedTo)}.`
                : `${actorName} removed the assignee from this task.`
            ),
            notifications: withNotification(
              next,
              assignedTo && assignedTo !== prev.currentUserId ? assignedTo : null,
              nextTask,
              oldTask.assigned_to ? 'task_reassigned' : 'task_assigned',
              oldTask.assigned_to ? 'Task reassigned to you' : 'New task assigned',
              `${actorName} assigned "${nextTask.title}" to you.`
            ),
          };
        }

        if (deadlineChanged) {
          next = {
            ...next,
            history: withHistory(
              next,
              nextTask,
              prev.currentUserId,
              'deadline_changed',
              `${actorName} changed the deadline from ${formatDueDate(oldTask.due_date)} to ${formatDueDate(dueDate)}.`
            ),
            notifications: withNotification(
              next,
              assignedTo && assignedTo !== prev.currentUserId ? assignedTo : null,
              nextTask,
              'deadline_changed',
              'Deadline changed',
              `The deadline for "${nextTask.title}" is now ${formatDueDate(dueDate)}.`
            ),
          };
        }

        if (
          !assignmentChanged &&
          !deadlineChanged &&
          (oldTask.title !== nextTask.title ||
            oldTask.priority !== nextTask.priority ||
            oldTask.list_id !== nextTask.list_id)
        ) {
          next = {
            ...next,
            history: withHistory(
              next,
              nextTask,
              prev.currentUserId,
              'updated',
              `${actorName} updated this task.`
            ),
          };
        }

        return next;
      });
    },
    [updateAndPersist]
  );

  const assignTask = useCallback(
    (taskId: string, memberId: string | null) => {
      updateAndPersist((prev) => {
        const actor = prev.members.find((member) => member.id === prev.currentUserId);
        if (!actor || actor.role !== 'leader') return prev;
        const oldTask = prev.tasks.find((task) => task.id === taskId);
        if (!oldTask || oldTask.assigned_to === memberId) return prev;
        if (memberId && !prev.members.some((member) => member.id === memberId)) {
          return prev;
        }

        const nextTask: Task = {
          ...oldTask,
          assigned_to: memberId,
          assigned_by: memberId ? prev.currentUserId : null,
          team_id: memberId ? LOCAL_TEAM_ID : null,
          list_id: memberId ? TEAM_LIST_ID : oldTask.list_id,
          status:
            oldTask.status === 'done'
              ? 'done'
              : memberId
                ? 'assigned'
                : 'accepted',
        };

        let next: LocalStoreState = {
          ...prev,
          tasks: prev.tasks.map((task) => (task.id === taskId ? nextTask : task)),
        };
        next = {
          ...next,
          history: withHistory(
            next,
            nextTask,
            prev.currentUserId,
            memberId ? 'reassigned' : 'unassigned',
            memberId
              ? `${actor.name} assigned this task to ${memberName(prev, memberId)}.`
              : `${actor.name} removed the assignee from this task.`
          ),
          notifications: withNotification(
            next,
            memberId && memberId !== prev.currentUserId ? memberId : null,
            nextTask,
            oldTask.assigned_to ? 'task_reassigned' : 'task_assigned',
            oldTask.assigned_to ? 'Task reassigned to you' : 'New task assigned',
            `${actor.name} assigned "${nextTask.title}" to you.`
          ),
        };
        return next;
      });
    },
    [updateAndPersist]
  );

  const toggleTaskDone = useCallback(
    (taskId: string) => {
      updateAndPersist((prev) => {
        const oldTask = prev.tasks.find((task) => task.id === taskId);
        if (!oldTask) return prev;
        const willComplete = oldTask.status !== 'done';
        const nextTask: Task = {
          ...oldTask,
          status: willComplete ? 'done' : oldTask.assigned_to ? 'assigned' : 'accepted',
          completed_at: willComplete ? new Date().toISOString() : null,
        };
        let next: LocalStoreState = {
          ...prev,
          tasks: prev.tasks.map((task) => (task.id === taskId ? nextTask : task)),
        };
        if (oldTask.team_id) {
          next = {
            ...next,
            history: withHistory(
              next,
              nextTask,
              prev.currentUserId,
              willComplete ? 'completed' : 'reopened',
              `${memberName(prev, prev.currentUserId)} ${willComplete ? 'completed' : 'reopened'} this task.`
            ),
          };
        }
        return next;
      });
    },
    [updateAndPersist]
  );

  const toggleTaskStar = useCallback(
    (taskId: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === taskId ? { ...task, is_starred: !task.is_starred } : task
        ),
      }));
    },
    [updateAndPersist]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      updateAndPersist((prev) => {
        const oldTask = prev.tasks.find((task) => task.id === taskId);
        if (!oldTask) return prev;
        let next: LocalStoreState = {
          ...prev,
          tasks: prev.tasks.filter((task) => task.id !== taskId),
          subtasks: prev.subtasks.filter((subtask) => subtask.task_id !== taskId),
          notifications: prev.notifications.filter(
            (notification) => notification.task_id !== taskId
          ),
          extensionRequests: prev.extensionRequests.filter(
            (request) => request.task_id !== taskId
          ),
        };
        if (oldTask.team_id) {
          next = {
            ...next,
            history: withHistory(
              next,
              oldTask,
              prev.currentUserId,
              'deleted',
              `${memberName(prev, prev.currentUserId)} deleted this task.`
            ),
          };
        }
        return next;
      });
    },
    [updateAndPersist]
  );

  const toggleSubtask = useCallback(
    (subtaskId: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        subtasks: prev.subtasks.map((subtask) =>
          subtask.id === subtaskId
            ? { ...subtask, is_done: !subtask.is_done }
            : subtask
        ),
      }));
    },
    [updateAndPersist]
  );

  const clearCompletedTasks = useCallback(
    (options?: ClearCompletedOptions) => {
      updateAndPersist((prev) => {
        const toRemove = new Set(
          prev.tasks
            .filter((task) => {
              if (task.status !== 'done') return false;
              if (options?.starredOnly) return task.is_starred;
              if (options?.listId) return task.list_id === options.listId;
              return true;
            })
            .map((task) => task.id)
        );
        return {
          ...prev,
          tasks: prev.tasks.filter((task) => !toRemove.has(task.id)),
          subtasks: prev.subtasks.filter(
            (subtask) => !toRemove.has(subtask.task_id)
          ),
          notifications: prev.notifications.filter(
            (notification) => !toRemove.has(notification.task_id)
          ),
          extensionRequests: prev.extensionRequests.filter(
            (request) => !toRemove.has(request.task_id)
          ),
        };
      });
    },
    [updateAndPersist]
  );

  const requestExtension = useCallback(
    (taskId: string, requestedDueDate: string, reason: string) => {
      const parsedDate = parseDateOnly(requestedDueDate);
      if (!parsedDate) return;
      updateAndPersist((prev) => {
        const task = prev.tasks.find((item) => item.id === taskId);
        if (!task || task.assigned_to !== prev.currentUserId) return prev;
        if (
          prev.extensionRequests.some(
            (request) =>
              request.task_id === taskId &&
              request.requested_by === prev.currentUserId &&
              request.status === 'pending'
          )
        ) {
          return prev;
        }

        const request: ExtensionRequest = {
          id: generateId('extension'),
          task_id: taskId,
          requested_by: prev.currentUserId,
          requested_due_date: parsedDate,
          reason: reason.trim(),
          status: 'pending',
          created_at: new Date().toISOString(),
          decided_by: null,
          decided_at: null,
        };

        let next: LocalStoreState = {
          ...prev,
          extensionRequests: [request, ...prev.extensionRequests],
        };
        next = {
          ...next,
          history: withHistory(
            next,
            task,
            prev.currentUserId,
            'extension_requested',
            `${memberName(prev, prev.currentUserId)} requested a new deadline of ${formatDueDate(parsedDate)}.`
          ),
        };

        const leaderIds = task.assigned_by
          ? [task.assigned_by]
          : prev.members
              .filter((member) => member.role === 'leader')
              .map((member) => member.id);
        for (const leaderId of leaderIds) {
          if (leaderId === prev.currentUserId) continue;
          next = {
            ...next,
            notifications: withNotification(
              next,
              leaderId,
              task,
              'extension_requested',
              'More time requested',
              `${memberName(prev, prev.currentUserId)} requested more time for "${task.title}".`
            ),
          };
        }
        return next;
      });
    },
    [updateAndPersist]
  );

  const decideExtension = useCallback(
    (requestId: string, approve: boolean) => {
      updateAndPersist((prev) => {
        const actor = prev.members.find((member) => member.id === prev.currentUserId);
        if (!actor || actor.role !== 'leader') return prev;
        const request = prev.extensionRequests.find((item) => item.id === requestId);
        if (!request || request.status !== 'pending') return prev;
        const task = prev.tasks.find((item) => item.id === request.task_id);
        if (!task) return prev;

        const decidedAt = new Date().toISOString();
        const nextTask: Task = approve
          ? { ...task, due_date: request.requested_due_date }
          : task;

        let next: LocalStoreState = {
          ...prev,
          tasks: prev.tasks.map((item) => (item.id === task.id ? nextTask : item)),
          extensionRequests: prev.extensionRequests.map((item) =>
            item.id === requestId
              ? {
                  ...item,
                  status: approve ? 'approved' : 'declined',
                  decided_by: prev.currentUserId,
                  decided_at: decidedAt,
                }
              : item
          ),
        };

        next = {
          ...next,
          history: withHistory(
            next,
            nextTask,
            prev.currentUserId,
            approve ? 'extension_approved' : 'extension_declined',
            approve
              ? `${actor.name} approved a new deadline of ${formatDueDate(request.requested_due_date)}.`
              : `${actor.name} declined the request for more time.`
          ),
          notifications: withNotification(
            next,
            request.requested_by === prev.currentUserId ? null : request.requested_by,
            nextTask,
            approve ? 'extension_approved' : 'extension_declined',
            approve ? 'More time approved' : 'More time declined',
            approve
              ? `The deadline for "${nextTask.title}" is now ${formatDueDate(request.requested_due_date)}.`
              : `Your request for more time on "${nextTask.title}" was declined.`
          ),
        };
        return next;
      });
    },
    [updateAndPersist]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        notifications: prev.notifications.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true }
            : notification
        ),
      }));
    },
    [updateAndPersist]
  );

  const markAllNotificationsRead = useCallback(() => {
    updateAndPersist((prev) => ({
      ...prev,
      notifications: prev.notifications.map((notification) =>
        notification.user_id === prev.currentUserId
          ? { ...notification, is_read: true }
          : notification
      ),
    }));
  }, [updateAndPersist]);

  const resetDemoData = useCallback(() => {
    const seed = createSeedState();
    stateRef.current = seed;
    setState(seed);
    setLoadNotice(null);
    persist(seed);
  }, [persist]);

  return (
    <TaskFlowContext.Provider
      value={{
        isLoading,
        lists: state.lists,
        tasks: state.tasks,
        subtasks: state.subtasks,
        members: state.members,
        currentUser,
        currentUserId: state.currentUserId,
        notifications: state.notifications,
        history: state.history,
        extensionRequests: state.extensionRequests,
        storageError,
        loadNotice,
        clearStorageError,
        clearLoadNotice,
        setCurrentUser,
        addMember,
        updateMemberPhoto,
        deleteMember,
        createList,
        renameList,
        deleteList,
        createTask,
        updateTask,
        assignTask,
        toggleTaskDone,
        toggleTaskStar,
        deleteTask,
        toggleSubtask,
        clearCompletedTasks,
        requestExtension,
        decideExtension,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}>
      {children}
    </TaskFlowContext.Provider>
  );
}

export function useTaskFlow() {
  const ctx = useContext(TaskFlowContext);
  if (!ctx) {
    throw new Error('useTaskFlow must be used inside TaskFlowProvider');
  }
  return ctx;
}
