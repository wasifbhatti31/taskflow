import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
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

import { DeadlinePicker } from '@/components/DeadlinePicker';
import { MemberAvatar } from '@/components/MemberAvatar';
import { Palette } from '@/constants/colors';
import { getTaskProgress, useTaskFlow } from '@/context/TaskFlowContext';
import { TEAM_LIST_ID } from '@/storage/localTasksStorage';
import { MemberRole, Task, TeamMember } from '@/types/taskflow';
import { addDaysDateOnly, formatDateTime, formatDueDate } from '@/utils/dates';

async function pickProfilePhoto(): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      'Photo permission needed',
      'You can continue without a photo, or allow photo access to add one.'
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  if (result.canceled || result.assets.length === 0) return null;
  return result.assets[0].uri;
}

export default function TeamsScreen() {
  const router = useRouter();
  const {
    isLoading,
    tasks,
    subtasks,
    members,
    currentUser,
    currentUserId,
    notifications,
    history,
    extensionRequests,
    storageError,
    loadNotice,
    clearStorageError,
    clearLoadNotice,
    setCurrentUser,
    addMember,
    updateMemberPhoto,
    deleteMember,
    createTask,
    assignTask,
    toggleTaskDone,
    requestExtension,
    decideExtension,
    markNotificationRead,
    markAllNotificationsRead,
  } = useTaskFlow();

  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<MemberRole>('member');
  const [newMemberPhoto, setNewMemberPhoto] = useState<string | null>(null);

  const [assignTitle, setAssignTitle] = useState('');
  const [assignToId, setAssignToId] = useState<string | null>(null);
  const [assignDueDate, setAssignDueDate] = useState<string | null>(null);

  const [reassignTaskId, setReassignTaskId] = useState<string | null>(null);
  const [extensionTaskId, setExtensionTaskId] = useState<string | null>(null);
  const [extensionDate, setExtensionDate] = useState<string | null>(null);
  const [extensionReason, setExtensionReason] = useState('');

  const isLeader = currentUser?.role === 'leader';

  const memberById = useMemo(() => {
    const map = new Map<string, TeamMember>();
    members.forEach((member) => map.set(member.id, member));
    return map;
  }, [members]);

  const subtasksByTaskId = useMemo(() => {
    const map = new Map<string, typeof subtasks>();
    subtasks.forEach((subtask) => {
      const existing = map.get(subtask.task_id) ?? [];
      existing.push(subtask);
      map.set(subtask.task_id, existing);
    });
    return map;
  }, [subtasks]);

  const teamTasks = useMemo(
    () => tasks.filter((task) => task.team_id || task.assigned_to),
    [tasks]
  );

  const myAssignedTasks = useMemo(
    () => teamTasks.filter((task) => task.assigned_to === currentUserId),
    [currentUserId, teamTasks]
  );

  const pendingRequests = useMemo(
    () => extensionRequests.filter((request) => request.status === 'pending'),
    [extensionRequests]
  );

  const myNotifications = useMemo(
    () => notifications.filter((notification) => notification.user_id === currentUserId),
    [currentUserId, notifications]
  );
  const unreadCount = myNotifications.filter((notification) => !notification.is_read).length;

  const effectiveAssignToId =
    assignToId && memberById.has(assignToId)
      ? assignToId
      : (members.find((member) => member.id !== currentUserId)?.id ??
        members[0]?.id ??
        null);

  const memberStats = (memberId: string) => {
    const assigned = teamTasks.filter((task) => task.assigned_to === memberId);
    const done = assigned.filter((task) => task.status === 'done').length;
    const progress =
      assigned.length === 0
        ? 0
        : Math.round(
            assigned.reduce(
              (total, task) =>
                total + getTaskProgress(task, subtasksByTaskId.get(task.id) ?? []),
              0
            ) / assigned.length
          );
    return { assignedCount: assigned.length, doneCount: done, progress };
  };

  const handleAddMember = () => {
    if (!newMemberName.trim()) {
      Alert.alert('Name required', 'Please enter the member name.');
      return;
    }
    const created = addMember(newMemberName, newMemberRole, newMemberPhoto);
    if (created) {
      setNewMemberName('');
      setNewMemberRole('member');
      setNewMemberPhoto(null);
    }
  };

  const handlePickNewMemberPhoto = async () => {
    const uri = await pickProfilePhoto();
    if (uri) setNewMemberPhoto(uri);
  };

  const handleMemberPhotoPress = (member: TeamMember) => {
    const changePhoto = async () => {
      const uri = await pickProfilePhoto();
      if (uri) updateMemberPhoto(member.id, uri);
    };

    if (!member.photo_url) {
      void changePhoto();
      return;
    }

    Alert.alert(member.name, 'Change or remove this profile picture?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Change photo', onPress: () => void changePhoto() },
      {
        text: 'Remove photo',
        style: 'destructive',
        onPress: () => updateMemberPhoto(member.id, null),
      },
    ]);
  };

  const handleDeleteMember = (member: TeamMember) => {
    if (
      member.role === 'leader' &&
      members.filter((item) => item.role === 'leader').length <= 1
    ) {
      Alert.alert('Cannot delete', 'The team must keep at least one leader.');
      return;
    }
    Alert.alert(
      'Delete member?',
      `Delete ${member.name}? Their assigned tasks will become unassigned.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMember(member.id),
        },
      ]
    );
  };

  const handleAssignTask = () => {
    if (!assignTitle.trim()) {
      Alert.alert('Task title required', 'Please enter a task title.');
      return;
    }
    if (!effectiveAssignToId) {
      Alert.alert('Choose a member', 'Please choose who should do this task.');
      return;
    }
    createTask({
      title: assignTitle.trim(),
      description: '',
      priority: 'medium',
      list_id: TEAM_LIST_ID,
      is_starred: false,
      due_date: assignDueDate,
      assigned_to: effectiveAssignToId,
      assigned_by: currentUserId,
      team_id: 'local-team',
      subtasks: [],
    });
    setAssignTitle('');
    setAssignDueDate(null);
  };

  const handleReassign = (task: Task, memberId: string) => {
    const member = memberById.get(memberId);
    if (!member) return;
    Alert.alert('Reassign task?', `Assign "${task.title}" to ${member.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reassign',
        onPress: () => {
          assignTask(task.id, memberId);
          setReassignTaskId(null);
        },
      },
    ]);
  };

  const openExtensionForm = (task: Task) => {
    setExtensionTaskId(task.id);
    setExtensionDate(addDaysDateOnly(3));
    setExtensionReason('');
  };

  const handleSendExtension = (task: Task) => {
    if (!extensionDate) {
      Alert.alert('Choose a date', 'Please choose the new deadline you need.');
      return;
    }
    if (task.due_date && extensionDate <= task.due_date) {
      Alert.alert('Choose a later date', 'The new deadline should be after the current deadline.');
      return;
    }
    if (
      extensionRequests.some(
        (request) =>
          request.task_id === task.id &&
          request.requested_by === currentUserId &&
          request.status === 'pending'
      )
    ) {
      Alert.alert('Request already sent', 'A leader still needs to answer your last request.');
      return;
    }
    requestExtension(task.id, extensionDate, extensionReason);
    setExtensionTaskId(null);
    setExtensionReason('');
    Alert.alert('Request sent', 'The leader can approve or decline it in Teams.');
  };

  const renderTask = (task: Task) => {
    const assignee = task.assigned_to ? memberById.get(task.assigned_to) : undefined;
    const assignedBy = task.assigned_by ? memberById.get(task.assigned_by) : undefined;
    const taskSubtasks = subtasksByTaskId.get(task.id) ?? [];
    const progress = getTaskProgress(task, taskSubtasks);
    const isDone = task.status === 'done';
    const isMine = task.assigned_to === currentUserId;
    const pendingForTask = extensionRequests.find(
      (request) => request.task_id === task.id && request.status === 'pending'
    );

    return (
      <View key={task.id} style={styles.taskCard}>
        <Pressable
          onPress={() =>
            router.push({ pathname: '/task-editor', params: { taskId: task.id } })
          }
          style={styles.taskMain}>
          <Text style={[styles.taskTitle, isDone && styles.taskTitleDone]}>
            {task.title}
          </Text>
          <Text style={styles.taskMeta}>
            Deadline: {formatDueDate(task.due_date)}
            {isDone ? ' • Done' : ''}
          </Text>
          {!!assignee && (
            <View style={styles.personRow}>
              <MemberAvatar member={assignee} size={26} />
              <Text style={styles.personText}>
                Assigned to {assignee.name}
                {assignedBy ? ` by ${assignedBy.name}` : ''}
              </Text>
            </View>
          )}
          <View style={styles.progressWrap}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{progress}% done</Text>
          </View>
          {!!pendingForTask && (
            <Text style={styles.pendingText}>
              More time requested until {formatDueDate(pendingForTask.requested_due_date)}.
            </Text>
          )}
        </Pressable>

        <View style={styles.taskActions}>
          <Pressable onPress={() => toggleTaskDone(task.id)} style={styles.smallBtn}>
            <Text style={styles.smallBtnText}>{isDone ? 'Mark pending' : 'Mark done'}</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/task-editor', params: { taskId: task.id } })
            }
            style={styles.smallBtn}>
            <Text style={styles.smallBtnText}>Details</Text>
          </Pressable>
          {isMine && !isDone && (
            <Pressable onPress={() => openExtensionForm(task)} style={styles.smallBtn}>
              <Text style={styles.smallBtnText}>Request more time</Text>
            </Pressable>
          )}
          {isLeader && (
            <Pressable
              onPress={() =>
                setReassignTaskId(reassignTaskId === task.id ? null : task.id)
              }
              style={styles.smallBtn}>
              <Text style={styles.smallBtnText}>Reassign</Text>
            </Pressable>
          )}
        </View>

        {isLeader && reassignTaskId === task.id && (
          <View style={styles.inlinePanel}>
            <Text style={styles.inlineTitle}>Assign this task to</Text>
            <View style={styles.chipWrap}>
              {members.map((member) => (
                <Pressable
                  key={member.id}
                  onPress={() => handleReassign(task, member.id)}
                  style={[
                    styles.memberChip,
                    task.assigned_to === member.id && styles.memberChipSelected,
                  ]}>
                  <MemberAvatar member={member} size={24} />
                  <Text
                    style={[
                      styles.memberChipText,
                      task.assigned_to === member.id && styles.memberChipTextSelected,
                    ]}>
                    {member.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {isMine && extensionTaskId === task.id && (
          <View style={styles.inlinePanel}>
            <Text style={styles.inlineTitle}>Request more time</Text>
            <DeadlinePicker
              value={extensionDate}
              onChange={setExtensionDate}
              allowClear={false}
            />
            <TextInput
              value={extensionReason}
              onChangeText={setExtensionReason}
              placeholder="Reason (optional)"
              placeholderTextColor={Palette.textMuted}
              style={styles.input}
              multiline
            />
            <Pressable onPress={() => handleSendExtension(task)} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Send request</Text>
            </Pressable>
            <Pressable onPress={() => setExtensionTaskId(null)} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          </View>
        )}
      </View>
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
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Teams</Text>
        <Text style={styles.subtitle}>Assign tasks, track progress, and see changes.</Text>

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

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>You are using the app as</Text>
          <Text style={styles.helpText}>
            Switch user on this phone to test leader and member views. Team data is
            saved on this device.
          </Text>
          <View style={styles.chipWrap}>
            {members.map((member) => {
              const selected = member.id === currentUserId;
              return (
                <Pressable
                  key={member.id}
                  onPress={() => setCurrentUser(member.id)}
                  style={[styles.memberChip, selected && styles.memberChipSelected]}>
                  <MemberAvatar member={member} size={26} />
                  <Text
                    style={[
                      styles.memberChipText,
                      selected && styles.memberChipTextSelected,
                    ]}>
                    {member.name} • {member.role === 'leader' ? 'Leader' : 'Member'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Team members</Text>
          <Text style={styles.helpText}>
            Tap a profile picture to add or change it. A picture is optional.
          </Text>
          {members.length === 0 ? (
            <Text style={styles.emptyText}>Add your first team member below.</Text>
          ) : (
            members.map((member) => {
              const stats = memberStats(member.id);
              return (
                <View key={member.id} style={styles.memberRow}>
                  <Pressable
                    onPress={() => handleMemberPhotoPress(member)}
                    accessibilityLabel={`Change profile picture for ${member.name}`}>
                    <MemberAvatar member={member} size={46} />
                  </Pressable>
                  <View style={styles.memberTextWrap}>
                    <Text style={styles.memberName}>
                      {member.name}
                      {member.id === currentUserId ? ' (you)' : ''}
                    </Text>
                    <Text style={styles.memberMeta}>
                      {member.role === 'leader' ? 'Leader' : 'Member'} •{' '}
                      {stats.assignedCount} task(s) • {stats.doneCount} done
                    </Text>
                    <View style={styles.progressWrap}>
                      <View style={styles.progressTrack}>
                        <View
                          style={[styles.progressFill, { width: `${stats.progress}%` }]}
                        />
                      </View>
                      <Text style={styles.progressText}>{stats.progress}%</Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => handleDeleteMember(member)}
                    style={styles.iconBtn}
                    accessibilityLabel={`Delete ${member.name}`}>
                    <Ionicons name="trash-outline" size={19} color={Palette.danger} />
                  </Pressable>
                </View>
              );
            })
          )}

          <View style={styles.formGap}>
            <TextInput
              value={newMemberName}
              onChangeText={setNewMemberName}
              placeholder="Member name"
              placeholderTextColor={Palette.textMuted}
              style={styles.input}
            />
            <View style={styles.chipWrap}>
              {(['member', 'leader'] as MemberRole[]).map((role) => {
                const selected = newMemberRole === role;
                return (
                  <Pressable
                    key={role}
                    onPress={() => setNewMemberRole(role)}
                    style={[styles.chip, selected && styles.chipSelected]}>
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {role === 'leader' ? 'Leader' : 'Member'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.photoRow}>
              <MemberAvatar
                member={
                  newMemberPhoto
                    ? {
                        id: 'new-member-preview',
                        name: newMemberName || 'Member',
                        role: newMemberRole,
                        photo_url: newMemberPhoto,
                        created_at: '',
                      }
                    : undefined
                }
                name={newMemberName || 'Member'}
                size={42}
              />
              <Pressable onPress={() => void handlePickNewMemberPhoto()} style={styles.smallBtn}>
                <Text style={styles.smallBtnText}>
                  {newMemberPhoto ? 'Change photo' : 'Add photo (optional)'}
                </Text>
              </Pressable>
              {!!newMemberPhoto && (
                <Pressable onPress={() => setNewMemberPhoto(null)} style={styles.smallBtn}>
                  <Text style={styles.smallBtnText}>Remove</Text>
                </Pressable>
              )}
            </View>
            <Pressable onPress={handleAddMember} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Add member</Text>
            </Pressable>
          </View>
        </View>

        {isLeader ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Assign a task</Text>
            <TextInput
              value={assignTitle}
              onChangeText={setAssignTitle}
              placeholder="Task title"
              placeholderTextColor={Palette.textMuted}
              style={styles.input}
            />
            <Text style={styles.label}>Assign to</Text>
            <View style={styles.chipWrap}>
              {members.map((member) => {
                const selected = effectiveAssignToId === member.id;
                return (
                  <Pressable
                    key={member.id}
                    onPress={() => setAssignToId(member.id)}
                    style={[styles.memberChip, selected && styles.memberChipSelected]}>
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
            <Text style={styles.label}>Deadline</Text>
            <DeadlinePicker value={assignDueDate} onChange={setAssignDueDate} />
            <Pressable onPress={handleAssignTask} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Assign task</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>My assigned tasks</Text>
            {myAssignedTasks.length === 0 ? (
              <Text style={styles.emptyText}>
                No tasks are assigned to you yet. When a leader assigns a task, it
                will show here.
              </Text>
            ) : (
              myAssignedTasks.map(renderTask)
            )}
          </View>
        )}

        {isLeader && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Team tasks</Text>
            {teamTasks.length === 0 ? (
              <Text style={styles.emptyText}>
                No team tasks yet. Assign your first task above.
              </Text>
            ) : (
              teamTasks.map(renderTask)
            )}
          </View>
        )}

        {isLeader && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Requests for more time</Text>
            {pendingRequests.length === 0 ? (
              <Text style={styles.emptyText}>
                No pending requests. Member requests will show here.
              </Text>
            ) : (
              pendingRequests.map((request) => {
                const task = tasks.find((item) => item.id === request.task_id);
                const requester = memberById.get(request.requested_by);
                if (!task) return null;
                return (
                  <View key={request.id} style={styles.requestCard}>
                    <Text style={styles.taskTitle}>{task.title}</Text>
                    <Text style={styles.taskMeta}>
                      {requester?.name ?? 'A member'} asked for a new deadline:{' '}
                      {formatDueDate(request.requested_due_date)}
                    </Text>
                    {!!request.reason && (
                      <Text style={styles.helpText}>Reason: {request.reason}</Text>
                    )}
                    <View style={styles.taskActions}>
                      <Pressable
                        onPress={() => decideExtension(request.id, true)}
                        style={styles.approveBtn}>
                        <Text style={styles.approveBtnText}>Approve</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => decideExtension(request.id, false)}
                        style={styles.declineBtn}>
                        <Text style={styles.declineBtnText}>Decline</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.sectionTitle}>
              Notifications{unreadCount > 0 ? ` (${unreadCount} new)` : ''}
            </Text>
            {unreadCount > 0 && (
              <Pressable onPress={markAllNotificationsRead} style={styles.smallBtn}>
                <Text style={styles.smallBtnText}>Mark all read</Text>
              </Pressable>
            )}
          </View>
          {myNotifications.length === 0 ? (
            <Text style={styles.emptyText}>
              No notifications yet. Deadline changes and new assignments will show
              here.
            </Text>
          ) : (
            myNotifications.slice(0, 10).map((notification) => (
              <Pressable
                key={notification.id}
                onPress={() => markNotificationRead(notification.id)}
                style={[
                  styles.notificationRow,
                  !notification.is_read && styles.notificationUnread,
                ]}>
                <Ionicons
                  name={notification.is_read ? 'mail-open-outline' : 'mail-unread-outline'}
                  size={20}
                  color={Palette.primary}
                />
                <View style={styles.notificationTextWrap}>
                  <Text style={styles.notificationTitle}>{notification.title}</Text>
                  <Text style={styles.helpText}>{notification.message}</Text>
                  <Text style={styles.historyDate}>
                    {formatDateTime(notification.created_at)}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Task history</Text>
          {history.length === 0 ? (
            <Text style={styles.emptyText}>
              No changes yet. Assignments, deadline changes, and completed tasks
              will show here.
            </Text>
          ) : (
            history.slice(0, 12).map((entry) => {
              const actor = entry.actor_id ? memberById.get(entry.actor_id) : undefined;
              return (
                <View key={entry.id} style={styles.historyRow}>
                  <MemberAvatar member={actor} name={actor?.name} size={30} />
                  <View style={styles.notificationTextWrap}>
                    <Text style={styles.notificationTitle}>{entry.task_title}</Text>
                    <Text style={styles.helpText}>{entry.details}</Text>
                    <Text style={styles.historyDate}>
                      {formatDateTime(entry.created_at)}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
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
  content: {
    padding: 18,
    gap: 16,
    paddingBottom: 44,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Palette.text,
  },
  subtitle: {
    fontSize: 13,
    color: Palette.textSecondary,
    marginTop: -10,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  card: {
    backgroundColor: Palette.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Palette.text,
  },
  helpText: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
  },
  label: {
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
    minHeight: 42,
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
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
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
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 6,
  },
  memberTextWrap: {
    flex: 1,
    gap: 3,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
  },
  memberMeta: {
    fontSize: 12,
    color: Palette.textSecondary,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formGap: {
    gap: 10,
    paddingTop: 4,
  },
  input: {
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
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 9,
  },
  primaryBtn: {
    backgroundColor: Palette.primary,
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  smallBtn: {
    backgroundColor: Palette.primaryLight,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 8,
    minHeight: 42,
    justifyContent: 'center',
  },
  smallBtnText: {
    color: Palette.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  cancelBtn: {
    paddingVertical: 8,
    alignItems: 'center',
    minHeight: 42,
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: Palette.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
  taskCard: {
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 13,
    padding: 13,
    gap: 10,
    backgroundColor: Palette.background,
  },
  taskMain: {
    gap: 6,
    minHeight: 44,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
    lineHeight: 20,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: Palette.textMuted,
  },
  taskMeta: {
    fontSize: 12,
    color: Palette.textSecondary,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  personText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  pendingText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.warning,
  },
  taskActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  inlinePanel: {
    backgroundColor: Palette.surface,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 12,
    gap: 10,
  },
  inlineTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
  },
  requestCard: {
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 13,
    padding: 13,
    gap: 8,
    backgroundColor: Palette.background,
  },
  approveBtn: {
    backgroundColor: Palette.success,
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 42,
    justifyContent: 'center',
  },
  approveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  declineBtn: {
    backgroundColor: Palette.dangerLight,
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 42,
    justifyContent: 'center',
  },
  declineBtnText: {
    color: Palette.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 11,
    borderRadius: 11,
    minHeight: 52,
  },
  notificationUnread: {
    backgroundColor: Palette.primaryLight,
  },
  notificationTextWrap: {
    flex: 1,
    gap: 2,
  },
  notificationTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.text,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 5,
  },
  historyDate: {
    fontSize: 11,
    color: Palette.textMuted,
  },
});
