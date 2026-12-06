import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListManagerModal } from '@/components/ListManagerModal';
import { TaskCard } from '@/components/TaskCard';
import { Palette } from '@/constants/colors';
import { useTaskFlow } from '@/context/TaskFlowContext';

const STARRED_TAB = '__starred__';

export default function MyTasksScreen() {
  const router = useRouter();
  const {
    isLoading,
    lists,
    tasks,
    subtasks,
    members,
    storageError,
    loadNotice,
    clearStorageError,
    clearLoadNotice,
    createList,
    renameList,
    deleteList,
    toggleTaskDone,
    toggleTaskStar,
    toggleSubtask,
    clearCompletedTasks,
  } = useTaskFlow();

  const [selectedListId, setSelectedListId] = useState<string>('list-my-tasks');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCompleted, setShowCompleted] = useState(true);
  const [listModalVisible, setListModalVisible] = useState(false);

  // Ensure selectedListId stays valid if lists change
  const effectiveSelectedId = useMemo(() => {
    if (selectedListId === STARRED_TAB) return STARRED_TAB;
    if (lists.some((l) => l.id === selectedListId)) return selectedListId;
    return lists[0]?.id ?? STARRED_TAB;
  }, [lists, selectedListId]);

  const listNameById = useMemo(() => {
    const map = new Map<string, string>();
    lists.forEach((l) => map.set(l.id, l.name));
    return map;
  }, [lists]);

  const memberById = useMemo(() => {
    const map = new Map<string, (typeof members)[number]>();
    members.forEach((member) => map.set(member.id, member));
    return map;
  }, [members]);

  const taskCountByListId = useMemo(() => {
    const counts: Record<string, number> = {};
    lists.forEach((list) => {
      counts[list.id] = 0;
    });
    tasks.forEach((task) => {
      if (task.list_id) counts[task.list_id] = (counts[task.list_id] ?? 0) + 1;
    });
    return counts;
  }, [lists, tasks]);

  const subtasksByTaskId = useMemo(() => {
    const map = new Map<string, typeof subtasks>();
    for (const sub of subtasks) {
      const existing = map.get(sub.task_id) ?? [];
      existing.push(sub);
      map.set(sub.task_id, existing);
    }
    return map;
  }, [subtasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesScope =
        effectiveSelectedId === STARRED_TAB
          ? task.is_starred
          : task.list_id === effectiveSelectedId;
      if (!matchesScope) return false;
      if (!q) return true;
      return (
        task.title.toLowerCase().includes(q) ||
        (task.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [tasks, effectiveSelectedId, searchQuery]);

  const activeTasks = useMemo(
    () => filteredTasks.filter((t) => t.status !== 'done'),
    [filteredTasks]
  );

  const completedTasks = useMemo(
    () => filteredTasks.filter((t) => t.status === 'done'),
    [filteredTasks]
  );

  const starredCount = useMemo(
    () => tasks.filter((t) => t.is_starred && t.status !== 'done').length,
    [tasks]
  );

  const handleOpenNewTask = () => {
    const defaultList =
      effectiveSelectedId === STARRED_TAB
        ? lists[0]?.id ?? ''
        : effectiveSelectedId;
    router.push({
      pathname: '/task-editor',
      params: {
        listId: defaultList,
        starred: effectiveSelectedId === STARRED_TAB ? '1' : '0',
      },
    });
  };

  const handleClearCompleted = () => {
    const isStarredView = effectiveSelectedId === STARRED_TAB;
    Alert.alert(
      'Clear completed tasks?',
      isStarredView
        ? 'Only completed starred tasks will be permanently removed.'
        : 'Completed tasks in this list will be permanently removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () =>
            clearCompletedTasks(
              isStarredView
                ? { starredOnly: true }
                : { listId: effectiveSelectedId }
            ),
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={Palette.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandTitle}>TaskFlow</Text>
          <Text style={styles.brandSubtitle}>
            {effectiveSelectedId === STARRED_TAB
              ? 'Starred Personal Tasks'
              : `${listNameById.get(effectiveSelectedId) ?? 'My Tasks'} • ${activeTasks.length} pending`}
          </Text>
        </View>
        <Pressable
          onPress={() => setListModalVisible(true)}
          style={styles.manageListsBtn}>
          <Ionicons name="folder-open-outline" size={18} color={Palette.primary} />
          <Text style={styles.manageListsText}>Lists</Text>
        </Pressable>
      </View>

      {!!storageError && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{storageError}</Text>
          <Pressable onPress={clearStorageError} hitSlop={8}>
            <Text style={styles.bannerAction}>Dismiss</Text>
          </Pressable>
        </View>
      )}

      {!!loadNotice && (
        <View style={styles.noticeBanner}>
          <Text style={styles.noticeBannerText}>{loadNotice}</Text>
          <Pressable onPress={clearLoadNotice} hitSlop={8}>
            <Text style={styles.bannerAction}>Dismiss</Text>
          </Pressable>
        </View>
      )}

      {/* Google Tasks style horizontal list tabs */}
      <View style={styles.listTabsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listTabsContent}>
          <Pressable
            onPress={() => setSelectedListId(STARRED_TAB)}
            style={[
              styles.listPill,
              effectiveSelectedId === STARRED_TAB && styles.listPillActive,
            ]}>
            <Ionicons
              name={effectiveSelectedId === STARRED_TAB ? 'star' : 'star-outline'}
              size={15}
              color={
                effectiveSelectedId === STARRED_TAB ? '#FFFFFF' : Palette.star
              }
            />
            <Text
              style={[
                styles.listPillText,
                effectiveSelectedId === STARRED_TAB && styles.listPillTextActive,
              ]}>
              Starred{starredCount > 0 ? ` (${starredCount})` : ''}
            </Text>
          </Pressable>

          {lists.map((list) => {
            const isSelected = effectiveSelectedId === list.id;
            const pendingCount = tasks.filter(
              (t) => t.list_id === list.id && t.status !== 'done'
            ).length;
            return (
              <Pressable
                key={list.id}
                onPress={() => setSelectedListId(list.id)}
                style={[
                  styles.listPill,
                  isSelected && styles.listPillActive,
                ]}>
                <Text
                  style={[
                    styles.listPillText,
                    isSelected && styles.listPillTextActive,
                  ]}>
                  {list.name}
                  {pendingCount > 0 ? ` (${pendingCount})` : ''}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => setListModalVisible(true)}
            style={styles.newListPill}>
            <Ionicons name="add" size={16} color={Palette.primary} />
            <Text style={styles.newListPillText}>New List</Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={Palette.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search personal tasks..."
          placeholderTextColor={Palette.textMuted}
          style={styles.searchInput}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={Palette.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Tasks List */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {activeTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name={
                effectiveSelectedId === STARRED_TAB
                  ? 'star-outline'
                  : 'checkmark-done-circle-outline'
              }
              size={44}
              color={Palette.primary}
            />
            <Text style={styles.emptyTitle}>
              {searchQuery.trim()
                ? 'No matching tasks'
                : effectiveSelectedId === STARRED_TAB
                  ? 'No starred tasks yet'
                  : 'All caught up!'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery.trim()
                ? 'Try a different keyword or clear the search filter.'
                : 'Tap the + button below to add a personal task with subtasks and priority.'}
            </Text>
          </View>
        ) : (
          <View style={styles.taskGroup}>
            {activeTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                subtasks={subtasksByTaskId.get(task.id) ?? []}
                listName={
                  task.list_id ? listNameById.get(task.list_id) : undefined
                }
                showListBadge={effectiveSelectedId === STARRED_TAB}
                assignee={
                  task.assigned_to ? memberById.get(task.assigned_to) : undefined
                }
                assignedBy={
                  task.assigned_by ? memberById.get(task.assigned_by) : undefined
                }
                onPress={() =>
                  router.push({
                    pathname: '/task-editor',
                    params: { taskId: task.id },
                  })
                }
                onToggleDone={() => toggleTaskDone(task.id)}
                onToggleStar={() => toggleTaskStar(task.id)}
                onToggleSubtask={toggleSubtask}
              />
            ))}
          </View>
        )}

        {completedTasks.length > 0 && (
          <View style={styles.completedSection}>
            <View style={styles.completedHeader}>
              <Pressable
                onPress={() => setShowCompleted((v) => !v)}
                style={styles.completedToggle}>
                <Ionicons
                  name={showCompleted ? 'chevron-down' : 'chevron-forward'}
                  size={18}
                  color={Palette.textSecondary}
                />
                <Text style={styles.completedTitle}>
                  Completed ({completedTasks.length})
                </Text>
              </Pressable>
              <Pressable onPress={handleClearCompleted} style={styles.clearBtn}>
                <Text style={styles.clearBtnText}>Clear all</Text>
              </Pressable>
            </View>

            {showCompleted && (
              <View style={styles.taskGroup}>
                {completedTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    subtasks={subtasksByTaskId.get(task.id) ?? []}
                    listName={
                      task.list_id ? listNameById.get(task.list_id) : undefined
                    }
                    showListBadge={effectiveSelectedId === STARRED_TAB}
                    assignee={
                      task.assigned_to ? memberById.get(task.assigned_to) : undefined
                    }
                    assignedBy={
                      task.assigned_by ? memberById.get(task.assigned_by) : undefined
                    }
                    onPress={() =>
                      router.push({
                        pathname: '/task-editor',
                        params: { taskId: task.id },
                      })
                    }
                    onToggleDone={() => toggleTaskDone(task.id)}
                    onToggleStar={() => toggleTaskStar(task.id)}
                    onToggleSubtask={toggleSubtask}
                  />
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Floating Add Button */}
      <Pressable
        onPress={handleOpenNewTask}
        accessibilityRole="button"
        accessibilityLabel="Add new task"
        style={({ pressed }) => [
          styles.fab,
          pressed && styles.fabPressed,
        ]}>
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>

      <ListManagerModal
        visible={listModalVisible}
        lists={lists}
        taskCountByListId={taskCountByListId}
        onClose={() => setListModalVisible(false)}
        onCreateList={createList}
        onRenameList={renameList}
        onDeleteList={deleteList}
        onSelectList={setSelectedListId}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.background,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Palette.text,
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 13,
    color: Palette.textSecondary,
    marginTop: 2,
  },
  manageListsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    minHeight: 44,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 18,
    marginTop: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Palette.dangerLight,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: Palette.danger,
    fontWeight: '600',
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 18,
    marginTop: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Palette.warningLight,
  },
  noticeBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: Palette.textSecondary,
    fontWeight: '600',
  },
  bannerAction: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.primary,
  },
  manageListsText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.primary,
  },
  listTabsWrap: {
    paddingVertical: 8,
  },
  listTabsContent: {
    paddingHorizontal: 18,
    gap: 8,
  },
  listPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    minHeight: 42,
  },
  listPillActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  listPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  listPillTextActive: {
    color: '#FFFFFF',
  },
  newListPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Palette.primaryLight,
  },
  newListPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.primary,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 18,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    minHeight: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Palette.text,
    paddingVertical: 0,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 100,
    gap: 16,
  },
  taskGroup: {
    gap: 10,
  },
  emptyCard: {
    backgroundColor: Palette.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Palette.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  completedSection: {
    marginTop: 6,
    gap: 10,
  },
  completedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  completedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  completedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.textSecondary,
  },
  clearBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.danger,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
  },
  fabPressed: {
    transform: [{ scale: 0.96 }],
    backgroundColor: Palette.primaryDark,
  },
});
