# Toko Oren — Portal Belanja & Dasbor Admin (Google Sheets Apps Script)

Portal belanja modern dengan warna tema `#FF7B00`, keranjang belanja terintegrasi otomatis ke WhatsApp (`+6282311776535`), halaman testimoni pembeli, serta dasbor administrator yang dibuka melalui **tombol gembok kecil di pojok kanan atas**. Seluruh database disimpan di **Google Spreadsheet** melalui **Google Apps Script**.

## Cara Menghubungkan Google Spreadsheet (Apps Script)

1. Buat Google Spreadsheet baru di [sheets.new](https://sheets.new).
2. Buka menu **Ekstensi → Apps Script**, lalu tempel seluruh isi file `google-apps-script/Code.gs`.
3. *(Disarankan)* Di **Setelan Proyek → Properti Skrip**, tambahkan `ADMIN_SECRET` dengan nilai rahasia pilihan Anda.
4. Klik **Terapkan → Deployment baru → Aplikasi Web**:
   - **Jalankan sebagai**: Saya (Me)
   - **Yang memiliki akses**: Siapa saja (Anyone)
5. Salin URL Web App (`https://script.google.com/macros/s/.../exec`), lalu tempel ke tab **Google Sheets** di Dasbor Admin (atau simpan sebagai env var `APPS_SCRIPT_URL` & `APPS_SCRIPT_SECRET` di Vercel).

## Environment Variable (Vercel / Server)

```env
APPS_SCRIPT_URL="https://script.google.com/macros/s/.../exec"
APPS_SCRIPT_SECRET="KODE_RAHASIA_OPSIONAL"
ADMIN_USERNAME="adminoren"
ADMIN_PASSWORD="PASSWORD_ADMIN_ANDA"
SESSION_SECRET="STRING_ACAK_PANJANG"
```

## Deploy ke Vercel

1. Unggah proyek ke GitHub.
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repositori ini.
3. Masukkan environment variables di atas pada **Project Settings → Environment Variables**.
4. Klik **Deploy**.
