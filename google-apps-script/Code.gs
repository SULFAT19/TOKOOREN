/**
 * Toko Oren — Google Apps Script Database Backend
 * =================================================
 * Simpan seluruh database Toko Oren (Produk, Testimoni, Kategori, Pengaturan)
 * langsung di Google Spreadsheet tanpa perlu histori pesanan.
 *
 * CARA PASANG (5 Langkah):
 * 1. Buat Google Spreadsheet baru di sheets.new
 * 2. Klik menu: Ekstensi -> Apps Script
 * 3. Hapus kode bawaan, lalu tempel seluruh isi file Code.gs ini
 * 4. (Disarankan) Klik ikon roda gigi (Setelan Proyek) -> Properti Skrip -> Tambahkan:
 *    - Properti: ADMIN_SECRET
 *    - Nilai: kode rahasia bebas (harus sama dengan Secret di Dasbor Admin / Vercel)
 * 5. Klik: Terapkan (Deploy) -> Deployment baru -> Jenis: Aplikasi Web (Web app)
 *    - Jalankan sebagai: Saya (Me)
 *    - Yang memiliki akses: Siapa saja (Anyone)
 *    Klik Terapkan, izinkan akses, lalu salin URL Web App (.../exec)
 *    dan tempel ke Tab "Google Sheets" di Dasbor Admin Toko Oren atau env APPS_SCRIPT_URL.
 */

var SHEET_NAMES = {
  PRODUCTS: 'Produk',
  TESTIMONIALS: 'Testimoni',
  CATEGORIES: 'Kategori',
  SETTINGS: 'Pengaturan',
};

var PRODUCT_HEADERS = [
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
  'createdAt',
  'updatedAt',
];

var TESTIMONIAL_HEADERS = [
  'id',
  'customerName',
  'customerRole',
  'rating',
  'comment',
  'productName',
  'date',
  'featured',
  'createdAt',
];

var CATEGORY_HEADERS = ['name'];
var SETTINGS_HEADERS = ['key', 'value'];

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSpreadsheet() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function initAllSheets() {
  var ss = getSpreadsheet();
  ensureSheet(ss, SHEET_NAMES.PRODUCTS, PRODUCT_HEADERS);
  ensureSheet(ss, SHEET_NAMES.TESTIMONIALS, TESTIMONIAL_HEADERS);
  ensureSheet(ss, SHEET_NAMES.CATEGORIES, CATEGORY_HEADERS);
  ensureSheet(ss, SHEET_NAMES.SETTINGS, SETTINGS_HEADERS);
  return ss;
}

function safeCell(val) {
  if (val === undefined || val === null) return '';
  if (typeof val === 'boolean' || typeof val === 'number') return val;
  var s = String(val);
  if (/^[=+\-@\t\r]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function toBool(val) {
  if (typeof val === 'boolean') return val;
  var s = String(val).trim().toLowerCase();
  return s === 'true' || s === '1' || s === 'ya' || s === 'yes';
}

function toNum(val, fallback) {
  var n = Number(val);
  return isFinite(n) ? n : (fallback || 0);
}

function readProducts(ss) {
  var sheet = ensureSheet(ss, SHEET_NAMES.PRODUCTS, PRODUCT_HEADERS);
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];
  var headers = rows[0];
  var out = [];
  for (var i = 1; i < rows.length; i++) {
    var row = rows[i];
    if (!row[0] && !row[1]) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[String(headers[j]).trim()] = row[j];
    }
    out.push({
      id: String(obj.id || ''),
      name: String(obj.name || ''),
      category: String(obj.category || 'Umum'),
      price: Math.round(toNum(obj.price, 0)),
      compareAtPrice: obj.compareAtPrice !== '' && obj.compareAtPrice !== undefined ? Math.round(toNum(obj.compareAtPrice, 0)) : undefined,
      stock: Math.round(toNum(obj.stock, 0)),
      imageUrl: String(obj.imageUrl || ''),
      description: String(obj.description || ''),
      label: obj.label ? String(obj.label) : undefined,
      featured: toBool(obj.featured),
      active: obj.active === '' ? true : toBool(obj.active),
      createdAt: String(obj.createdAt || new Date().toISOString()),
      updatedAt: String(obj.updatedAt || new Date().toISOString()),
    });
  }
  return out;
}

function readTestimonials(ss) {
  var sheet = ensureSheet(ss, SHEET_NAMES.TESTIMONIALS, TESTIMONIAL_HEADERS);
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];
  var headers = rows[0];
  var out = [];
  for (var i = 1; i < rows.length; i++) {
    var row = rows[i];
    if (!row[0] && !row[1]) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[String(headers[j]).trim()] = row[j];
    }
    out.push({
      id: String(obj.id || ''),
      customerName: String(obj.customerName || ''),
      customerRole: String(obj.customerRole || ''),
      rating: Math.min(5, Math.max(1, Math.round(toNum(obj.rating, 5)))),
      comment: String(obj.comment || ''),
      productName: String(obj.productName || ''),
      date: obj.date instanceof Date ? Utilities.formatDate(obj.date, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(obj.date || ''),
      featured: toBool(obj.featured),
      createdAt: String(obj.createdAt || new Date().toISOString()),
    });
  }
  return out;
}

function readCategories(ss) {
  var sheet = ensureSheet(ss, SHEET_NAMES.CATEGORIES, CATEGORY_HEADERS);
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];
  var out = [];
  for (var i = 1; i < rows.length; i++) {
    var name = String(rows[i][0] || '').trim();
    if (name) out.push(name);
  }
  return out;
}

function readSettings(ss) {
  var sheet = ensureSheet(ss, SHEET_NAMES.SETTINGS, SETTINGS_HEADERS);
  var rows = sheet.getDataRange().getValues();
  var map = {};
  for (var i = 1; i < rows.length; i++) {
    var key = String(rows[i][0] || '').trim();
    if (!key) continue;
    var rawVal = rows[i][1];
    if (key === 'highlights') {
      try {
        map[key] = JSON.parse(String(rawVal || '[]'));
      } catch (err) {
        map[key] = [];
      }
    } else if (key === 'promoBannerEnabled') {
      map[key] = toBool(rawVal);
    } else {
      map[key] = String(rawVal === undefined || rawVal === null ? '' : rawVal);
    }
  }
  return map;
}

function writeProducts(ss, products) {
  var sheet = ensureSheet(ss, SHEET_NAMES.PRODUCTS, PRODUCT_HEADERS);
  sheet.clearContents();
  var values = [PRODUCT_HEADERS];
  for (var i = 0; i < products.length; i++) {
    var p = products[i];
    values.push([
      safeCell(p.id),
      safeCell(p.name),
      safeCell(p.category),
      toNum(p.price, 0),
      p.compareAtPrice !== undefined && p.compareAtPrice !== null && p.compareAtPrice !== '' ? toNum(p.compareAtPrice, 0) : '',
      toNum(p.stock, 0),
      safeCell(p.imageUrl),
      safeCell(p.description),
      safeCell(p.label || ''),
      Boolean(p.featured),
      Boolean(p.active),
      safeCell(p.createdAt || new Date().toISOString()),
      safeCell(p.updatedAt || new Date().toISOString()),
    ]);
  }
  sheet.getRange(1, 1, values.length, PRODUCT_HEADERS.length).setValues(values);
  sheet.getRange(1, 1, 1, PRODUCT_HEADERS.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function writeTestimonials(ss, testimonials) {
  var sheet = ensureSheet(ss, SHEET_NAMES.TESTIMONIALS, TESTIMONIAL_HEADERS);
  sheet.clearContents();
  var values = [TESTIMONIAL_HEADERS];
  for (var i = 0; i < testimonials.length; i++) {
    var t = testimonials[i];
    values.push([
      safeCell(t.id),
      safeCell(t.customerName),
      safeCell(t.customerRole),
      Math.min(5, Math.max(1, Math.round(toNum(t.rating, 5)))),
      safeCell(t.comment),
      safeCell(t.productName),
      safeCell(t.date),
      Boolean(t.featured),
      safeCell(t.createdAt || new Date().toISOString()),
    ]);
  }
  sheet.getRange(1, 1, values.length, TESTIMONIAL_HEADERS.length).setValues(values);
  sheet.getRange(1, 1, 1, TESTIMONIAL_HEADERS.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function writeCategories(ss, categories) {
  var sheet = ensureSheet(ss, SHEET_NAMES.CATEGORIES, CATEGORY_HEADERS);
  sheet.clearContents();
  var values = [CATEGORY_HEADERS];
  for (var i = 0; i < categories.length; i++) {
    var c = String(categories[i] || '').trim();
    if (c) values.push([safeCell(c)]);
  }
  sheet.getRange(1, 1, values.length, 1).setValues(values);
  sheet.getRange(1, 1, 1, 1).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function writeSettings(ss, settings) {
  var sheet = ensureSheet(ss, SHEET_NAMES.SETTINGS, SETTINGS_HEADERS);
  sheet.clearContents();
  var values = [SETTINGS_HEADERS];
  var keys = Object.keys(settings || {});
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    var v = settings[k];
    if (k === 'highlights') {
      values.push([k, JSON.stringify(v || [])]);
    } else if (typeof v === 'boolean') {
      values.push([k, v]);
    } else {
      values.push([k, safeCell(v)]);
    }
  }
  sheet.getRange(1, 1, values.length, 2).setValues(values);
  sheet.getRange(1, 1, 1, 2).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function verifySecret(incomingSecret) {
  var configured = PropertiesService.getScriptProperties().getProperty('ADMIN_SECRET');
  if (!configured || String(configured).trim() === '') {
    return true;
  }
  return String(incomingSecret || '').trim() === String(configured).trim();
}

function readAllData(ss) {
  return {
    ok: true,
    products: readProducts(ss),
    testimonials: readTestimonials(ss),
    categories: readCategories(ss),
    settings: readSettings(ss),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Endpoint GET publik: dipanggil untuk menampilkan data Toko Oren secara realtime
 */
function doGet() {
  try {
    var ss = initAllSheets();
    return jsonResponse(readAllData(ss));
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

/**
 * Endpoint POST admin: simpan seluruh perubahan dari Dasbor Admin ke Spreadsheet
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    if (!verifySecret(body.secret)) {
      return jsonResponse({ ok: false, error: 'ADMIN_SECRET tidak cocok dengan Script Properties.' });
    }

    var ss = initAllSheets();
    var action = String(body.action || '');
    var payload = body.payload || {};

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        productsCount: readProducts(ss).length,
        testimonialsCount: readTestimonials(ss).length,
        updatedAt: new Date().toISOString(),
      });
    }

    if (action === 'sync_all') {
      if (Array.isArray(payload.products)) writeProducts(ss, payload.products);
      if (Array.isArray(payload.testimonials)) writeTestimonials(ss, payload.testimonials);
      if (Array.isArray(payload.categories)) writeCategories(ss, payload.categories);
      if (payload.settings && typeof payload.settings === 'object') writeSettings(ss, payload.settings);
      return jsonResponse(readAllData(ss));
    }

    if (action === 'replace_products' && Array.isArray(payload.products)) {
      writeProducts(ss, payload.products);
      if (Array.isArray(payload.categories)) writeCategories(ss, payload.categories);
      return jsonResponse(readAllData(ss));
    }

    if (action === 'replace_testimonials' && Array.isArray(payload.testimonials)) {
      writeTestimonials(ss, payload.testimonials);
      return jsonResponse(readAllData(ss));
    }

    if (action === 'replace_categories' && Array.isArray(payload.categories)) {
      writeCategories(ss, payload.categories);
      return jsonResponse(readAllData(ss));
    }

    if (action === 'replace_settings' && payload.settings && typeof payload.settings === 'object') {
      writeSettings(ss, payload.settings);
      return jsonResponse(readAllData(ss));
    }

    return jsonResponse({ ok: false, error: 'Aksi tidak dikenali: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}
