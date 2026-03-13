import { router } from 'expo-router';
import React from 'react';
import { Alert, Image, Modal, Platform, Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native';

import Header from '@/components/Header';
import PrimaryButton from '@/components/PrimaryButton';
import TextField from '@/components/TextField';
import { BlePrinterIdentity, initPrinter, listPrinters, PrinterType, printInvoice, UsbPrinterIdentity, connectPrinter } from '@/lib/print-invoice';
import { formatMoney } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';

function buildBarsFromText(text: string, count: number) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const bars: boolean[] = [];
  let x = hash >>> 0;
  for (let i = 0; i < count; i += 1) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    bars.push((x & 1) === 1);
  }
  return bars;
}

export default function InvoiceScreen() {
  const businessName = 'ScanSell POS';
  const invoice = useCartStore((s) => s.lastInvoice);
  const bars = React.useMemo(() => (invoice ? buildBarsFromText(invoice.id, 90) : []), [invoice]);
  const [qrUri, setQrUri] = React.useState<string | null>(null);
  const [printerType, setPrinterType] = React.useState<PrinterType>(Platform.OS === 'android' ? 'usb' : 'ble');
  const [isPrinterModalOpen, setIsPrinterModalOpen] = React.useState(false);
  const [usbPrinters, setUsbPrinters] = React.useState<UsbPrinterIdentity[]>([]);
  const [blePrinters, setBlePrinters] = React.useState<BlePrinterIdentity[]>([]);
  const [netHost, setNetHost] = React.useState('');
  const [netPort, setNetPort] = React.useState('9100');
  const [connectedPrinterLabel, setConnectedPrinterLabel] = React.useState<string | null>(null);

  const refreshPrinters = React.useCallback(async () => {
    try {
      await initPrinter(printerType);
      const devices = await listPrinters(printerType);
      if (printerType === 'usb') setUsbPrinters(devices as UsbPrinterIdentity[]);
      if (printerType === 'ble') setBlePrinters(devices as BlePrinterIdentity[]);
    } catch {
      Alert.alert('Printer', 'Unable to load printers on this device.');
    }
  }, [printerType]);

  React.useEffect(() => {
    if (!isPrinterModalOpen) return;
    void refreshPrinters();
  }, [isPrinterModalOpen, refreshPrinters]);

  React.useEffect(() => {
    if (!invoice) {
      setQrUri(null);
      return;
    }

    let cancelled = false;
    const payload = JSON.stringify({
      id: invoice.id,
      createdAt: invoice.createdAt,
      totalCents: invoice.totalCents,
    });

    Promise.resolve()
      .then(async () => {
        const QR = require('qrcode') as { toDataURL: (text: string, opts: { margin: number; width: number }) => Promise<string> };
        return QR.toDataURL(payload, { margin: 1, width: 512 });
      })
      .then((uri) => {
        if (!cancelled) setQrUri(uri);
      })
      .catch(() => {
        if (!cancelled) setQrUri(null);
      });

    return () => {
      cancelled = true;
    };
  }, [invoice]);

  return (
    <SafeAreaView className="flex-1 bg-[#F3F4F6]">
      <Header title="Invoice" rightLabel="Home" onRightPress={() => router.replace('/')} />

      <View className="flex-1 px-4 py-4">
        {invoice ? (
          <View className="w-full rounded-3xl border border-gray-100 bg-white p-4">
            <View className="flex-row items-center">
              <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-[#F3F4F6]">
                <Image source={require('../assets/images/icon.png')} style={{ width: 48, height: 48 }} />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-base font-bold text-gray-900">{businessName}</Text>
                <Text className="mt-0.5 text-xs text-gray-500">Receipt</Text>
              </View>
            </View>

            <View className="mt-4 h-px bg-gray-100" />

            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-xl font-bold text-gray-900">Sale Complete</Text>
                <Text className="mt-1 text-sm text-gray-500">
                  {new Date(invoice.createdAt).toLocaleString()}
                </Text>
                <Text className="mt-1 text-sm text-gray-500">
                  Processed by: {invoice.employeeName ?? 'Unknown'}
                </Text>
                <Text className="mt-1 text-sm text-gray-500">Invoice: {invoice.id}</Text>
              </View>
                <View className="rounded-2xl bg-[#0D9488] px-4 py-3">
                <Text className="text-xs font-semibold text-gray-200">TOTAL</Text>
                <Text className="mt-1 text-lg font-bold text-white">{formatMoney(invoice.totalCents)}</Text>
              </View>
            </View>

            <View className="mt-4 rounded-2xl bg-[#F3F4F6] p-4">
              <View className="flex-row items-center justify-between">
                <Text className="text-sm text-gray-600">Payment method</Text>
                <Text className="text-sm font-semibold text-gray-900">{invoice.payment.method.toUpperCase()}</Text>
              </View>
              <View className="mt-2 flex-row items-center justify-between">
                <Text className="text-sm text-gray-600">Paid</Text>
                <Text className="text-sm font-semibold text-gray-900">{formatMoney(invoice.payment.amountPaidCents)}</Text>
              </View>
              {invoice.payment.method === 'cash' ? (
                <View className="mt-2 flex-row items-center justify-between">
                  <Text className="text-sm text-gray-600">Change</Text>
                  <Text className="text-sm font-semibold text-gray-900">{formatMoney(invoice.payment.changeCents)}</Text>
                </View>
              ) : null}
            </View>

            <View className="mt-4 h-px bg-gray-100" />

            <View className="mt-4 gap-3">
              {invoice.items.map((item) => (
                <View key={item.id} className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-sm font-semibold text-gray-900">{item.name}</Text>
                    <Text className="mt-1 text-xs text-gray-500">
                      {item.quantity} × {formatMoney(item.priceCents)}
                    </Text>
                  </View>
                  <Text className="text-sm font-bold text-gray-900">
                    {formatMoney(item.priceCents * item.quantity)}
                  </Text>
                </View>
              ))}
            </View>

            <View className="mt-4 rounded-2xl bg-[#F3F4F6] p-4">
              <View className="flex-row items-center justify-between">
                <Text className="text-sm text-gray-600">Subtotal</Text>
                <Text className="text-sm font-semibold text-gray-900">{formatMoney(invoice.subtotalCents)}</Text>
              </View>
              <View className="mt-2 flex-row items-center justify-between">
                <Text className="text-sm text-gray-600">Discount</Text>
                <Text className="text-sm font-semibold text-gray-900">− {formatMoney(invoice.discountCents)}</Text>
              </View>
              <View className="mt-3 h-px bg-gray-200" />
              <View className="mt-3 flex-row items-center justify-between">
                <Text className="text-base font-bold text-gray-900">Total</Text>
                <Text className="text-base font-bold text-gray-900">{formatMoney(invoice.totalCents)}</Text>
              </View>
            </View>

            {invoice ? (
              <View className="mt-4 items-center">
                <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-3">
                  <View style={{ height: 64 }} className="flex-row">
                    {bars.map((on, idx) => (
                      <View
                        key={idx}
                        style={{
                          width: 2,
                          backgroundColor: on ? '#111827' : '#FFFFFF',
                        }}
                      />
                    ))}
                  </View>
                </View>
                <Text className="mt-2 text-xs text-gray-500">Invoice barcode</Text>
              </View>
            ) : null}

            {qrUri ? (
              <View className="mt-4 items-center">
                <View className="rounded-2xl border border-gray-200 bg-white p-3">
                  <Image source={{ uri: qrUri }} style={{ width: 160, height: 160 }} />
                </View>
                <Text className="mt-2 text-xs text-gray-500">Scan QR to verify invoice</Text>
              </View>
            ) : null}

            <View className="mt-4">
              <PrimaryButton
                label={connectedPrinterLabel ? `Printer: ${connectedPrinterLabel}` : 'Connect Printer'}
                variant="secondary"
                onPress={() => setIsPrinterModalOpen(true)}
              />
            </View>

            <View className="mt-3">
              <PrimaryButton
                label="Print Invoice"
                onPress={async () => {
                  try {
                    if (printerType === 'net') {
                      const port = Number(netPort);
                      if (!netHost.trim() || Number.isNaN(port)) {
                        Alert.alert('Printer', 'Enter a valid IP and port.');
                        setIsPrinterModalOpen(true);
                        return;
                      }

                      await initPrinter('net');
                      await connectPrinter('net', { host: netHost.trim(), port });
                      setConnectedPrinterLabel(`${netHost.trim()}:${port}`);
                      await printInvoice(invoice, 'net');
                      return;
                    }

                    if (!connectedPrinterLabel) {
                      setIsPrinterModalOpen(true);
                      Alert.alert('Printer', 'Connect a printer first.');
                      return;
                    }

                    await printInvoice(invoice, printerType);
                  } catch {
                    Alert.alert('Print failed', 'Make sure the printer is connected and try again.');
                  }
                }}
              />
            </View>

            <View className="mt-3">
              <PrimaryButton label="Start New Sale" onPress={() => router.replace('/')} />
            </View>
          </View>
        ) : (
          <View className="flex-1 items-center justify-center">
            <View className="w-full rounded-3xl border border-gray-100 bg-white p-6">
              <Text className="text-center text-xl font-bold text-gray-900">No invoice yet</Text>
              <Text className="mt-2 text-center text-sm text-gray-500">Checkout from the cart to generate an invoice.</Text>
              <View className="mt-6">
                <PrimaryButton label="Go to Cart" onPress={() => router.push('/cart')} />
              </View>
            </View>
          </View>
        )}
      </View>

      <Modal visible={isPrinterModalOpen} transparent animationType="fade" onRequestClose={() => setIsPrinterModalOpen(false)}>
        <View className="flex-1 items-center justify-center bg-black/50 px-4">
          <View className="w-full rounded-3xl bg-white p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-bold text-gray-900">Select Printer</Text>
              <Pressable onPress={() => setIsPrinterModalOpen(false)} className="px-3 py-2 active:opacity-80">
                <Text className="text-sm font-semibold text-gray-700">Close</Text>
              </Pressable>
            </View>

            <View className="mt-4 flex-row gap-2">
              {Platform.OS === 'android' ? (
                <Pressable
                  onPress={() => setPrinterType('usb')}
                  className={`flex-1 items-center justify-center rounded-2xl border px-3 py-3 active:opacity-80 ${
                    printerType === 'usb' ? 'border-[#0D9488] bg-[#0D9488]' : 'border-gray-200 bg-white'
                  }`}
                >
                  <Text className={`text-sm font-semibold ${printerType === 'usb' ? 'text-white' : 'text-gray-900'}`}>USB</Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setPrinterType('ble')}
                className={`flex-1 items-center justify-center rounded-2xl border px-3 py-3 active:opacity-80 ${
                  printerType === 'ble' ? 'border-[#0D9488] bg-[#0D9488]' : 'border-gray-200 bg-white'
                }`}
              >
                <Text className={`text-sm font-semibold ${printerType === 'ble' ? 'text-white' : 'text-gray-900'}`}>Bluetooth</Text>
              </Pressable>

              <Pressable
                onPress={() => setPrinterType('net')}
                className={`flex-1 items-center justify-center rounded-2xl border px-3 py-3 active:opacity-80 ${
                  printerType === 'net' ? 'border-[#0D9488] bg-[#0D9488]' : 'border-gray-200 bg-white'
                }`}
              >
                <Text className={`text-sm font-semibold ${printerType === 'net' ? 'text-white' : 'text-gray-900'}`}>Network</Text>
              </Pressable>
            </View>

            {printerType === 'net' ? (
              <View className="mt-4">
                <TextField label="Printer IP" value={netHost} onChangeText={setNetHost} placeholder="e.g. 192.168.1.50" />
                <View className="mt-3">
                  <TextField label="Port" value={netPort} onChangeText={setNetPort} placeholder="9100" keyboardType="numeric" />
                </View>
                <View className="mt-4">
                  <PrimaryButton
                    label="Connect"
                    onPress={async () => {
                      try {
                        const port = Number(netPort);
                        if (!netHost.trim() || Number.isNaN(port)) {
                          Alert.alert('Printer', 'Enter a valid IP and port.');
                          return;
                        }
                        await initPrinter('net');
                        await connectPrinter('net', { host: netHost.trim(), port });
                        setConnectedPrinterLabel(`${netHost.trim()}:${port}`);
                        setIsPrinterModalOpen(false);
                      } catch {
                        Alert.alert('Printer', 'Failed to connect to network printer.');
                      }
                    }}
                  />
                </View>
              </View>
            ) : (
              <View className="mt-4">
                <ScrollView className="max-h-72">
                  {printerType === 'usb'
                    ? usbPrinters.map((p) => (
                        <Pressable
                          key={`${p.vendor_id}-${p.product_id}-${p.device_id ?? ''}`}
                          onPress={async () => {
                            try {
                              await connectPrinter('usb', p);
                              setConnectedPrinterLabel(p.device_name);
                              setIsPrinterModalOpen(false);
                            } catch {
                              Alert.alert('Printer', 'Failed to connect to USB printer.');
                            }
                          }}
                          className="mb-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 active:opacity-80"
                        >
                          <Text className="text-sm font-semibold text-gray-900">{p.device_name}</Text>
                          <Text className="mt-1 text-xs text-gray-500">
                            vendor_id: {p.vendor_id}, product_id: {p.product_id}
                          </Text>
                        </Pressable>
                      ))
                    : blePrinters.map((p) => (
                        <Pressable
                          key={p.inner_mac_address}
                          onPress={async () => {
                            try {
                              await connectPrinter('ble', p);
                              setConnectedPrinterLabel(p.device_name);
                              setIsPrinterModalOpen(false);
                            } catch {
                              Alert.alert('Printer', 'Failed to connect to Bluetooth printer.');
                            }
                          }}
                          className="mb-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 active:opacity-80"
                        >
                          <Text className="text-sm font-semibold text-gray-900">{p.device_name}</Text>
                          <Text className="mt-1 text-xs text-gray-500">{p.inner_mac_address}</Text>
                        </Pressable>
                      ))}
                </ScrollView>

                <View className="mt-2">
                  <Pressable onPress={() => void refreshPrinters()} className="items-center justify-center py-3 active:opacity-80">
                    <Text className="text-sm font-semibold text-gray-700">Refresh</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
