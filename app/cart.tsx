import { router } from 'expo-router';
import React from 'react';
import { SafeAreaView, Text, View } from 'react-native';

import CartItem from '@/components/CartItem';
import Header from '@/components/Header';
import PrimaryButton from '@/components/PrimaryButton';
import TextField from '@/components/TextField';
import { formatMoney, parseMoneyToCents, parsePercent } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';

export default function CartScreen() {
  const employeeName = useAuthStore((s) => s.employeeName);

  const items = useCartStore((s) => s.items);
  const discount = useCartStore((s) => s.discount);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const setDiscountPercent = useCartStore((s) => s.setDiscountPercent);
  const setDiscountAmountCents = useCartStore((s) => s.setDiscountAmountCents);
  const clearDiscount = useCartStore((s) => s.clearDiscount);

  const [discountPercentInput, setDiscountPercentInput] = React.useState('');
  const [discountAmountInput, setDiscountAmountInput] = React.useState('');

  const subtotalCents = items.reduce((sum, x) => sum + x.priceCents * x.quantity, 0);
  const discountCents =
    discount.type === 'none'
      ? 0
      : discount.type === 'amount'
        ? Math.min(discount.valueCents, subtotalCents)
        : Math.round((subtotalCents * Math.min(100, Math.max(0, discount.value))) / 100);
  const totalCents = subtotalCents - discountCents;

  return (
    <SafeAreaView className="flex-1 bg-[#F3F4F6]">
      <Header
        title="Cart"
        rightLabel={items.length ? 'Clear' : undefined}
        onRightPress={() => {
          clearDiscount();
          clearCart();
        }}
      />

      <View className="flex-1 px-4 py-4">
        {items.length ? (
          <View className="flex-1">
            <View className="flex-1 gap-3">
              {items.map((item) => (
                <CartItem
                  key={item.id}
                  item={item}
                  onIncrease={() => setQuantity(item.id, item.quantity + 1)}
                  onDecrease={() => setQuantity(item.id, item.quantity - 1)}
                  onRemove={() => removeItem(item.id)}
                />
              ))}
            </View>

            <View className="mt-4 w-full rounded-3xl border border-gray-100 bg-white p-4">
              <Text className="text-base font-bold text-gray-900">Discount</Text>

              <View className="mt-4 flex-row gap-3">
                <View className="flex-1">
                  <TextField
                    label="Percent (%)"
                    value={discountPercentInput}
                    onChangeText={(text) => {
                      setDiscountPercentInput(text);
                      const value = parsePercent(text);
                      if (value > 0) {
                        setDiscountAmountInput('');
                        setDiscountPercent(value);
                      } else if (discount.type === 'percent') {
                        clearDiscount();
                      }
                    }}
                    placeholder="e.g. 10"
                    keyboardType="decimal-pad"
                  />
                </View>
                <View className="flex-1">
                  <TextField
                    label="Amount"
                    value={discountAmountInput}
                    onChangeText={(text) => {
                      setDiscountAmountInput(text);
                      const cents = parseMoneyToCents(text);
                      if (cents > 0) {
                        setDiscountPercentInput('');
                        setDiscountAmountCents(cents);
                      } else if (discount.type === 'amount') {
                        clearDiscount();
                      }
                    }}
                    placeholder="e.g. 2.00"
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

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

              <View className="mt-4">
                <PrimaryButton
                  label={employeeName ? 'Proceed to Payment' : 'Login to Checkout'}
                  onPress={() => {
                    if (!employeeName) {
                      router.push('/login');
                      return;
                    }
                    router.push('/payment');
                  }}
                />
              </View>
            </View>
          </View>
        ) : (
          <View className="flex-1 items-center justify-center">
            <View className="w-full rounded-3xl border border-gray-100 bg-white p-6">
              <Text className="text-center text-xl font-bold text-gray-900">Cart is empty</Text>
              <Text className="mt-2 text-center text-sm text-gray-500">Scan a product or add one manually.</Text>
              <View className="mt-6">
                <PrimaryButton label="Scan Product" onPress={() => router.push('/scan')} />
              </View>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
