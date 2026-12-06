import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/colors';
import { TeamMember } from '@/types/taskflow';

const AVATAR_COLORS = ['#2563EB', '#16A34A', '#D97706', '#7C3AED', '#DB2777', '#0891B2'];

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

function colorFor(id: string): string {
  let total = 0;
  for (let index = 0; index < id.length; index += 1) {
    total += id.charCodeAt(index);
  }
  return AVATAR_COLORS[total % AVATAR_COLORS.length];
}

interface MemberAvatarProps {
  member?: TeamMember | null;
  name?: string;
  size?: number;
}

export function MemberAvatar({ member, name, size = 40 }: MemberAvatarProps) {
  const displayName = member?.name ?? name ?? 'Member';
  const photoUrl = member?.photo_url ?? null;
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const imageFailed = photoUrl !== null && failedPhotoUrl === photoUrl;

  if (photoUrl && !imageFailed) {
    return (
      <Image
        source={{ uri: photoUrl }}
        onError={() => setFailedPhotoUrl(photoUrl)}
        accessibilityLabel={`${displayName} profile picture`}
        style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
      />
    );
  }

  return (
    <View
      accessibilityLabel={`${displayName} initials`}
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colorFor(member?.id ?? displayName),
        },
      ]}>
      <Text style={[styles.initials, { fontSize: Math.max(12, size * 0.36) }]}>
        {initialsFor(displayName)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: Palette.surfaceMuted,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
