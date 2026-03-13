import { router } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAuthStore } from '@/store/authStore';

type HeaderProps = {
  title: string;
  rightLabel?: string;
  onRightPress?: () => void;
};

export default function Header({ title, rightLabel, onRightPress }: HeaderProps) {
  const employeeName = useAuthStore((s) => s.employeeName);

  return (
    <View className="w-full flex-row items-center justify-between border-b border-gray-200 bg-[#F3F4F6] px-4 py-3">
      <View>
        <Text className="text-xl font-bold text-[#111827]">{title}</Text>
        <Pressable onPress={() => router.push('/login')} className="mt-1">
          <Text className="text-xs text-gray-500">
            {employeeName ? `Staff: ${employeeName}` : 'Staff: Not logged in'}
          </Text>
        </Pressable>
      </View>
      {rightLabel ? (
        <Pressable
          onPress={onRightPress}
          className="rounded-xl bg-[#0D9488] px-3 py-2 active:opacity-80">
          <Text className="text-sm font-semibold text-white">{rightLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
