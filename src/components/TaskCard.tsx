import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MemberAvatar } from '@/components/MemberAvatar';
import { Palette, PriorityConfig } from '@/constants/colors';
import { getTaskProgress } from '@/context/TaskFlowContext';
import { Subtask, Task, TeamMember } from '@/types/taskflow';
import { formatDueDate, isDueToday, isOverdue } from '@/utils/dates';

interface TaskCardProps {
  task: Task;
  subtasks: Subtask[];
  listName?: string;
  showListBadge?: boolean;
  assignee?: TeamMember | null;
  assignedBy?: TeamMember | null;
  onPress: () => void;
  onToggleDone: () => void;
  onToggleStar: () => void;
  onToggleSubtask: (subtaskId: string) => void;
}

export function TaskCard({
  task,
  subtasks,
  listName,
  showListBadge = false,
  assignee,
  assignedBy,
  onPress,
  onToggleDone,
  onToggleStar,
  onToggleSubtask,
}: TaskCardProps) {
  const isDone = task.status === 'done';
  const priorityStyle = PriorityConfig[task.priority];
  const completedSubtasks = subtasks.filter((subtask) => subtask.is_done).length;
  const progress = getTaskProgress(task, subtasks);
  const overdue = !isDone && isOverdue(task.due_date);
  const dueToday = !isDone && isDueToday(task.due_date);

  return (
    <View style={[styles.card, isDone && styles.cardDone]}>
      <View style={styles.mainRow}>
        <Pressable
          onPress={onToggleDone}
          hitSlop={12}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isDone }}
          accessibilityLabel={`Mark ${task.title} as ${isDone ? 'pending' : 'done'}`}
          style={[styles.checkbox, isDone && styles.checkboxChecked]}>
          {isDone && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
        </Pressable>

        <Pressable onPress={onPress} style={styles.content}>
          <Text style={[styles.title, isDone && styles.titleDone]} numberOfLines={2}>
            {task.title}
          </Text>

          {!!task.description && (
            <Text
              style={[styles.description, isDone && styles.descriptionDone]}
              numberOfLines={2}>
              {task.description}
            </Text>
          )}

          <View style={styles.metaRow}>
            <View style={[styles.badge, { backgroundColor: priorityStyle.bg }]}>
              <Text style={[styles.badgeText, { color: priorityStyle.color }]}>
                {priorityStyle.label}
              </Text>
            </View>

            {!!task.due_date && (
              <View
                style={[
                  styles.deadlineBadge,
                  overdue && styles.deadlineOverdue,
                  dueToday && styles.deadlineToday,
                ]}>
                <Ionicons
                  name="calendar-outline"
                  size={12}
                  color={overdue ? Palette.danger : Palette.textSecondary}
                />
                <Text
                  style={[
                    styles.deadlineText,
                    overdue && styles.deadlineTextOverdue,
                  ]}>
                  {overdue ? 'Overdue: ' : 'Due '}
                  {formatDueDate(task.due_date)}
                </Text>
              </View>
            )}

            {showListBadge && !!listName && (
              <View style={styles.listBadge}>
                <Ionicons
                  name="folder-outline"
                  size={12}
                  color={Palette.textSecondary}
                />
                <Text style={styles.listBadgeText}>{listName}</Text>
              </View>
            )}

            {subtasks.length > 0 && (
              <View style={styles.subtaskBadge}>
                <Ionicons
                  name="git-branch-outline"
                  size={12}
                  color={Palette.textSecondary}
                />
                <Text style={styles.subtaskBadgeText}>
                  {completedSubtasks}/{subtasks.length}
                </Text>
              </View>
            )}
          </View>

          {!!assignee && (
            <View style={styles.assigneeRow}>
              <MemberAvatar member={assignee} size={24} />
              <Text style={styles.assigneeText}>
                Assigned to {assignee.name}
                {assignedBy ? ` by ${assignedBy.name}` : ''}
              </Text>
            </View>
          )}

          {subtasks.length > 0 && (
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progress}%` }]} />
              </View>
              <Text style={styles.progressText}>{progress}% done</Text>
            </View>
          )}
        </Pressable>

        <Pressable
          onPress={onToggleStar}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={task.is_starred ? 'Unstar task' : 'Star task'}
          style={styles.starButton}>
          <Ionicons
            name={task.is_starred ? 'star' : 'star-outline'}
            size={22}
            color={task.is_starred ? Palette.star : Palette.textMuted}
          />
        </Pressable>
      </View>

      {subtasks.length > 0 && !isDone && (
        <View style={styles.subtaskList}>
          {subtasks.map((subtask) => (
            <Pressable
              key={subtask.id}
              onPress={() => onToggleSubtask(subtask.id)}
              style={styles.subtaskRow}>
              <View
                style={[
                  styles.subCheckbox,
                  subtask.is_done && styles.subCheckboxChecked,
                ]}>
                {subtask.is_done && (
                  <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                )}
              </View>
              <Text
                style={[
                  styles.subtaskTitle,
                  subtask.is_done && styles.subtaskTitleDone,
                ]}
                numberOfLines={1}>
                {subtask.title}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 10,
  },
  cardDone: {
    backgroundColor: '#FAFBFD',
    opacity: 0.78,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Palette.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  content: {
    flex: 1,
    gap: 4,
    minHeight: 44,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: Palette.text,
    lineHeight: 22,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: Palette.textMuted,
  },
  description: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 18,
  },
  descriptionDone: {
    color: Palette.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  deadlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Palette.surfaceMuted,
  },
  deadlineToday: {
    backgroundColor: Palette.warningLight,
  },
  deadlineOverdue: {
    backgroundColor: Palette.dangerLight,
  },
  deadlineText: {
    fontSize: 11,
    color: Palette.textSecondary,
    fontWeight: '600',
  },
  deadlineTextOverdue: {
    color: Palette.danger,
  },
  listBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Palette.surfaceMuted,
  },
  listBadgeText: {
    fontSize: 11,
    color: Palette.textSecondary,
    fontWeight: '500',
  },
  subtaskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Palette.surfaceMuted,
  },
  subtaskBadgeText: {
    fontSize: 11,
    color: Palette.textSecondary,
    fontWeight: '500',
  },
  assigneeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 4,
  },
  assigneeText: {
    flex: 1,
    fontSize: 12,
    color: Palette.textSecondary,
    fontWeight: '600',
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
  },
  progressTrack: {
    flex: 1,
    height: 7,
    borderRadius: 999,
    backgroundColor: Palette.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: Palette.success,
  },
  progressText: {
    fontSize: 11,
    color: Palette.textSecondary,
    fontWeight: '600',
  },
  starButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -6,
    marginRight: -8,
  },
  subtaskList: {
    marginLeft: 40,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Palette.border,
    gap: 4,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 36,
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
  subtaskTitle: {
    flex: 1,
    fontSize: 13,
    color: Palette.textSecondary,
  },
  subtaskTitleDone: {
    textDecorationLine: 'line-through',
    color: Palette.textMuted,
  },
});
