import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Save, Shield, Upload } from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../lib/defaults';
import { buildWhatsAppMessage, isValidHexColor } from '../lib/format';
import type { StoreData, StoreHighlight, StoreSettings } from '../types/store';
import { SafeImage } from './SafeImage';

interface AdminSettingsPanelProps {
  settings: StoreSettings;
  storeData: StoreData;
  saving: boolean;
  onSaveSettings: (next: Partial<StoreSettings>) => Promise<void>;
  onChangePassword: (payload: { currentPassword: string; newPassword: string; newUsername?: string }) => Promise<void>;
  onImportJson: (data: Partial<StoreData>) => Promise<void>;
  onRequestReset: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const COLOR_PRESETS = ['#FF7B00', '#EA580C', '#D97706', '#DC2626', '#0F766E', '#2563EB', '#18181B'];

export function AdminSettingsPanel({
  settings,
  storeData,
  saving,
  onSaveSettings,
  onChangePassword,
  onImportJson,
  onRequestReset,
  onNotify,
}: AdminSettingsPanelProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const updateField = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateHighlight = (index: number, patch: Partial<StoreHighlight>) => {
    setForm((prev) => ({
      ...prev,
      highlights: prev.highlights.map((h, i) => (i === index ? { ...h, ...patch } : h)),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidHexColor(form.themeColor)) {
      onNotify('Format warna tema harus kode hex 6 digit (contoh: #FF7B00).', 'error');
      return;
    }
    await onSaveSettings(form);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      onNotify('Isi password lama dan password baru terlebih dahulu.', 'error');
      return;
    }
    setPwSaving(true);
    try {
      await onChangePassword({
        currentPassword,
        newPassword,
        newUsername: newUsername.trim() || undefined,
      });
      setCurrentPassword('');
      setNewPassword('');
      setNewUsername('');
    } finally {
      setPwSaving(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(storeData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `toko-oren-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Cadangan data JSON berhasil diunduh.', 'success');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<StoreData>;
      await onImportJson(parsed);
    } catch {
      onNotify('File JSON tidak valid atau rusak.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const previewWaMessage = buildWhatsAppMessage(
    [
      { product: { id: '1', name: 'Tumbler Oren 600ml', category: '', price: 189000, stock: 1, imageUrl: '', description: '', featured: false, active: true, createdAt: '', updatedAt: '' }, quantity: 1 },
      { product: { id: '2', name: 'Tote Bag Kanvas', category: '', price: 275000, stock: 1, imageUrl: '', description: '', featured: false, active: true, createdAt: '', updatedAt: '' }, quantity: 2 },
    ],
    form
  );

  return (
    <div className="space-y-8 max-w-4xl">
      <form onSubmit={handleSave} className="space-y-8">
        {/* Identitas & Tema */}
        <section className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-zinc-900">Identitas Toko & Warna Tema</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Ubah nama toko, deskripsi singkat, dan warna aksen utama secara realtime.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Nama Toko</label>
              <input
                type="text"
                value={form.storeName}
                onChange={(e) => updateField('storeName', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Warna Tema Utama (Hex)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={isValidHexColor(form.themeColor) ? form.themeColor : '#FF7B00'}
                  onChange={(e) => updateField('themeColor', e.target.value.toUpperCase())}
                  className="w-10 h-10 rounded-lg border border-black/15 cursor-pointer p-0.5 bg-white shrink-0"
                  aria-label="Pilih warna tema"
                />
                <input
                  type="text"
                  value={form.themeColor}
                  onChange={(e) => updateField('themeColor', e.target.value.toUpperCase())}
                  placeholder="#FF7B00"
                  className="flex-1 px-3.5 py-2 text-sm font-mono border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {COLOR_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateField('themeColor', hex)}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                      form.themeColor.toUpperCase() === hex ? 'border-zinc-900 scale-110' : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                    aria-label={`Gunakan warna ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Tagline Toko</label>
              <textarea
                rows={2}
                value={form.tagline}
                onChange={(e) => updateField('tagline', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>
          </div>
        </section>

        {/* WhatsApp Checkout */}
        <section className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-zinc-900">Checkout WhatsApp Otomatis</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Nomor tujuan dan kalimat pembuka ketika pembeli klik tombol beli dari keranjang.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Nomor WhatsApp Admin</label>
              <input
                type="text"
                value={form.whatsappNumber}
                onChange={(e) => updateField('whatsappNumber', e.target.value)}
                placeholder="6282311776535"
                className="w-full px-3.5 py-2 text-sm font-mono border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
              <p className="text-[11px] text-zinc-500">Gunakan kode negara tanpa spasi, contoh: 6282311776535</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Kalimat Pembuka Pesan</label>
              <input
                type="text"
                value={form.whatsappGreeting}
                onChange={(e) => updateField('whatsappGreeting', e.target.value)}
                placeholder="Halo Admin Oren, saya ingin membeli"
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-zinc-700">Pratinjau Format Pesan</span>
            <pre className="p-3.5 bg-[#F6F5F3] rounded-lg text-xs text-zinc-700 whitespace-pre-wrap font-sans border border-black/[0.06] leading-relaxed">
              {previewWaMessage}
            </pre>
          </div>
        </section>

        {/* Banner Promo & Hero */}
        <section className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-zinc-900">Banner Promo & Hero Beranda</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Edit teks pengumuman paling atas, judul utama, dan gambar kampanye di halaman depan.</p>
          </div>

          <div className="space-y-3 pb-4 border-b border-black/[0.06]">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-zinc-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.promoBannerEnabled}
                onChange={(e) => updateField('promoBannerEnabled', e.target.checked)}
                className="w-4 h-4 accent-[#FF7B00]"
              />
              <span>Tampilkan Banner Pengumuman Atas</span>
            </label>
            <input
              type="text"
              value={form.promoBannerText}
              onChange={(e) => updateField('promoBannerText', e.target.value)}
              placeholder="Contoh: Gratis ongkir minimal belanja Rp 300.000"
              className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Judul Utama Hero</label>
              <input
                type="text"
                value={form.heroTitle}
                onChange={(e) => updateField('heroTitle', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Subjudul Hero</label>
              <textarea
                rows={3}
                value={form.heroSubtitle}
                onChange={(e) => updateField('heroSubtitle', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Teks Tombol Utama</label>
              <input
                type="text"
                value={form.heroCtaText}
                onChange={(e) => updateField('heroCtaText', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Teks Tombol Kedua</label>
              <input
                type="text"
                value={form.heroSecondaryCtaText}
                onChange={(e) => updateField('heroSecondaryCtaText', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-semibold text-zinc-700">Gambar Hero Beranda</label>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                <div className="sm:col-span-5 aspect-[16/9] rounded-xl overflow-hidden bg-[#F3F2EF] border border-black/[0.08]">
                  <SafeImage src={form.heroImageUrl} alt="Gambar hero" className="w-full h-full object-cover" />
                </div>
                <div className="sm:col-span-7 space-y-2">
                  <input
                    type="text"
                    value={form.heroImageUrl.startsWith('data:') ? '' : form.heroImageUrl}
                    onChange={(e) => updateField('heroImageUrl', e.target.value)}
                    placeholder="Masukkan URL gambar hero..."
                    className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    {STUDIO_IMAGE_PRESETS.slice(0, 3).map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => updateField('heroImageUrl', preset.url)}
                        className={`aspect-[16/9] rounded-lg overflow-hidden border-2 cursor-pointer ${
                          form.heroImageUrl === preset.url ? 'border-brand' : 'border-transparent hover:border-black/20'
                        }`}
                      >
                        <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Keunggulan / Tentang Toko */}
        <section className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-zinc-900">Bagian Keunggulan Toko</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Kelola narasi alasan belanja di Toko Oren dan 3 poin keunggulan.</p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Judul Bagian</label>
              <input
                type="text"
                value={form.aboutTitle}
                onChange={(e) => updateField('aboutTitle', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Deskripsi Singkat</label>
              <textarea
                rows={2}
                value={form.aboutDescription}
                onChange={(e) => updateField('aboutDescription', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {form.highlights.map((h, idx) => (
                <div key={idx} className="space-y-2 p-3.5 rounded-lg bg-[#FAFAFA] border border-black/[0.06]">
                  <span className="text-[11px] font-semibold text-zinc-500">Poin {idx + 1}</span>
                  <input
                    type="text"
                    value={h.title}
                    onChange={(e) => updateHighlight(idx, { title: e.target.value })}
                    placeholder="Judul poin"
                    className="w-full px-3 py-1.5 text-sm bg-white border border-black/15 rounded-md focus:outline-none focus:border-brand"
                  />
                  <textarea
                    rows={3}
                    value={h.description}
                    onChange={(e) => updateHighlight(idx, { description: e.target.value })}
                    placeholder="Penjelasan singkat"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-black/15 rounded-md focus:outline-none focus:border-brand"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Footer & Kontak */}
        <section className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-zinc-900">Informasi Kontak & Footer</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Ditampilkan pada bagian bawah halaman toko.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Alamat Toko</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Jam Operasional</label>
              <input
                type="text"
                value={form.businessHours}
                onChange={(e) => updateField('businessHours', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Email Kontak</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Instagram</label>
              <input
                type="text"
                value={form.instagramHandle}
                onChange={(e) => updateField('instagramHandle', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Teks Copyright Footer</label>
              <input
                type="text"
                value={form.copyrightText}
                onChange={(e) => updateField('copyrightText', e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast transition-colors disabled:opacity-60 cursor-pointer min-h-[44px]"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}</span>
          </button>
        </div>
      </form>

      {/* Admin Security */}
      <form onSubmit={handlePasswordSubmit} className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-brand" />
          <h3 className="text-base font-bold text-zinc-900">Keamanan Akses Admin</h3>
        </div>
        <p className="text-xs text-zinc-500">
          Ubah username atau password login dasbor. Jika kredensial diatur lewat environment variable Vercel (<code className="font-mono">ADMIN_PASSWORD</code>), perubahan dilakukan melalui panel Vercel.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            placeholder="Username baru (opsional)"
            className="px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-brand"
          />
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Password lama"
            className="px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-brand"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Password baru"
            className="px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>
        <button
          type="submit"
          disabled={pwSaving}
          className="px-4 py-2 text-sm font-semibold rounded-lg border border-black/15 text-zinc-900 hover:border-brand hover:text-brand transition-colors cursor-pointer disabled:opacity-60"
        >
          {pwSaving ? 'Memperbarui...' : 'Perbarui Kredensial Admin'}
        </button>
      </form>

      {/* Backup & Restore */}
      <section className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-zinc-900">Cadangan, Pulihkan & Reset Data</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Unduh seluruh database toko ke format JSON sebagai cadangan berkala (disarankan sebelum update besar atau deploy ulang Vercel).
          </p>
        </div>

        <input ref={jsonInputRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-black/15 text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor Backup JSON</span>
          </button>
          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-black/15 text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Impor Backup JSON</span>
          </button>
          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset ke Data Awal</span>
          </button>
        </div>
      </section>
    </div>
  );
}
