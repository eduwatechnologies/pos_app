import { Invoice } from '@/store/cartStore';

export type PrinterType = 'usb' | 'ble' | 'net';

export type UsbPrinterIdentity = {
  device_name: string;
  vendor_id: number;
  product_id: number;
  device_id?: string;
};

export type BlePrinterIdentity = {
  device_name: string;
  inner_mac_address: string;
};

export type NetPrinterIdentity = {
  device_name?: string;
  host: string;
  port: number;
};

function escapeReceiptText(input: string) {
  return input.replaceAll('<', '').replaceAll('>', '').replaceAll('&', 'and');
}

const BUSINESS_NAME = 'ScanSell POS';

function utf8Bytes(input: string) {
  const encoded = unescape(encodeURIComponent(input));
  const bytes: number[] = [];
  for (let i = 0; i < encoded.length; i += 1) {
    bytes.push(encoded.charCodeAt(i));
  }
  return bytes;
}

function bytesToString(bytes: number[]) {
  let out = '';
  const chunkSize = 1024;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    out += String.fromCharCode(...bytes.slice(i, i + chunkSize));
  }
  return out;
}

function buildEscPosQr(payload: string, moduleSize: number) {
  const size = Math.max(1, Math.min(16, Math.floor(moduleSize)));
  const data = utf8Bytes(payload);
  const storeLen = data.length + 3;
  const pL = storeLen & 0xff;
  const pH = (storeLen >> 8) & 0xff;

  const bytes: number[] = [];

  bytes.push(0x1b, 0x61, 0x01);
  bytes.push(0x1d, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00);
  bytes.push(0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, size);
  bytes.push(0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x30);
  bytes.push(0x1d, 0x28, 0x6b, pL, pH, 0x31, 0x50, 0x30, ...data);
  bytes.push(0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30);
  bytes.push(0x0a, 0x0a);
  bytes.push(0x1b, 0x61, 0x00);

  return bytesToString(bytes);
}

function getInvoiceQrContent(invoice: Invoice) {
  return `scansellpos://invoice?id=${encodeURIComponent(invoice.id)}`;
}

function getThermalPrinters() {
  return require('react-native-thermal-receipt-printer') as {
    USBPrinter: {
      init: () => Promise<void>;
      getDeviceList: () => Promise<UsbPrinterIdentity[]>;
      connectPrinter: (vendorId: number, productId: number) => Promise<void>;
      printText?: (payload: string) => Promise<void> | void;
      printBill: (payload: string) => Promise<void> | void;
      printRaw?: (payload: string) => Promise<void> | void;
    };
    BLEPrinter: {
      init: () => Promise<void>;
      getDeviceList: () => Promise<BlePrinterIdentity[]>;
      connectPrinter: (innerMacAddress: string) => Promise<void>;
      printText?: (payload: string) => Promise<void> | void;
      printBill: (payload: string) => Promise<void> | void;
      printRaw?: (payload: string) => Promise<void> | void;
    };
    NetPrinter: {
      init: () => Promise<void>;
      connectPrinter: (host: string, port: number) => Promise<void>;
      printText?: (payload: string) => Promise<void> | void;
      printBill: (payload: string) => Promise<void> | void;
      printRaw?: (payload: string) => Promise<void> | void;
    };
  };
}

export async function initPrinter(type: PrinterType) {
  const { USBPrinter, BLEPrinter, NetPrinter } = getThermalPrinters();
  if (type === 'usb') return USBPrinter.init();
  if (type === 'ble') return BLEPrinter.init();
  return NetPrinter.init();
}

export async function listPrinters(type: PrinterType) {
  const { USBPrinter, BLEPrinter } = getThermalPrinters();
  if (type === 'usb') return USBPrinter.getDeviceList();
  if (type === 'ble') return BLEPrinter.getDeviceList();
  return [] as NetPrinterIdentity[];
}

export async function connectPrinter(type: PrinterType, identity: UsbPrinterIdentity | BlePrinterIdentity | NetPrinterIdentity) {
  const { USBPrinter, BLEPrinter, NetPrinter } = getThermalPrinters();
  if (type === 'usb') {
    const p = identity as UsbPrinterIdentity;
    return USBPrinter.connectPrinter(p.vendor_id, p.product_id);
  }
  if (type === 'ble') {
    const p = identity as BlePrinterIdentity;
    return BLEPrinter.connectPrinter(p.inner_mac_address);
  }
  const p = identity as NetPrinterIdentity;
  return NetPrinter.connectPrinter(p.host, p.port);
}

export function buildInvoiceReceipt(invoice: Invoice, options?: { includeQrText?: boolean; includeThankYou?: boolean }) {
  const createdAt = new Date(invoice.createdAt).toLocaleString();
  const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  const qrText = getInvoiceQrContent(invoice);

  const header = `<CD>${escapeReceiptText(BUSINESS_NAME)}</CD>\n<C>${escapeReceiptText(createdAt)}</C>\n<C>Invoice: ${escapeReceiptText(
    invoice.id
  )}</C>\n\n`;

  const lines = invoice.items
    .map((item) => {
      const name = escapeReceiptText(item.name);
      const unit = money(item.priceCents);
      const lineTotal = money(item.priceCents * item.quantity);
      return `${name}\n${item.quantity} x ${unit}    ${lineTotal}\n`;
    })
    .join('');

  const summary =
    `\nSubtotal: ${money(invoice.subtotalCents)}\n` +
    `Discount: -${money(invoice.discountCents)}\n` +
    `Total: ${money(invoice.totalCents)}\n` +
    `\nPayment: ${escapeReceiptText(invoice.payment.method.toUpperCase())}\n` +
    `Paid: ${money(invoice.payment.amountPaidCents)}\n` +
    (invoice.payment.method === 'cash' ? `Change: ${money(invoice.payment.changeCents)}\n` : '') +
    (options?.includeQrText ? `\nQR: ${escapeReceiptText(qrText)}\n` : '') +
    (options?.includeThankYou === false ? '' : `\n<C>Thank you</C>\n`);

  return header + lines + summary;
}

export async function printInvoice(invoice: Invoice, type: PrinterType) {
  const qrText = getInvoiceQrContent(invoice);
  const payload = buildInvoiceReceipt(invoice);
  const { USBPrinter, BLEPrinter, NetPrinter } = getThermalPrinters();
  const printer = type === 'usb' ? USBPrinter : type === 'ble' ? BLEPrinter : NetPrinter;

  if (!printer.printRaw || !printer.printText) {
    const fallbackPayload = buildInvoiceReceipt(invoice, { includeQrText: true, includeThankYou: true });
    return printer.printBill(fallbackPayload);
  }

  await printer.printText(buildInvoiceReceipt(invoice, { includeThankYou: false }));
  await printer.printRaw(buildEscPosQr(qrText, 6));
  return printer.printBill('<C>Thank you</C>\n');
}
