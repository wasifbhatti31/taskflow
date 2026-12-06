import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette } from '@/constants/colors';
import { useTaskFlow } from '@/context/TaskFlowContext';

export default function SettingsScreen() {
  const {
    lists,
    tasks,
    members,
    storageError,
    loadNotice,
    clearStorageError,
    clearLoadNotice,
    clearCompletedTasks,
    resetDemoData,
  } = useTaskFlow();

  const completedCount = tasks.filter((t) => t.status === 'done').length;

  const handleResetDemo = () => {
    Alert.alert(
      'Reset Demo Data',
      'This will restore the default sample lists and tasks on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: resetDemoData,
        },
      ]
    );
  };

  const handleClearCompleted = () => {
    if (completedCount === 0) {
      Alert.alert('Nothing to clear', 'There are no completed tasks.');
      return;
    }
    Alert.alert(
      'Clear All Completed Tasks',
      `Remove ${completedCount} completed task(s) across all lists?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => clearCompletedTasks(),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>TaskFlow • Local mode (works offline)</Text>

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

        {/* Local Stats */}
        <View style={styles.statsCard}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{lists.length}</Text>
            <Text style={styles.statLabel}>Lists</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{tasks.length}</Text>
            <Text style={styles.statLabel}>Tasks</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{members.length}</Text>
            <Text style={styles.statLabel}>Members</Text>
          </View>
        </View>

        {/* Local Storage Actions */}
        <Text style={styles.sectionTitle}>Local Data</Text>
        <View style={styles.card}>
          <Pressable onPress={handleClearCompleted} style={styles.row}>
            <Ionicons
              name="checkmark-done-outline"
              size={20}
              color={Palette.primary}
            />
            <Text style={styles.rowText}>
              Clear All Completed Tasks ({completedCount})
            </Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Palette.textMuted}
            />
          </Pressable>
          <View style={styles.rowDivider} />
          <Pressable onPress={handleResetDemo} style={styles.row}>
            <Ionicons name="refresh-outline" size={20} color={Palette.danger} />
            <Text style={[styles.rowText, { color: Palette.danger }]}>
              Reset Demo Tasks & Lists
            </Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Palette.textMuted}
            />
          </Pressable>
        </View>

        {/* Offline note */}
        <Text style={styles.sectionTitle}>How your data works</Text>
        <View style={styles.card}>
          <View style={styles.upcomingRow}>
            <Ionicons
              name="phone-portrait-outline"
              size={20}
              color={Palette.textSecondary}
            />
            <View style={styles.upcomingText}>
              <Text style={styles.rowText}>Saved on this device</Text>
              <Text style={styles.rowSub}>
                Personal tasks work offline, even on slow internet.
              </Text>
            </View>
          </View>
          <View style={styles.rowDivider} />
          <View style={styles.upcomingRow}>
            <Ionicons
              name="people-outline"
              size={20}
              color={Palette.textSecondary}
            />
            <View style={styles.upcomingText}>
              <Text style={styles.rowText}>Team testing on this phone</Text>
              <Text style={styles.rowSub}>
                Switch user in Teams to test leader and member views.
              </Text>
            </View>
          </View>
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
  content: {
    padding: 18,
    gap: 14,
    paddingBottom: 40,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Palette.text,
  },
  subtitle: {
    fontSize: 13,
    color: Palette.textSecondary,
    marginTop: -8,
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
  statsCard: {
    flexDirection: 'row',
    backgroundColor: Palette.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingVertical: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statNum: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.primary,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  statDivider: {
    width: 1,
    backgroundColor: Palette.border,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 6,
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 52,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  upcomingText: {
    flex: 1,
    gap: 2,
  },
  rowText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: Palette.text,
  },
  rowSub: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  rowDivider: {
    height: 1,
    backgroundColor: Palette.border,
    marginLeft: 46,
  },
});
