import { CameraView, type BarcodeScanningResult, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, SafeAreaView, Text, View } from 'react-native';

import Header from '@/components/Header';
import PrimaryButton from '@/components/PrimaryButton';
import TextField from '@/components/TextField';
import { formatMoney, lookupProductByBarcode, parseMoneyToCents } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';

export default function ScanScreen() {
  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const setQuantity = useCartStore((s) => s.setQuantity);

  const [permission, requestPermission] = useCameraPermissions();
  const [lastScan, setLastScan] = React.useState<{ barcode: string; at: number } | null>(null);
  const [scanMessage, setScanMessage] = React.useState<string | null>(null);

  const [manualOpen, setManualOpen] = React.useState(false);
  const [manualName, setManualName] = React.useState('');
  const [manualPrice, setManualPrice] = React.useState('');

  const itemCount = items.reduce((sum, x) => sum + x.quantity, 0);
  const subtotalCents = items.reduce((sum, x) => sum + x.priceCents * x.quantity, 0);
  const latestItem = items[0];

  const onBarcodeScanned = React.useCallback(
    (result: BarcodeScanningResult) => {
      const barcode = String(result.data ?? '').trim();
      if (!barcode) return;

      const now = Date.now();
      if (lastScan && lastScan.barcode === barcode && now - lastScan.at < 1500) return;
      setLastScan({ barcode, at: now });

      const hit = lookupProductByBarcode(barcode);
      if (!hit) {
        setScanMessage(`Unknown barcode: ${barcode}`);
        return;
      }

      addItem({ name: hit.name, priceCents: hit.priceCents, quantity: 1, barcode: hit.barcode });
      setScanMessage(`Added: ${hit.name} (${formatMoney(hit.priceCents)})`);
    },
    [addItem, lastScan]
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F3F4F6]">
      <Header title="Scan Product" rightLabel="Cart" onRightPress={() => router.push('/cart')} />

      <View className="flex-1 px-4 pt-4">
        <View className="">
          {permission?.granted ? (
            <View className="h-80 w-full overflow-hidden rounded-3xl border border-gray-100 bg-black">
              <CameraView
                style={{ flex: 1 }}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'] }}
                onBarcodeScanned={onBarcodeScanned}
              />
            </View>
          ) : (
            <View className="w-full rounded-3xl border border-gray-100 bg-white p-4">
              <Text className="text-base font-semibold text-gray-900">Camera permission required</Text>
              <Text className="mt-2 text-sm text-gray-500">Allow camera access to scan barcodes using your phone.</Text>
              <View className="mt-4">
                <PrimaryButton label="Allow Camera" onPress={() => requestPermission()} />
              </View>
            </View>
          )}

          {scanMessage ? (
            <View className="mt-4 w-full rounded-2xl bg-[#0D9488] px-4 py-3">
              <Text className="text-sm font-semibold text-white">{scanMessage}</Text>
            </View>
          ) : null}

          <View className="mt-4 flex-row gap-3">
            <View className="flex-1">
              <PrimaryButton
                label="Add Manual"
                variant="secondary"
                onPress={() => {
                  setManualOpen(true);
                }}
              />
            </View>
            <View className="flex-1">
              <PrimaryButton label="View Cart" onPress={() => router.push('/cart')} />
            </View>
          </View>
        </View>

        <View className="mt-1 w-full rounded-3xl border border-gray-100 bg-white p-4">
          {/* <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-semibold text-gray-500">Items</Text>
              <Text className="mt-1 text-base font-bold text-gray-900">{itemCount}</Text>
            </View>
            <View>
              <Text className="text-xs font-semibold text-gray-500">Subtotal</Text>
              <Text className="mt-1 text-base font-bold text-gray-900">{formatMoney(subtotalCents)}</Text>
            </View>
            <Pressable
              onPress={() => router.push('/cart')}
              className="rounded-2xl bg-gray-900 px-4 py-3 active:opacity-80">
              <Text className="text-sm font-semibold text-white">Cart</Text>
            </Pressable>
          </View> */}

          {latestItem ? (
            <View className="mt-3 flex-row items-center justify-between rounded-2xl bg-[#F3F4F6] px-3 py-2">
              <View className="flex-1 pr-3">
                <Text className="text-xs font-semibold text-gray-500">Last added</Text>
                <Text className="mt-1 text-sm font-semibold text-gray-900" numberOfLines={1}>
                  {latestItem.name}
                </Text>
              </View>
              <View className="flex-row items-center">
                <Pressable
                  onPress={() => setQuantity(latestItem.id, latestItem.quantity - 1)}
                  className="h-9 w-9 items-center justify-center rounded-xl bg-white active:opacity-80">
                  <Text className="text-lg font-bold text-gray-900">−</Text>
                </Pressable>
                <Text className="mx-3 text-sm font-bold text-gray-900">{latestItem.quantity}</Text>
                <Pressable
                  onPress={() => setQuantity(latestItem.id, latestItem.quantity + 1)}
                  className="h-9 w-9 items-center justify-center rounded-xl bg-[#0D9488] active:opacity-80">
                  <Text className="text-lg font-bold text-white">+</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </View>

      <Modal
        visible={manualOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setManualOpen(false)}>
        <Pressable className="flex-1 bg-black/50" onPress={() => setManualOpen(false)}>
          <View className="flex-1 justify-end">
            <Pressable onPress={() => {}} className="rounded-t-3xl bg-white px-4 pb-8 pt-4">
              <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <View className="flex-row items-center justify-between">
                  <Text className="text-lg font-bold text-gray-900">Add product manually</Text>
                  <Pressable onPress={() => setManualOpen(false)} className="rounded-xl bg-gray-100 px-3 py-2 active:opacity-80">
                    <Text className="text-sm font-semibold text-gray-900">Close</Text>
                  </Pressable>
                </View>

                <View className="mt-4">
                  <TextField
                    label="Product Name"
                    value={manualName}
                    onChangeText={setManualName}
                    placeholder="e.g. Bread"
                    autoCapitalize="words"
                  />
                </View>
                <View className="mt-4">
                  <TextField
                    label="Price"
                    value={manualPrice}
                    onChangeText={setManualPrice}
                    placeholder="e.g. 2.99"
                    keyboardType="decimal-pad"
                  />
                </View>
                <View className="mt-4">
                  <PrimaryButton
                    label="Add to Cart"
                    disabled={!manualName.trim() || parseMoneyToCents(manualPrice) <= 0}
                    onPress={() => {
                      addItem({ name: manualName.trim(), priceCents: parseMoneyToCents(manualPrice), quantity: 1 });
                      setManualName('');
                      setManualPrice('');
                      setScanMessage('Added manual product to cart');
                      setManualOpen(false);
                    }}
                  />
                </View>
              </KeyboardAvoidingView>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
