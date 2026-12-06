import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DeadlinePicker } from '@/components/DeadlinePicker';
import { MemberAvatar } from '@/components/MemberAvatar';
import { Palette, PriorityConfig } from '@/constants/colors';
import { useTaskFlow } from '@/context/TaskFlowContext';
import { Priority } from '@/types/taskflow';
import { formatDateTime, formatDueDate } from '@/utils/dates';

interface DraftSubtask {
  id?: string;
  key: string;
  title: string;
  is_done: boolean;
}

const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'urgent'];

export default function TaskEditorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    taskId?: string;
    listId?: string;
    starred?: string;
  }>();

  const {
    lists,
    tasks,
    subtasks,
    members,
    currentUser,
    history,
    extensionRequests,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskDone,
  } = useTaskFlow();

  const existingTask = useMemo(
    () => (params.taskId ? tasks.find((t) => t.id === params.taskId) : undefined),
    [params.taskId, tasks]
  );

  const initialSubtasks = useMemo<DraftSubtask[]>(() => {
    if (!existingTask) return [];
    return subtasks
      .filter((s) => s.task_id === existingTask.id)
      .map((s) => ({
        id: s.id,
        key: s.id,
        title: s.title,
        is_done: s.is_done,
      }));
  }, [existingTask, subtasks]);

  const [title, setTitle] = useState(existingTask?.title ?? '');
  const [description, setDescription] = useState(
    existingTask?.description ?? ''
  );
  const [priority, setPriority] = useState<Priority>(
    existingTask?.priority ?? 'medium'
  );
  const [listId, setListId] = useState<string>(
    existingTask?.list_id ?? params.listId ?? lists[0]?.id ?? ''
  );
  const [isStarred, setIsStarred] = useState<boolean>(
    existingTask?.is_starred ?? params.starred === '1'
  );
  const [draftSubtasks, setDraftSubtasks] =
    useState<DraftSubtask[]>(initialSubtasks);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [dueDate, setDueDate] = useState<string | null>(
    existingTask?.due_date ?? null
  );
  const [assignedTo, setAssignedTo] = useState<string | null>(
    existingTask?.assigned_to ?? null
  );

  const isEditMode = Boolean(existingTask);
  const isDone = existingTask?.status === 'done';
  const isLeader = currentUser?.role === 'leader';
  const memberById = useMemo(() => {
    const map = new Map<string, (typeof members)[number]>();
    members.forEach((member) => map.set(member.id, member));
    return map;
  }, [members]);
  const assignedByMember = existingTask?.assigned_by
    ? memberById.get(existingTask.assigned_by)
    : undefined;
  const taskHistory = useMemo(
    () =>
      existingTask
        ? history.filter((entry) => entry.task_id === existingTask.id).slice(0, 8)
        : [],
    [existingTask, history]
  );
  const pendingExtension = existingTask
    ? extensionRequests.find(
        (request) =>
          request.task_id === existingTask.id && request.status === 'pending'
      )
    : undefined;

  const handleAddSubtask = () => {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    setDraftSubtasks((prev) => [
      ...prev,
      {
        key: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: trimmed,
        is_done: false,
      },
    ]);
    setNewSubtaskTitle('');
  };

  const handleToggleDraftSubtask = (key: string) => {
    setDraftSubtasks((prev) =>
      prev.map((s) => (s.key === key ? { ...s, is_done: !s.is_done } : s))
    );
  };

  const handleUpdateDraftSubtaskTitle = (key: string, nextTitle: string) => {
    setDraftSubtasks((prev) =>
      prev.map((s) => (s.key === key ? { ...s, title: nextTitle } : s))
    );
  };

  const handleRemoveDraftSubtask = (key: string) => {
    setDraftSubtasks((prev) => prev.filter((s) => s.key !== key));
  };

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Task title required', 'Please enter a title for your task.');
      return;
    }

    const pendingSub = newSubtaskTitle.trim();
    const finalSubtasks = pendingSub
      ? [
          ...draftSubtasks,
          {
            key: `draft-${Date.now()}`,
            title: pendingSub,
            is_done: false,
          },
        ]
      : draftSubtasks;

    const draft = {
      title: title.trim(),
      description: description.trim(),
      priority,
      list_id: listId || lists[0]?.id || '',
      is_starred: isStarred,
      due_date: dueDate,
      assigned_to: isLeader ? assignedTo : (existingTask?.assigned_to ?? null),
      assigned_by: existingTask?.assigned_by ?? currentUser?.id ?? null,
      team_id: existingTask?.team_id ?? null,
      subtasks: finalSubtasks.map((s) => ({
        id: s.id,
        title: s.title,
        is_done: s.is_done,
      })),
    };

    if (existingTask) {
      updateTask(existingTask.id, draft);
    } else {
      createTask(draft);
    }
    router.back();
  };

  const handleDelete = () => {
    if (!existingTask) return;
    Alert.alert('Delete Task', `Delete "${existingTask.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteTask(existingTask.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Ionicons name="close" size={26} color={Palette.text} />
          </Pressable>

          <Text style={styles.topBarTitle}>
            {isEditMode ? 'Edit Task' : 'New Task'}
          </Text>

          <View style={styles.topBarActions}>
            <Pressable
              onPress={() => setIsStarred((s) => !s)}
              hitSlop={10}
              style={styles.starBtn}>
              <Ionicons
                name={isStarred ? 'star' : 'star-outline'}
                size={23}
                color={isStarred ? Palette.star : Palette.textMuted}
              />
            </Pressable>
            <Pressable
              onPress={handleSave}
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && { opacity: 0.85 },
              ]}>
              <Text style={styles.saveBtnText}>Save</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          {/* Title & Description */}
          <View style={styles.card}>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="What needs to be done?"
              placeholderTextColor={Palette.textMuted}
              style={styles.titleInput}
              autoFocus={!isEditMode}
              multiline
            />
            <View style={styles.divider} />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Add details or notes (optional)"
              placeholderTextColor={Palette.textMuted}
              style={styles.descInput}
              multiline
              textAlignVertical="top"
            />
          </View>

          {/* List Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>List</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}>
              {lists.map((list) => {
                const selected = listId === list.id;
                return (
                  <Pressable
                    key={list.id}
                    onPress={() => setListId(list.id)}
                    style={[styles.chip, selected && styles.chipSelected]}>
                    <Ionicons
                      name="folder-outline"
                      size={14}
                      color={selected ? '#FFFFFF' : Palette.textSecondary}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}>
                      {list.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Priority Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Priority</Text>
            <View style={styles.priorityGrid}>
              {PRIORITIES.map((p) => {
                const cfg = PriorityConfig[p];
                const selected = priority === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[
                      styles.priorityPill,
                      selected
                        ? {
                            backgroundColor: cfg.bg,
                            borderColor: cfg.color,
                          }
                        : null,
                    ]}>
                    <View
                      style={[
                        styles.priorityDot,
                        { backgroundColor: cfg.color },
                      ]}
                    />
                    <Text
                      style={[
                        styles.priorityLabel,
                        selected && { color: cfg.color, fontWeight: '700' },
                      ]}>
                      {cfg.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Deadline */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Deadline</Text>
            <View style={styles.card}>
              {existingTask?.team_id && !isLeader ? (
                <>
                  <Text style={styles.assignedByText}>
                    Deadline: {formatDueDate(dueDate)}
                  </Text>
                  <Text style={styles.helpText}>
                    Only a leader can change this deadline. Use Request more time
                    in Teams if you need a new date.
                  </Text>
                </>
              ) : (
                <DeadlinePicker value={dueDate} onChange={setDueDate} />
              )}
            </View>
          </View>

          {/* Team assignment */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Team assignment</Text>
            <View style={styles.card}>
              {assignedByMember && (
                <View style={styles.assignedByRow}>
                  <MemberAvatar member={assignedByMember} size={32} />
                  <Text style={styles.assignedByText}>
                    Assigned by {assignedByMember.name}
                  </Text>
                </View>
              )}

              {isLeader ? (
                <>
                  <Text style={styles.helpText}>
                    Choose a member to make this a team task, or keep it personal.
                  </Text>
                  <View style={styles.memberWrap}>
                    <Pressable
                      onPress={() => setAssignedTo(null)}
                      style={[
                        styles.memberChip,
                        assignedTo === null && styles.memberChipSelected,
                      ]}>
                      <Text
                        style={[
                          styles.memberChipText,
                          assignedTo === null && styles.memberChipTextSelected,
                        ]}>
                        Personal task
                      </Text>
                    </Pressable>
                    {members.map((member) => {
                      const selected = assignedTo === member.id;
                      return (
                        <Pressable
                          key={member.id}
                          onPress={() => setAssignedTo(member.id)}
                          style={[
                            styles.memberChip,
                            selected && styles.memberChipSelected,
                          ]}>
                          <MemberAvatar member={member} size={24} />
                          <Text
                            style={[
                              styles.memberChipText,
                              selected && styles.memberChipTextSelected,
                            ]}>
                            {member.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {!!assignedTo && (
                    <Text style={styles.helpText}>
                      This task will be saved in the Team Tasks list.
                    </Text>
                  )}
                </>
              ) : (
                <Text style={styles.helpText}>
                  {existingTask?.assigned_to
                    ? `Assigned to ${memberById.get(existingTask.assigned_to)?.name ?? 'a member'}. Only a leader can reassign this task.`
                    : 'Personal task. Only a leader can assign this task to a team member.'}
                </Text>
              )}

              {!!pendingExtension && (
                <Text style={styles.helpText}>
                  More time was requested until{' '}
                  {formatDueDate(pendingExtension.requested_due_date)}. A leader can
                  approve it in Teams.
                </Text>
              )}
            </View>
          </View>

          {/* Subtasks */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Subtasks ({draftSubtasks.length})
            </Text>
            <View style={styles.card}>
              {draftSubtasks.map((sub) => (
                <View key={sub.key} style={styles.subtaskItem}>
                  <Pressable
                    onPress={() => handleToggleDraftSubtask(sub.key)}
                    hitSlop={8}
                    style={[
                      styles.subCheckbox,
                      sub.is_done && styles.subCheckboxChecked,
                    ]}>
                    {sub.is_done && (
                      <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                    )}
                  </Pressable>
                  <TextInput
                    value={sub.title}
                    onChangeText={(txt) =>
                      handleUpdateDraftSubtaskTitle(sub.key, txt)
                    }
                    style={[
                      styles.subtaskInput,
                      sub.is_done && styles.subtaskInputDone,
                    ]}
                  />
                  <Pressable
                    onPress={() => handleRemoveDraftSubtask(sub.key)}
                    hitSlop={8}>
                    <Ionicons
                      name="close-circle-outline"
                      size={20}
                      color={Palette.textMuted}
                    />
                  </Pressable>
                </View>
              ))}

              <View style={styles.addSubRow}>
                <Ionicons
                  name="add-circle-outline"
                  size={20}
                  color={Palette.primary}
                />
                <TextInput
                  value={newSubtaskTitle}
                  onChangeText={setNewSubtaskTitle}
                  placeholder="Add a subtask..."
                  placeholderTextColor={Palette.textMuted}
                  style={styles.addSubInput}
                  returnKeyType="done"
                  onSubmitEditing={handleAddSubtask}
                />
                {newSubtaskTitle.trim().length > 0 && (
                  <Pressable
                    onPress={handleAddSubtask}
                    style={styles.addSubBtn}>
                    <Text style={styles.addSubBtnText}>Add</Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          {isEditMode && taskHistory.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>History</Text>
              <View style={styles.card}>
                {taskHistory.map((entry) => {
                  const actor = entry.actor_id
                    ? memberById.get(entry.actor_id)
                    : undefined;
                  return (
                    <View key={entry.id} style={styles.historyRow}>
                      <MemberAvatar member={actor} name={actor?.name} size={28} />
                      <View style={styles.historyTextWrap}>
                        <Text style={styles.historyText}>{entry.details}</Text>
                        <Text style={styles.historyDate}>
                          {formatDateTime(entry.created_at)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Edit Mode Actions */}
          {isEditMode && existingTask && (
            <View style={styles.footerActions}>
              <Pressable
                onPress={() => {
                  toggleTaskDone(existingTask.id);
                  router.back();
                }}
                style={styles.completeBtn}>
                <Ionicons
                  name={
                    isDone ? 'refresh-outline' : 'checkmark-circle-outline'
                  }
                  size={20}
                  color={Palette.primary}
                />
                <Text style={styles.completeBtnText}>
                  {isDone ? 'Mark as Pending' : 'Mark as Completed'}
                </Text>
              </Pressable>

              <Pressable onPress={handleDelete} style={styles.deleteBtn}>
                <Ionicons
                  name="trash-outline"
                  size={20}
                  color={Palette.danger}
                />
                <Text style={styles.deleteBtnText}>Delete Task</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: Palette.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: Palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  starBtn: {
    padding: 4,
  },
  saveBtn: {
    backgroundColor: Palette.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  scrollContent: {
    padding: 18,
    gap: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 14,
    gap: 10,
  },
  titleInput: {
    fontSize: 18,
    fontWeight: '600',
    color: Palette.text,
    minHeight: 36,
    paddingVertical: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
  },
  descInput: {
    fontSize: 14,
    color: Palette.textSecondary,
    minHeight: 72,
    lineHeight: 20,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    minHeight: 42,
  },
  chipSelected: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  priorityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  priorityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  priorityLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  subtaskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Palette.border,
  },
  subCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Palette.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subCheckboxChecked: {
    backgroundColor: Palette.success,
    borderColor: Palette.success,
  },
  subtaskInput: {
    flex: 1,
    fontSize: 14,
    color: Palette.text,
    paddingVertical: 4,
  },
  subtaskInputDone: {
    textDecorationLine: 'line-through',
    color: Palette.textMuted,
  },
  addSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 2,
  },
  addSubInput: {
    flex: 1,
    fontSize: 14,
    color: Palette.text,
    paddingVertical: 6,
  },
  addSubBtn: {
    backgroundColor: Palette.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addSubBtnText: {
    color: Palette.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  helpText: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
  },
  assignedByRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  assignedByText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
  },
  memberWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    minHeight: 44,
  },
  memberChipSelected: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  memberChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  memberChipTextSelected: {
    color: '#FFFFFF',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 4,
  },
  historyTextWrap: {
    flex: 1,
    gap: 2,
  },
  historyText: {
    fontSize: 13,
    lineHeight: 18,
    color: Palette.text,
  },
  historyDate: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  footerActions: {
    gap: 10,
    marginTop: 6,
  },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.primaryLight,
    paddingVertical: 14,
    borderRadius: 12,
  },
  completeBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.primary,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.dangerLight,
    paddingVertical: 14,
    borderRadius: 12,
  },
  deleteBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.danger,
  },
});
