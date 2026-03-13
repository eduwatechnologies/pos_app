import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { formatMoney } from '@/lib/utils';
import type { CartItem as CartItemType } from '@/store/cartStore';

type CartItemProps = {
  item: CartItemType;
  onIncrease: () => void;
  onDecrease: () => void;
  onRemove: () => void;
};

export default function CartItem({ item, onIncrease, onDecrease, onRemove }: CartItemProps) {
  return (
    <View className="w-full rounded-2xl border border-gray-100 bg-white p-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-base font-semibold text-gray-900">{item.name}</Text>
          <Text className="mt-1 text-sm text-gray-500">{formatMoney(item.priceCents)} each</Text>
          {item.barcode ? <Text className="mt-1 text-xs text-gray-400">Barcode: {item.barcode}</Text> : null}
        </View>
        <Pressable onPress={onRemove} className="rounded-xl bg-red-50 px-3 py-2 active:opacity-80">
          <Text className="text-sm font-semibold text-red-700">Remove</Text>
        </Pressable>
      </View>

      <View className="mt-4 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Pressable onPress={onDecrease} className="h-10 w-10 items-center justify-center rounded-xl bg-gray-100 active:opacity-80">
            <Text className="text-lg font-bold text-gray-900">−</Text>
          </Pressable>
          <Text className="mx-4 text-base font-semibold text-gray-900">{item.quantity}</Text>
          <Pressable onPress={onIncrease} className="h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488] active:opacity-80">
            <Text className="text-lg font-bold text-white">+</Text>
          </Pressable>
        </View>
        <Text className="text-base font-bold text-gray-900">{formatMoney(item.priceCents * item.quantity)}</Text>
      </View>
    </View>
  );
}
