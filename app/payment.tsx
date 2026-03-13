import { router } from 'expo-router';
import React from 'react';
import { Pressable, SafeAreaView, Text, View } from 'react-native';

import Header from '@/components/Header';
import PrimaryButton from '@/components/PrimaryButton';
import TextField from '@/components/TextField';
import { formatMoney, parseMoneyToCents } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { PaymentMethod, useCartStore } from '@/store/cartStore';

export default function PaymentScreen() {
  const employeeName = useAuthStore((s) => s.employeeName);

  const items = useCartStore((s) => s.items);
  const discount = useCartStore((s) => s.discount);
  const checkout = useCartStore((s) => s.checkout);
  const lastInvoice = useCartStore((s) => s.lastInvoice);

  const [method, setMethod] = React.useState<PaymentMethod>('cash');
  const [cashReceivedInput, setCashReceivedInput] = React.useState('');

  const subtotalCents = items.reduce((sum, x) => sum + x.priceCents * x.quantity, 0);
  const discountCents =
    discount.type === 'none'
      ? 0
      : discount.type === 'amount'
        ? Math.min(discount.valueCents, subtotalCents)
        : Math.round((subtotalCents * Math.min(100, Math.max(0, discount.value))) / 100);
  const totalCents = subtotalCents - discountCents;

  const cashReceivedCents = parseMoneyToCents(cashReceivedInput);
  const changeCents = method === 'cash' ? Math.max(0, cashReceivedCents - totalCents) : 0;
  const canPay =
    items.length > 0 &&
    !!employeeName &&
    (method !== 'cash' ? totalCents > 0 : cashReceivedCents >= totalCents && totalCents > 0);

  React.useEffect(() => {
    if (!employeeName) {
      router.replace('/login');
    }
  }, [employeeName]);

  React.useEffect(() => {
    if (!items.length && !lastInvoice) {
      router.replace('/cart');
    }
  }, [items.length, lastInvoice]);

  return (
    <SafeAreaView className="flex-1 bg-[#F3F4F6]">
      <Header title="Payment" rightLabel="Back" onRightPress={() => router.back()} />

      <View className="flex-1 px-4 py-4">
        <View className="w-full rounded-3xl border border-gray-100 bg-white p-4">
          <Text className="text-base font-bold text-gray-900">Amount</Text>

          <View className="mt-4 rounded-2xl bg-[#F3F4F6] p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm text-gray-600">Subtotal</Text>
              <Text className="text-sm font-semibold text-gray-900">{formatMoney(subtotalCents)}</Text>
            </View>
            <View className="mt-2 flex-row items-center justify-between">
              <Text className="text-sm text-gray-600">Discount</Text>
              <Text className="text-sm font-semibold text-gray-900">− {formatMoney(discountCents)}</Text>
            </View>
            <View className="mt-3 h-px bg-gray-200" />
            <View className="mt-3 flex-row items-center justify-between">
              <Text className="text-base font-bold text-gray-900">Total</Text>
              <Text className="text-base font-bold text-gray-900">{formatMoney(totalCents)}</Text>
            </View>
          </View>
        </View>

        <View className="mt-4 w-full rounded-3xl border border-gray-100 bg-white p-4">
          <Text className="text-base font-bold text-gray-900">Method</Text>

          <View className="mt-4 flex-row gap-2">
            {[
              { key: 'cash' as const, label: 'Cash' },
              { key: 'card' as const, label: 'Card' },
              { key: 'transfer' as const, label: 'Transfer' },
            ].map((x) => {
              const active = method === x.key;
              return (
                <Pressable
                  key={x.key}
                  onPress={() => setMethod(x.key)}
                  className={`flex-1 items-center justify-center rounded-2xl border px-3 py-4 active:opacity-80 ${
                    active ? 'border-[#0D9488] bg-[#0D9488]' : 'border-gray-200 bg-white'
                  }`}
                >
                  <Text className={`text-sm font-semibold ${active ? 'text-white' : 'text-gray-900'}`}>{x.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {method === 'cash' ? (
            <View className="mt-4">
              <TextField
                label="Cash received"
                value={cashReceivedInput}
                onChangeText={setCashReceivedInput}
                placeholder="e.g. 20.00"
                keyboardType="decimal-pad"
              />
              <View className="mt-4 rounded-2xl bg-[#F3F4F6] p-4">
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm text-gray-600">Change</Text>
                  <Text className="text-sm font-semibold text-gray-900">{formatMoney(changeCents)}</Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>

        <View className="mt-4">
          <PrimaryButton
            label="Complete Payment"
            disabled={!canPay}
            onPress={() => {
              if (!employeeName) return;
              if (!items.length) return;
              if (totalCents <= 0) return;

              const payment =
                method === 'cash'
                  ? { method, amountPaidCents: cashReceivedCents, changeCents }
                  : { method, amountPaidCents: totalCents, changeCents: 0 };

              checkout(employeeName, payment);
              router.replace('/invoice');
            }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
