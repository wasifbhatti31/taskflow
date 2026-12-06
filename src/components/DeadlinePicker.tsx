import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Palette } from '@/constants/colors';
import { addDaysDateOnly, formatDueDate, parseDateOnly, todayDateOnly } from '@/utils/dates';

interface DeadlinePickerProps {
  value: string | null;
  onChange: (value: string | null) => void;
  allowClear?: boolean;
}

const QUICK_OPTIONS = [
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: 'In 3 days', days: 3 },
  { label: 'In 1 week', days: 7 },
];

export function DeadlinePicker({
  value,
  onChange,
  allowClear = true,
}: DeadlinePickerProps) {
  const [manualDate, setManualDate] = useState(value ?? '');
  const [previousValue, setPreviousValue] = useState(value);

  if (value !== previousValue) {
    setPreviousValue(value);
    setManualDate(value ?? '');
  }

  const chooseQuickDate = (days: number) => {
    const next = days === 0 ? todayDateOnly() : addDaysDateOnly(days);
    setManualDate(next);
    onChange(next);
  };

  const applyManualDate = () => {
    const parsed = parseDateOnly(manualDate);
    if (!parsed) {
      Alert.alert('Check the date', 'Please enter a real date like 2026-12-20.');
      return;
    }
    setManualDate(parsed);
    onChange(parsed);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.currentText}>
        {value ? `Deadline: ${formatDueDate(value)}` : 'No deadline set'}
      </Text>

      <View style={styles.chipWrap}>
        {allowClear && (
          <Pressable
            onPress={() => {
              setManualDate('');
              onChange(null);
            }}
            style={[styles.chip, value === null && styles.chipSelected]}>
            <Text style={[styles.chipText, value === null && styles.chipTextSelected]}>
              No deadline
            </Text>
          </Pressable>
        )}
        {QUICK_OPTIONS.map((option) => {
          const optionDate =
            option.days === 0 ? todayDateOnly() : addDaysDateOnly(option.days);
          const selected = value === optionDate;
          return (
            <Pressable
              key={option.label}
              onPress={() => chooseQuickDate(option.days)}
              style={[styles.chip, selected && styles.chipSelected]}>
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.manualRow}>
        <TextInput
          value={manualDate}
          onChangeText={setManualDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={Palette.textMuted}
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
          style={styles.input}
        />
        <Pressable onPress={applyManualDate} style={styles.setBtn}>
          <Text style={styles.setBtnText}>Set date</Text>
        </Pressable>
      </View>
      <Text style={styles.helpText}>You can also type a date, for example 2026-12-20.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  currentText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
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
  manualRow: {
    flexDirection: 'row',
    gap: 8,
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
    backgroundColor: Palette.surface,
    minHeight: 46,
  },
  setBtn: {
    backgroundColor: Palette.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  setBtnText: {
    color: Palette.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  helpText: {
    fontSize: 12,
    color: Palette.textMuted,
    lineHeight: 17,
  },
});
