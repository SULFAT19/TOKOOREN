import type { CartItem, Product, StoreSettings } from '../types/store';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return 'Rp ' + safe.toLocaleString('id-ID');
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function sanitizePhone(raw: string): string {
  const digits = (raw || '').replace(/[^\d]/g, '');
  if (digits.startsWith('0')) {
    return '62' + digits.slice(1);
  }
  return digits || '6282311776535';
}

export function formatPhoneDisplay(raw: string): string {
  const clean = sanitizePhone(raw);
  return '+' + clean;
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/') || trimmed.startsWith('/assets/') || trimmed.startsWith('./')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function buildWhatsAppMessage(
  items: CartItem[],
  settings: Pick<StoreSettings, 'whatsappGreeting'>,
  customer?: { name?: string; address?: string; note?: string }
): string {
  const greeting = (settings.whatsappGreeting || 'Halo Admin Oren, saya ingin membeli').trim();
  const formattedItems = items.map((item) => {
    const unitPrice = formatRupiah(item.product.price);
    if (item.quantity > 1) {
      return `[${item.product.name} (${item.quantity}x) × ${unitPrice}]`;
    }
    return `[${item.product.name} × ${unitPrice}]`;
  });

  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const lines = [
    `${greeting} ${formattedItems.join(', ')}`,
    `*Total harga = ${formatRupiah(total)}*`,
  ];

  const extraLines: string[] = [];
  if (customer?.name?.trim()) extraLines.push(`Nama: ${customer.name.trim()}`);
  if (customer?.address?.trim()) extraLines.push(`Alamat: ${customer.address.trim()}`);
  if (customer?.note?.trim()) extraLines.push(`Catatan: ${customer.note.trim()}`);

  if (extraLines.length > 0) {
    lines.push('', ...extraLines);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = sanitizePhone(phone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test((hex || '').trim());
}

export function getBrandPalette(hex: string): {
  brand: string;
  hover: string;
  soft: string;
  border: string;
  contrast: string;
} {
  const validHex = isValidHexColor(hex) ? hex.trim() : '#FF7B00';
  const r = parseInt(validHex.slice(1, 3), 16);
  const g = parseInt(validHex.slice(3, 5), 16);
  const b = parseInt(validHex.slice(5, 7), 16);

  const darken = (v: number) => Math.max(0, Math.round(v * 0.85));
  const hover = `#${darken(r).toString(16).padStart(2, '0')}${darken(g).toString(16).padStart(2, '0')}${darken(b).toString(16).padStart(2, '0')}`;

  // Relative luminance for accessible text contrast
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const contrast = luminance > 0.62 ? '#18181B' : '#FFFFFF';

  return {
    brand: validHex,
    hover,
    soft: `rgba(${r}, ${g}, ${b}, 0.10)`,
    border: `rgba(${r}, ${g}, ${b}, 0.30)`,
    contrast,
  };
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  // Neutralize CSV formula injection if opened in spreadsheet apps
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

export function productsToCsv(products: Product[]): string {
  const headers = [
    'id',
    'name',
    'category',
    'price',
    'compareAtPrice',
    'stock',
    'imageUrl',
    'description',
    'label',
    'featured',
    'active',
  ];
  const rows = products.map((p) =>
    [
      p.id,
      p.name,
      p.category,
      p.price,
      p.compareAtPrice ?? '',
      p.stock,
      p.imageUrl,
      p.description,
      p.label ?? '',
      p.featured ? 'true' : 'false',
      p.active ? 'true' : 'false',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current);
  return result;
}
