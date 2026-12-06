import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Palette } from '@/constants/colors';
import { TaskList } from '@/types/taskflow';

interface ListManagerModalProps {
  visible: boolean;
  lists: TaskList[];
  taskCountByListId: Record<string, number>;
  onClose: () => void;
  onCreateList: (name: string) => TaskList | null;
  onRenameList: (listId: string, name: string) => void;
  onDeleteList: (listId: string, moveTasksToListId?: string | null) => void;
  onSelectList: (listId: string) => void;
}

export function ListManagerModal({
  visible,
  lists,
  taskCountByListId,
  onClose,
  onCreateList,
  onRenameList,
  onDeleteList,
  onSelectList,
}: ListManagerModalProps) {
  const [newListName, setNewListName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TaskList | null>(null);
  const [moveToListId, setMoveToListId] = useState<string | null>(null);

  const handleCreate = () => {
    const created = onCreateList(newListName);
    if (created) {
      setNewListName('');
      onSelectList(created.id);
    }
  };

  const handleSaveRename = (listId: string) => {
    if (editingName.trim()) {
      onRenameList(listId, editingName);
    }
    setEditingId(null);
    setEditingName('');
  };

  const startDelete = (list: TaskList) => {
    if (lists.length <= 1) {
      Alert.alert('Cannot delete', 'You must keep at least one task list.');
      return;
    }
    const taskCount = taskCountByListId[list.id] ?? 0;
    if (taskCount === 0) {
      Alert.alert('Delete list?', `Delete "${list.name}"?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteList(list.id, null),
        },
      ]);
      return;
    }

    const firstOtherList = lists.find((item) => item.id !== list.id);
    setDeleteTarget(list);
    setMoveToListId(firstOtherList?.id ?? null);
  };

  const confirmMoveAndDelete = () => {
    if (!deleteTarget || !moveToListId) return;
    onDeleteList(deleteTarget.id, moveToListId);
    onSelectList(moveToListId);
    setDeleteTarget(null);
    setMoveToListId(null);
  };

  const confirmDeleteWithTasks = () => {
    if (!deleteTarget) return;
    const taskCount = taskCountByListId[deleteTarget.id] ?? 0;
    Alert.alert(
      'Delete list and tasks?',
      `This will permanently delete "${deleteTarget.name}" and ${taskCount} task(s) inside it.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete all',
          style: 'destructive',
          onPress: () => {
            onDeleteList(deleteTarget.id, null);
            setDeleteTarget(null);
            setMoveToListId(null);
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Manage Lists</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.iconBtn}>
              <Ionicons name="close" size={24} color={Palette.text} />
            </Pressable>
          </View>

          <View style={styles.createRow}>
            <TextInput
              value={newListName}
              onChangeText={setNewListName}
              placeholder="New list name..."
              placeholderTextColor={Palette.textMuted}
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={handleCreate}
            />
            <Pressable
              onPress={handleCreate}
              disabled={!newListName.trim()}
              style={[styles.addBtn, !newListName.trim() && styles.addBtnDisabled]}>
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>

          {deleteTarget && (
            <View style={styles.deletePanel}>
              <Text style={styles.deleteTitle}>Delete “{deleteTarget.name}”?</Text>
              <Text style={styles.deleteText}>
                This list has {taskCountByListId[deleteTarget.id] ?? 0} task(s). Move
                them to another list, or delete them with the list.
              </Text>

              <Text style={styles.deleteLabel}>Move tasks to</Text>
              <View style={styles.chipWrap}>
                {lists
                  .filter((list) => list.id !== deleteTarget.id)
                  .map((list) => {
                    const selected = moveToListId === list.id;
                    return (
                      <Pressable
                        key={list.id}
                        onPress={() => setMoveToListId(list.id)}
                        style={[styles.chip, selected && styles.chipSelected]}>
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                          {list.name}
                        </Text>
                      </Pressable>
                    );
                  })}
              </View>

              <Pressable onPress={confirmMoveAndDelete} style={styles.moveBtn}>
                <Text style={styles.moveBtnText}>Move tasks and delete list</Text>
              </Pressable>
              <Pressable onPress={confirmDeleteWithTasks} style={styles.deleteBtn}>
                <Text style={styles.deleteBtnText}>Delete list and tasks</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setDeleteTarget(null);
                  setMoveToListId(null);
                }}
                style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
            </View>
          )}

          <ScrollView style={styles.listScroll}>
            {lists.map((list) => {
              const isEditing = editingId === list.id;
              const taskCount = taskCountByListId[list.id] ?? 0;
              return (
                <View key={list.id} style={styles.listRow}>
                  {isEditing ? (
                    <View style={styles.editRow}>
                      <TextInput
                        value={editingName}
                        onChangeText={setEditingName}
                        style={[styles.input, { flex: 1 }]}
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={() => handleSaveRename(list.id)}
                      />
                      <Pressable onPress={() => handleSaveRename(list.id)} style={styles.iconBtn}>
                        <Ionicons name="checkmark" size={22} color={Palette.success} />
                      </Pressable>
                    </View>
                  ) : (
                    <>
                      <Pressable
                        onPress={() => {
                          onSelectList(list.id);
                          onClose();
                        }}
                        style={styles.listNameWrap}>
                        <Ionicons name="folder-outline" size={18} color={Palette.primary} />
                        <View style={styles.listTextWrap}>
                          <Text style={styles.listName}>{list.name}</Text>
                          <Text style={styles.listCount}>
                            {taskCount} task{taskCount === 1 ? '' : 's'}
                          </Text>
                        </View>
                      </Pressable>
                      <View style={styles.actions}>
                        <Pressable
                          onPress={() => {
                            setEditingId(list.id);
                            setEditingName(list.name);
                          }}
                          style={styles.iconBtn}
                          accessibilityLabel={`Rename ${list.name}`}>
                          <Ionicons name="pencil-outline" size={18} color={Palette.textSecondary} />
                        </Pressable>
                        <Pressable
                          onPress={() => startDelete(list)}
                          style={styles.iconBtn}
                          accessibilityLabel={`Delete ${list.name}`}>
                          <Ionicons
                            name="trash-outline"
                            size={18}
                            color={lists.length <= 1 ? Palette.textMuted : Palette.danger}
                          />
                        </Pressable>
                      </View>
                    </>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Palette.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    maxHeight: '82%',
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.text,
  },
  createRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: Palette.text,
    backgroundColor: Palette.background,
    minHeight: 46,
  },
  addBtn: {
    backgroundColor: Palette.primary,
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
    minHeight: 46,
  },
  addBtnDisabled: {
    opacity: 0.45,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
  },
  deletePanel: {
    backgroundColor: Palette.warningLight,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  deleteTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Palette.text,
  },
  deleteText: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
  },
  deleteLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    minHeight: 40,
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  moveBtn: {
    backgroundColor: Palette.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    minHeight: 46,
    justifyContent: 'center',
  },
  moveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  deleteBtn: {
    backgroundColor: Palette.dangerLight,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    minHeight: 46,
    justifyContent: 'center',
  },
  deleteBtnText: {
    color: Palette.danger,
    fontWeight: '700',
    fontSize: 14,
  },
  cancelBtn: {
    paddingVertical: 8,
    alignItems: 'center',
    minHeight: 40,
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: Palette.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
  listScroll: {
    maxHeight: 320,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Palette.border,
    minHeight: 56,
  },
  listNameWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  listTextWrap: {
    flex: 1,
    gap: 1,
  },
  listName: {
    fontSize: 15,
    fontWeight: '600',
    color: Palette.text,
  },
  listCount: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
