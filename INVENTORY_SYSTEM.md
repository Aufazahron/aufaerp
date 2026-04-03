# 📦 AufaERP — Inventory & Receiving System

> **Stack:** Laravel 13 · React 19 · Inertia.js · MySQL · TailwindCSS v4 · Radix UI

---

## 📋 Daftar Isi

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Struktur Database](#struktur-database)
4. [Modul & Fitur](#modul--fitur)
5. [Struktur File](#struktur-file)
6. [Format Kode Otomatis](#format-kode-otomatis)
7. [Business Logic](#business-logic)
8. [URL & Navigasi](#url--navigasi)
9. [Cara Menjalankan](#cara-menjalankan)

---

## Overview

Sistem Inventory & Receiving yang mendukung **full traceability** setiap item dari:
- **Vendor** (proses receiving / penerimaan barang)
- **Identitas Internal** (Internal SN & Barcode yang di-generate otomatis)
- **Lokasi** (pergerakan antar gudang / produksi / scrap)
- **Riwayat Lengkap** (audit trail setiap pergerakan)

Mendukung dua jenis item:
- **Serialized** — setiap unit punya SN & barcode unik
- **Batch** — dilacak per jumlah (qty), satu barcode per batch

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| Backend Framework | Laravel 13 |
| Frontend Framework | React 19 |
| SPA Bridge | Inertia.js v2 |
| Database | MySQL |
| Styling | TailwindCSS v4 |
| Component Library | Radix UI + shadcn-style |
| Icons | Lucide React |
| HTTP Client (FE) | Axios |
| Type System | TypeScript 5 |
| Build Tool | Vite 8 |
| Route Typing | Laravel Wayfinder |

---

## Struktur Database

### ERD Ringkas

```
vendors ──< receivings ──< receiving_items ──< receiving_serials
                                          └──< inventory_batches

items >── item_categories
items >── uoms
items ──< receiving_items
items ──< item_stocks >── locations
items ──< stock_movements

locations ──< receiving_serials (location_id)
locations ──< inventory_batches (location_id)
locations ──< stock_movements (from_location_id, to_location_id)
```

---

### Tabel: `vendors`

Menyimpan data master vendor/supplier.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| code | VARCHAR(20) UNIQUE | e.g. `VND-001` |
| name | VARCHAR(255) | Nama vendor |
| contact_person | VARCHAR(255) NULL | |
| email | VARCHAR(255) NULL | |
| phone | VARCHAR(30) NULL | |
| address | TEXT NULL | |
| is_active | BOOLEAN | Default: true |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

### Tabel: `item_categories`

Kategori item untuk prefix kode SN.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| code | VARCHAR(10) UNIQUE | e.g. `MCU`, `SEN`, `CBL` |
| name | VARCHAR(255) | e.g. Microcontroller |
| description | VARCHAR(255) NULL | |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

### Tabel: `uoms`

Unit of Measure (satuan).

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| name | VARCHAR(50) | e.g. Piece, Meter |
| symbol | VARCHAR(10) | e.g. pcs, m, kg |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

### Tabel: `locations`

Lokasi penyimpanan / pergerakan item.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| name | VARCHAR(255) | e.g. Warehouse A |
| type | ENUM | `warehouse`, `manufacturing`, `scrap`, `customer` |
| description | TEXT NULL | |
| is_active | BOOLEAN | Default: true |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

### Tabel: `items`

Master item / part catalog.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| item_category_id | FK → item_categories | |
| uom_id | FK → uoms | |
| part_name | VARCHAR(255) | e.g. ESP32-WROOM-32E |
| part_number | VARCHAR(30) UNIQUE | Format: `[CAT]-[FAM]-[NNNN]` |
| is_serialized | BOOLEAN | true = serial, false = batch |
| description | TEXT NULL | |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

### Tabel: `receivings`

Header penerimaan barang (1 receiving = 1 vendor invoice).

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| receiving_number | VARCHAR(30) UNIQUE | Format: `GR-YYYYMM-NNNN` |
| vendor_id | FK → vendors | |
| invoice_number | VARCHAR(100) NULL | Nomor invoice vendor |
| received_date | DATE | |
| status | ENUM | `draft`, `confirmed`, `cancelled` |
| notes | TEXT NULL | |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

### Tabel: `receiving_items`

Line item per receiving (1 receiving bisa banyak item).

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| receiving_id | FK → receivings | CASCADE DELETE |
| item_id | FK → items | |
| qty | INT UNSIGNED | Jumlah yang diterima |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

### Tabel: `receiving_serials`

Serial number untuk item serialized. 1 row = 1 unit fisik.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| receiving_item_id | FK → receiving_items | CASCADE DELETE |
| item_id | FK → items | |
| internal_sn | VARCHAR(50) UNIQUE | Auto-gen: `[CAT]-[YYYYMM]-[NNNN]` |
| external_sn | VARCHAR(100) NULL | SN dari vendor (opsional) |
| barcode | VARCHAR(50) UNIQUE | Auto-gen: `BC-[YmdHis]-[NNNN]` |
| location_id | FK → locations NULL | Lokasi saat ini |
| status | ENUM | `available`, `used`, `scrap` |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

### Tabel: `inventory_batches`

Batch untuk item non-serialized. 1 row = 1 batch dengan qty.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| receiving_item_id | FK → receiving_items | CASCADE DELETE |
| item_id | FK → items | |
| internal_sn | VARCHAR(50) UNIQUE | Auto-gen: `BCH-[YYYYMM]-[NNNN]` |
| barcode | VARCHAR(50) UNIQUE | Auto-gen: `BC-[YmdHis]-[NNNN]` |
| location_id | FK → locations NULL | Lokasi saat ini |
| qty_initial | INT UNSIGNED | Qty awal saat diterima |
| qty_available | INT UNSIGNED | Qty tersisa |
| status | ENUM | `available`, `depleted`, `scrap` |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

### Tabel: `item_stocks`

Agregat stok per item per lokasi (denormalized untuk performa query).

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| item_id | FK → items | CASCADE DELETE |
| location_id | FK → locations | CASCADE DELETE |
| qty | INT UNSIGNED | Total qty tersedia |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

> **Constraint:** UNIQUE(`item_id`, `location_id`)

---

### Tabel: `stock_movements`

Immutable audit log setiap pergerakan item. Tidak pernah diedit/dihapus.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| item_id | FK → items | |
| source_type | ENUM | `serial` atau `batch` |
| source_id | BIGINT | ID dari `receiving_serials` atau `inventory_batches` |
| from_location_id | FK → locations NULL | Lokasi asal (null = masuk dari vendor) |
| to_location_id | FK → locations NULL | Lokasi tujuan |
| qty | INT UNSIGNED | Default 1 untuk serial |
| movement_type | ENUM | `receiving`, `transfer`, `usage`, `scrap` |
| reference_type | VARCHAR NULL | e.g. `App\Models\Receiving` |
| reference_id | BIGINT NULL | ID referensi dokumen |
| notes | TEXT NULL | |
| created_by | FK → users NULL | User yang melakukan movement |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

## Modul & Fitur

### 1. 📊 Inventory Dashboard (`/inventory`)

**Controller:** `Inventory\DashboardController`

**Menampilkan:**
- KPI Cards: Total Items, Total GR, Draft GR, Movements Today, Active Batches, Available Serials
- Recent Receivings (5 terakhir) dengan status badge
- Recent Movements (10 terakhir) dengan from→to location
- Low Stock Alert: item dengan qty ≤ 5 di semua lokasi

---

### 2. 📦 Item Master (`/inventory/items`)

**Controller:** `Inventory\ItemController`

| Aksi | Method | URL |
|---|---|---|
| List | GET | `/inventory/items` |
| Create Form | GET | `/inventory/items/create` |
| Store | POST | `/inventory/items` |
| Edit Form | GET | `/inventory/items/{id}/edit` |
| Update | PUT | `/inventory/items/{id}` |
| Delete | DELETE | `/inventory/items/{id}` |

**Fitur:**
- Search by part name / part number
- Filter by kategori
- Filter by tipe (serialized / batch)
- Validasi format part number regex: `^[A-Z0-9]+-[A-Z0-9]+-\d{4}$`
- Tidak bisa hapus item yang sudah punya riwayat receiving

---

### 3. 🚚 Receiving / Penerimaan Barang (`/inventory/receiving`)

**Controller:** `Inventory\ReceivingController`

| Aksi | Method | URL |
|---|---|---|
| List | GET | `/inventory/receiving` |
| Create Form | GET | `/inventory/receiving/create` |
| Store (Draft) | POST | `/inventory/receiving` |
| Detail | GET | `/inventory/receiving/{id}` |
| Confirm | POST | `/inventory/receiving/{id}/confirm` |

**Flow:**
1. User buat receiving → status `draft`
2. Pilih vendor, masukkan nomor invoice & tanggal
3. Tambah item line (bisa banyak)
4. Untuk item **serialized**: sistem auto-generate internal SN & barcode per unit, user bisa input external SN
5. Untuk item **batch**: sistem auto-create 1 batch dengan total qty
6. User klik **Confirm & Post to Stock** → status `confirmed`
7. Sistem auto-push ke lokasi warehouse default + catat `stock_movements` (type: receiving)

---

### 4. 🔍 Scan Page (`/inventory/scan`)

**Controller:** `Inventory\ScanController`

| Aksi | Method | URL |
|---|---|---|
| Scan Page | GET | `/inventory/scan` |
| Lookup | POST | `/inventory/scan/lookup` |

**Flow:**
1. Input field auto-focus saat halaman dibuka (siap scan)
2. User scan/ketik barcode → tekan Enter
3. Sistem cek di `receiving_serials` → kalau tidak ada, cek `inventory_batches`
4. Response JSON menampilkan:
   - Tipe (serial / batch)
   - Part name, part number, kategori, UoM
   - Internal SN, External SN (jika ada)
   - Status & lokasi saat ini
   - Info Receiving: GR number, tanggal, vendor, invoice
   - Qty tersisa (khusus batch)

---

### 5. 🔄 Stock Movements (`/inventory/movements`)

**Controller:** `Inventory\MovementController`

| Aksi | Method | URL |
|---|---|---|
| List | GET | `/inventory/movements` |
| Record Movement | POST | `/inventory/movements` |

**Tipe Movement:**
| Tipe | Keterangan | Efek pada Serial | Efek pada Batch |
|---|---|---|---|
| `transfer` | Pindah lokasi | Update `location_id` | Update `location_id`, kurangi & tambah `item_stocks` |
| `usage` | Digunakan/terpakai | Status → `used` | Kurangi `qty_available` |
| `scrap` | Dibuang/cacat | Status → `scrap` | Status → `scrap`, kurangi qty |

**Flow:**
1. User scan barcode di form movement
2. Sistem preview item (nama, tipe, qty tersedia)
3. User pilih tipe movement & lokasi tujuan
4. Untuk batch: user input qty yang akan dipindah
5. Submit → sistem update status/lokasi + catat `stock_movements` + update `item_stocks`

---

### 6. 🔎 Traceability (`/inventory/traceability`)

**Controller:** `Inventory\TraceabilityController`

| Aksi | Method | URL |
|---|---|---|
| Traceability Page | GET | `/inventory/traceability` |
| Lookup | GET | `/inventory/traceability/lookup?query=...` |

**Cara lookup:**
- Input barcode (format `BC-...`) **atau** internal SN (format `MCU-202604-0001`)
- Sistem cari di `receiving_serials` dan `inventory_batches`

**Menampilkan:**
- Info item lengkap (part name, part number, kategori, UoM)
- Detail barcode, internal SN, external SN
- Info receiving asal (GR number, vendor, tanggal, invoice)
- Qty initial & available (batch)
- **Timeline semua movement** dari awal hingga sekarang (visual timeline dengan icon per tipe)

---

### 7. 🏭 Vendors (`/inventory/vendors`)

**Controller:** `Inventory\VendorController`

- CRUD inline (form muncul di dalam halaman, tidak redirect)
- Tidak bisa hapus vendor yang punya receiving

---

### 8. 📍 Locations (`/inventory/locations`)

**Controller:** `Inventory\LocationController`

- CRUD inline (form muncul di baris tabel)
- Tipe: `warehouse`, `manufacturing`, `scrap`, `customer`
- Tidak bisa hapus lokasi yang masih ada stok aktif

---

## Struktur File

```
aufaerp/
├── app/
│   ├── Http/
│   │   └── Controllers/
│   │       └── Inventory/
│   │           ├── DashboardController.php
│   │           ├── ItemController.php
│   │           ├── ItemCategoryController.php
│   │           ├── VendorController.php
│   │           ├── LocationController.php
│   │           ├── ReceivingController.php
│   │           ├── ScanController.php
│   │           ├── MovementController.php
│   │           └── TraceabilityController.php
│   └── Models/
│       ├── Vendor.php
│       ├── ItemCategory.php
│       ├── Uom.php
│       ├── Location.php
│       ├── Item.php
│       ├── Receiving.php
│       ├── ReceivingItem.php
│       ├── ReceivingSerial.php
│       ├── InventoryBatch.php
│       ├── ItemStock.php
│       └── StockMovement.php
│
├── database/
│   ├── migrations/
│   │   └── 2026_04_01_000001_create_inventory_tables.php
│   └── seeders/
│       ├── DatabaseSeeder.php
│       └── InventorySeeder.php
│
├── routes/
│   └── web.php
│
└── resources/js/
    ├── types/
    │   └── inventory.ts          ← TypeScript types semua model
    ├── components/
    │   └── inventory/
    │       ├── StatsCard.tsx     ← KPI card component
    │       ├── StatusBadge.tsx   ← Color-coded status badge
    │       ├── Timeline.tsx      ← Movement history timeline
    │       └── ScanResultCard.tsx ← Scan result display card
    └── pages/
        └── inventory/
            ├── dashboard.tsx
            ├── vendors/
            │   └── index.tsx
            ├── items/
            │   ├── index.tsx
            │   ├── create.tsx
            │   └── edit.tsx
            ├── receiving/
            │   ├── index.tsx
            │   ├── create.tsx
            │   └── show.tsx
            ├── scan/
            │   └── index.tsx
            ├── movement/
            │   └── index.tsx
            ├── traceability/
            │   └── index.tsx
            └── locations/
                └── index.tsx
```

---

## Format Kode Otomatis

### Receiving Number
```
GR-[YYYYMM]-[NNNN]
Contoh: GR-202604-0001
```
Auto-increment per bulan. Reset di bulan baru.

---

### Internal SN — Serialized Item
```
[CATCODE]-[YYYYMM]-[NNNN]
Contoh: MCU-202604-0001
```
- `CATCODE` = kode kategori item (e.g. MCU, SEN, CBL)
- Auto-increment per bulan per kategori

---

### Internal SN — Batch Item
```
BCH-[YYYYMM]-[NNNN]
Contoh: BCH-202604-0001
```
Auto-increment per bulan.

---

### Barcode
```
BC-[YmdHis]-[RAND4]
Contoh: BC-20260401153045-2847
```
- Unique across both `receiving_serials` AND `inventory_batches`
- Timestamp + random 4 digit untuk collision avoidance

---

### Part Number (Input Manual)
```
[CAT]-[FAM]-[NNNN]
Contoh: MCU-ESP-0001
```
Divalidasi dengan regex: `^[A-Z0-9]+-[A-Z0-9]+-\d{4}$`

---

## Business Logic

### Receiving Flow (Detail)

```
User buat Receiving (Draft)
  │
  ├── Untuk setiap line item:
  │     ├── [Serialized] → Generate N records receiving_serials
  │     │     • internal_sn = auto-generate
  │     │     • barcode = auto-generate
  │     │     • status = 'available'
  │     │     • location_id = null (belum di-confirm)
  │     │
  │     └── [Batch] → Generate 1 record inventory_batches
  │           • internal_sn = auto-generate
  │           • barcode = auto-generate
  │           • qty_initial = qty yang diinput
  │           • qty_available = qty_initial
  │
User klik Confirm
  │
  ├── receiving.status → 'confirmed'
  ├── Ambil lokasi warehouse default (type='warehouse', is_active=true)
  └── Untuk setiap serial/batch:
        ├── Update location_id → warehouse default
        ├── Tambah item_stocks (item_id, location_id, qty)
        └── Catat stock_movements (type='receiving')
```

---

### Stock Movement Flow

```
User scan barcode → preview item
User pilih: movement_type + to_location
  │
  ├── [Serial]
  │     ├── transfer → update location_id, update item_stocks (remove + add)
  │     ├── usage    → status='used', update item_stocks (remove)
  │     └── scrap    → status='scrap', update item_stocks (remove)
  │
  └── [Batch]
        ├── transfer → update location_id, update qty_available, update item_stocks
        ├── usage    → kurangi qty_available, update item_stocks (remove)
        └── scrap    → kurangi qty_available, status='scrap' jika habis
  │
  └── Selalu: catat stock_movements record (immutable)
```

---

## URL & Navigasi

### Sidebar Navigation

```
├── Dashboard (/)
│
├── [INVENTORY]
│   ├── Overview      /inventory
│   ├── Items         /inventory/items
│   ├── Receiving     /inventory/receiving
│   ├── Scan          /inventory/scan
│   ├── Movements     /inventory/movements
│   └── Traceability  /inventory/traceability
│
└── [MASTER DATA]
    ├── Vendors       /inventory/vendors
    └── Locations     /inventory/locations
```

### API Endpoints (JSON response)

| Endpoint | Method | Response |
|---|---|---|
| `/inventory/scan/lookup` | POST | ScanResult JSON |
| `/inventory/traceability/lookup` | GET | TraceResult JSON |

---

## Cara Menjalankan

### Prerequisites
- PHP 8.3+
- MySQL running (via Laragon)
- Node.js 20+

### Setup

```bash
# Install dependencies
composer install
npm install

# Setup .env (sudah ada)
# DB: aufaerp, User: root, Pass: (kosong)

# Migrate + Seed
php artisan migrate --force
php artisan db:seed --force

# Dev server (jalankan keduanya)
php artisan serve       # atau pakai Laragon Apache
npm run dev             # Vite hot reload
```

### Akses

| | |
|---|---|
| **URL (Laragon)** | `http://aufaerp.test` |
| **URL (artisan serve)** | `http://localhost:8000` |
| **Email** | `test@example.com` |
| **Password** | `password` |

### Sample Data (dari Seeder)

| Data | Jumlah |
|---|---|
| UoM | 4 (pcs, m, kg, roll) |
| Kategori | 4 (MCU, SEN, CBL, PWR) |
| Lokasi | 5 (2 warehouse, 1 produksi, 1 scrap, 1 customer) |
| Vendor | 2 (Espressif, Bosch) |
| Item | 4 (2 serialized MCU, 1 batch sensor, 1 batch kabel) |
| Receiving | 3 (2 confirmed, 1 draft) |
| Serial Units | 3 ESP32 dengan barcode & SN |
| Batch | 1 batch BME280 sensor (50 pcs) |
| Stock Movements | 4 records |

---

## Rencana Pengembangan

- [ ] Item Category CRUD page (saat ini hanya via seeder)
- [ ] UoM CRUD page
- [ ] Print barcode label (CODE128 rendering)
- [ ] Stock Opname / Physical count module
- [ ] Manufacturing Order (MO) module — konsumsi serial/batch ke produksi
- [ ] Sales Order / Delivery Order integration
- [ ] Role-based access control (admin vs warehouse vs viewer)
- [ ] Notifikasi low stock
- [ ] Export CSV/Excel untuk laporan
