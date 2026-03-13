import React from 'react';
import { Pressable, Text } from 'react-native';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
};

export default function PrimaryButton({ label, onPress, disabled, variant = 'primary' }: PrimaryButtonProps) {
  const base = 'w-full rounded-2xl px-4 py-4 active:opacity-80';
  const styles =
    variant === 'secondary'
      ? 'bg-white border border-gray-200'
      : variant === 'danger'
        ? 'bg-red-600'
        : 'bg-[#0D9488]';
  const text =
    variant === 'secondary'
      ? 'text-gray-900'
      : 'text-white';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`${base} ${styles} ${disabled ? 'opacity-50' : ''}`}>
      <Text className={`text-center text-base font-semibold ${text}`}>{label}</Text>
    </Pressable>
  );
}
