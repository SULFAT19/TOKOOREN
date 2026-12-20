import { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  Save,
  Table2,
} from 'lucide-react';
import { APPS_SCRIPT_CODE } from '../lib/appsScriptTemplate';
import { formatDateId } from '../lib/format';
import type { SheetConnectionStatus } from '../types/store';

interface AdminSheetsPanelProps {
  status: SheetConnectionStatus;
  onSaveConfig: (url: string, secret: string) => Promise<void>;
  onTestConnection: (url: string, secret: string) => Promise<void>;
  onPushAll: () => Promise<void>;
  onPullAll: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function AdminSheetsPanel({
  status,
  onSaveConfig,
  onTestConnection,
  onPushAll,
  onPullAll,
  onNotify,
}: AdminSheetsPanelProps) {
  const [url, setUrl] = useState(status.url || '');
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState<'save' | 'test' | 'push' | 'pull' | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setUrl(status.url || '');
  }, [status.url]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('save');
    try {
      await onSaveConfig(url.trim(), secret.trim());
      setSecret('');
    } finally {
      setBusy(null);
    }
  };

  const handleTest = async () => {
    setBusy('test');
    try {
      await onTestConnection(url.trim(), secret.trim());
    } finally {
      setBusy(null);
    }
  };

  const handlePush = async () => {
    setBusy('push');
    try {
      await onPushAll();
    } finally {
      setBusy(null);
    }
  };

  const handlePull = async () => {
    setBusy('pull');
    try {
      await onPullAll();
    } finally {
      setBusy(null);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      setCopiedCode(true);
      onNotify('Kode Apps Script berhasil disalin.', 'success');
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      onNotify('Gagal menyalin otomatis. Silakan unduh file Code.gs.', 'error');
    }
  };

  const handleDownloadScript = () => {
    const blob = new Blob([APPS_SCRIPT_CODE], { type: 'text/plain;charset=utf-8' });
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = 'Code.gs';
    a.click();
    URL.revokeObjectURL(dlUrl);
    onNotify('File Code.gs berhasil diunduh.', 'success');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Status & Connection Card */}
      <section className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-black/[0.06]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <Table2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900">Koneksi Google Spreadsheet (Apps Script)</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                {status.configured
                  ? `Terhubung${status.spreadsheetName ? ` ke "${status.spreadsheetName}"` : ''} · Sinkron otomatis setiap kali ada perubahan.`
                  : 'Belum terhubung. Tempel URL Web App Google Apps Script di bawah agar seluruh database tersimpan di Spreadsheet.'}
              </p>
            </div>
          </div>

          {status.spreadsheetUrl && (
            <a
              href={status.spreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-black/15 text-zinc-800 hover:border-brand hover:text-brand whitespace-nowrap self-start sm:self-auto"
            >
              <span>Buka Spreadsheet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {status.lastError && (
          <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg leading-relaxed">
            Kendala terakhir: {status.lastError}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700">
              URL Web App Google Apps Script
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={status.envManaged}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-black/15 rounded-lg bg-white disabled:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
            {status.envManaged && (
              <p className="text-[11px] text-zinc-500">
                Dikelola melalui environment variable server (<code className="font-mono">APPS_SCRIPT_URL</code>).
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700">
              Kode Rahasia ADMIN_SECRET (Opsional — sesuaikan dengan Script Properties)
            </label>
            <input
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              disabled={status.envManaged}
              placeholder={status.hasSecret ? 'Sudah tersimpan (isi untuk mengganti)' : 'Kosongkan jika tidak memakai ADMIN_SECRET'}
              className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg bg-white disabled:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {!status.envManaged && (
              <button
                type="submit"
                disabled={busy !== null}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{busy === 'save' ? 'Menyimpan...' : 'Simpan URL'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleTest}
              disabled={busy !== null || !url.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-black/15 text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${busy === 'test' ? 'animate-spin' : ''}`} />
              <span>{busy === 'test' ? 'Menguji...' : 'Tes Koneksi'}</span>
            </button>

            <button
              type="button"
              onClick={handlePush}
              disabled={busy !== null || !status.configured}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-black/15 text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 cursor-pointer"
            >
              <ArrowUpFromLine className="w-4 h-4" />
              <span>{busy === 'push' ? 'Mengirim...' : 'Kirim Data ke Sheet'}</span>
            </button>

            <button
              type="button"
              onClick={handlePull}
              disabled={busy !== null || !status.configured}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-black/15 text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 cursor-pointer"
            >
              <ArrowDownToLine className="w-4 h-4" />
              <span>{busy === 'pull' ? 'Mengambil...' : 'Tarik dari Sheet'}</span>
            </button>
          </div>
        </form>

        {status.lastSyncedAt && (
          <p className="text-xs text-zinc-500 tabular-nums">
            Sinkronisasi terakhir: {formatDateId(status.lastSyncedAt)}
          </p>
        )}
      </section>

      {/* Step-by-step Setup Guide + Code.gs */}
      <section className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900">Panduan Pasang Google Apps Script</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Cukup 5 langkah singkat tanpa perlu aktivasi OAuth atau API key berbayar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyScript}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Tersalin' : 'Salin Code.gs'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadScript}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-black/15 text-zinc-800 hover:bg-zinc-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh</span>
            </button>
          </div>
        </div>

        <ol className="space-y-2.5 text-sm text-zinc-700 leading-relaxed list-decimal list-inside">
          <li>Buat Google Spreadsheet baru melalui <strong className="font-semibold text-zinc-900">sheets.new</strong>.</li>
          <li>Buka menu <strong className="font-semibold text-zinc-900">Ekstensi → Apps Script</strong>, lalu tempel seluruh kode <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">Code.gs</code> di bawah.</li>
          <li>
            <em>(Disarankan)</em> Buka <strong className="font-semibold text-zinc-900">Setelan Proyek → Properti Skrip</strong>, tambahkan properti{' '}
            <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">ADMIN_SECRET</code> dengan nilai rahasia pilihan Anda.
          </li>
          <li>
            Klik <strong className="font-semibold text-zinc-900">Terapkan → Deployment baru → Aplikasi Web</strong>. Setel <em>Jalankan sebagai</em>: <strong className="font-semibold text-zinc-900">Saya</strong>, dan <em>Yang memiliki akses</em>: <strong className="font-semibold text-zinc-900">Siapa saja</strong>.
          </li>
          <li>
            Salin URL berakhiran <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">/exec</code>, tempel ke kolom di atas, klik <strong className="font-semibold text-zinc-900">Simpan URL → Tes Koneksi → Kirim Data ke Sheet</strong>.
          </li>
        </ol>

        <div className="bg-[#18181B] text-zinc-100 rounded-xl p-4 overflow-x-auto max-h-72 border border-black/10">
          <pre className="text-[11px] font-mono leading-relaxed whitespace-pre">{APPS_SCRIPT_CODE}</pre>
        </div>

        <p className="text-xs text-zinc-500 leading-relaxed">
          Tip Vercel: Untuk produksi di Vercel, simpan juga <code className="font-mono">APPS_SCRIPT_URL</code> dan <code className="font-mono">APPS_SCRIPT_SECRET</code> di <strong>Project Settings → Environment Variables</strong> agar koneksi selalu aktif permanen.
        </p>
      </section>
    </div>
  );
}
