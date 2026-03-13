import { router } from 'expo-router';
import React from 'react';
import { SafeAreaView, Text, View } from 'react-native';

import Header from '@/components/Header';
import PrimaryButton from '@/components/PrimaryButton';
import { formatMoney } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';

export default function HomeScreen() {
  const items = useCartStore((s) => s.items);

  const itemCount = items.reduce((sum, x) => sum + x.quantity, 0);
  const subtotalCents = items.reduce((sum, x) => sum + x.priceCents * x.quantity, 0);

  return (
    <SafeAreaView className="flex-1 bg-[#F3F4F6] pt-4">
      <Header title="ScanSell POS" rightLabel="Invoice" onRightPress={() => router.push('/invoice')} />

      <View className="flex-1 items-center justify-center px-6">
        <View className="w-full rounded-3xl border border-gray-100 bg-white p-6">
          <Text className="text-center text-2xl font-bold text-gray-900">ScanSell POS</Text>
          <Text className="mt-2 text-center text-sm text-gray-500">Mobile POS for fast sales</Text>

          <View className="mt-6 flex-row justify-between rounded-2xl bg-[#F3F4F6] px-4 py-3">
            <View>
              <Text className="text-xs font-semibold text-gray-500">Items</Text>
              <Text className="mt-1 text-base font-bold text-gray-900">{itemCount}</Text>
            </View>
            <View>
              <Text className="text-xs font-semibold text-gray-500">Subtotal</Text>
              <Text className="mt-1 text-base font-bold text-gray-900">{formatMoney(subtotalCents)}</Text>
            </View>
          </View>

          <View className="mt-6">
            <PrimaryButton label="Scan Product" onPress={() => router.push('/scan')} />
          </View>
          <View className="mt-3">
            <PrimaryButton label="View Cart" variant="secondary" onPress={() => router.push('/cart')} />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
