# 🏭 AufaERP — Inventory Management System

> **Stack:** Laravel 13 · React 19 · Inertia.js v2 · MySQL · TailwindCSS v4 · shadcn/ui · TypeScript 5 · Vite 8

AufaERP adalah sistem ERP berbasis web yang fokus pada manajemen inventori end-to-end — mulai dari penerimaan barang (receiving), penelusuran serial/barcode, asset lifecycle, hingga traceability penuh setiap unit fisik.

---

## 📋 Daftar Isi

1. [Tech Stack](#tech-stack)
2. [Arsitektur Sistem](#arsitektur-sistem)
3. [Modul & Fitur](#modul--fitur)
4. [Struktur Database](#struktur-database)
5. [Business Logic & Rules](#business-logic--rules)
6. [Format Kode Otomatis](#format-kode-otomatis)
7. [Struktur File](#struktur-file)
8. [URL & Navigasi](#url--navigasi)
9. [Cara Menjalankan](#cara-menjalankan)
10. [Changelog](#changelog)

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| Backend Framework | Laravel 13 |
| Frontend Framework | React 19 + TypeScript 5 |
| SPA Bridge | Inertia.js v2 |
| Database | MySQL 8 |
| Styling | TailwindCSS v4 |
| Component Library | Radix UI + shadcn-style components |
| Icons | Lucide React |
| HTTP Client (FE) | Axios |
| Build Tool | Vite 8 |
| Route Typing | Laravel Wayfinder |
| Dev Server | Laragon (Windows) |

---

## Arsitektur Sistem

```
Browser (React + Inertia)
        │
        ▼
Laravel Router (web.php)
        │
        ▼
Controllers (Inventory/*)
        │
        ├── Models (Eloquent ORM)
        │       ├── Item, InventorySerial, InventoryBatch
        │       ├── Receiving, ReceivingItem
        │       ├── StockMovement, ItemStock
        │       └── Location, Vendor, AssetLog
        │
        └── DB (MySQL)
```

**Pattern:**
- Inertia `Inertia::render()` → React page component
- Server-side DataTable (JSON endpoint `/*/data`) untuk semua list pages
- Inline editing via Axios PATCH tanpa full page reload
- Strict lifecycle: tidak ada data dibuat sebelum dokumen di-confirm

---

## Modul & Fitur

### 1. 📊 Inventory Overview (`/inventory`)

Dashboard ringkas dengan KPI cards:
- **Total Items** — jumlah item master terdaftar
- **Total Receivings** — seluruh dokumen GR
- **Draft GR** — receiving yang belum dikonfirmasi
- **Movements Today** — pergerakan stok hari ini
- **Active Batches** — batch yang masih tersedia
- **Active Serials** — serial dengan status `in_stock` atau `available`

Menampilkan juga: Recent Receivings, Recent Movements, Low Stock Alert (qty ≤ 5).

---

### 2. 📦 Item Master (`/inventory/items`)

CRUD master item dengan klasifikasi baru:

| Field | Keterangan |
|---|---|
| `type` | `part` \| `product` \| `tool` |
| `is_serialized` | true = tracked per unit (SN), false = tracked per qty (batch) |
| `is_consumable` | true = habis dipakai, false = dikembalikan/reusable |

**Aturan bisnis per tipe:**
- `part` → biasanya `is_consumable = true`
- `product` → biasanya `is_consumable = false`
- `tool` → biasanya `is_consumable = false`, `is_serialized = true`

Filter tersedia: kategori, tipe item. Tampilan badge warna per tipe.

---

### 3. 🚚 Receiving / Penerimaan Barang (`/inventory/receiving`)

**Flow Ketat (Strict Lifecycle):**

```
[1] Buat Receiving → status: draft
         │
         │  ← Assign lokasi target per line item
         │  ← Edit barcode/serial TIDAK ADA di fase ini
         │
[2] Confirm → status: confirmed
         │
         ├── Auto-generate inventory_serials (qty × 1 per unit)
         ├── Auto-generate inventory_batches (1 per line)
         ├── Update item_stocks (agregat per lokasi)
         └── Catat stock_movements (type: receiving)
```

**Aturan STRICT:**
- Serials HANYA dibuat saat `confirm()` — tidak ada lebih awal
- Draft hanya menyimpan `receiving_items` dengan qty & lokasi
- Setelah confirm: user boleh edit `external_sn` & `barcode` per serial (inline edit)

---

### 4. 🔢 Inventory Serials (`/inventory/serials`)

List semua serial number dari semua item yang sudah pernah diterima.

**Kolom utama:**
- Internal SN (auto-generate: `[CAT]-[YYYYMM]-[NNNN]`)
- External SN (opsional, dari vendor)
- Barcode (`BC-[YmdHis]-[NNNN]`)
- Status (lihat tabel status di bawah)
- Lokasi saat ini
- Asal Receiving

**Filter:** Tipe item (part/product/tool), Status

---

### 5. 🔧 Assets (`/inventory/assets`)

Sub-modul khusus untuk item **non-consumable** (tools, equipment). Menampilkan semua serials dengan `is_consumable = false`.

**Aksi yang tersedia per asset:**

| Aksi | Kondisi | Status Baru |
|---|---|---|
| Check Out | `available` | `in_use` |
| Check In | `in_use` | `available` |
| Move | semua | lokasi diperbarui |
| Send to Maintenance | `available` | `maintenance` |
| Repair Done | `maintenance` / `broken` | `available` |

Setiap aksi dicatat ke tabel `asset_logs` (immutable audit trail).

---

### 6. 🏷️ Barcodes (`/inventory/barcodes`)

List gabungan semua barcode dari:
- `inventory_serials` (per unit)
- `inventory_batches` (per batch)

Filter: `serial` / `batch`. Inline edit barcode langsung dari halaman ini.

---

### 7. 📷 Scan (`/inventory/scan`)

Input field auto-focus. Scan barcode → tampil:
- Nama item, part number, kategori, UoM
- Status saat ini & lokasi
- Info receiving asal (GR number, tanggal, vendor, invoice)
- Untuk consumable: qty tersisa
- Untuk asset: aksi cepat (check-out/in)

---

### 8. 🔄 Stock Movements (`/inventory/movements`)

Form untuk mencatat pergerakan stok via barcode scan.

**Tipe Movement:**

| Tipe | Item Consumable | Item Non-Consumable |
|---|---|---|
| `transfer` | Pindah lokasi, `item_stocks` diperbarui | Pindah lokasi, `item_stocks` tidak berubah |
| `usage` | Status → `consumed`, kurangi `item_stocks` | Status → `in_use` |
| `scrap` | Status → `scrapped`, kurangi `item_stocks` | Status → `broken` |

---

### 9. 🔎 Traceability (`/inventory/traceability`)

Cari item via barcode, internal SN, atau external SN.

**Menampilkan:**
- Info item & receiving asal
- **Timeline chronological** semua pergerakan
- Lokasi aktual saat ini (dihitung dari replay movements, bukan field stale)
- Untuk asset: tambah `asset_logs` timeline

---

### 10. 🏭 Vendors & 📍 Locations

CRUD inline (tanpa redirect) untuk master data vendor dan lokasi.

**Location types:** `warehouse`, `manufacturing`, `scrap`, `customer`

---

## Struktur Database

### ERD Ringkas

```
vendors ──< receivings ──< receiving_items ──< inventory_serials
                                           └──< inventory_batches

items >── item_categories
items >── uoms
items ──< receiving_items
items ──< item_stocks >── locations
items ──< stock_movements
items ──< inventory_serials

inventory_serials ──< asset_logs
locations ──< inventory_serials (current_location_id)
locations ──< inventory_batches (location_id)
locations ──< stock_movements (from_location_id, to_location_id)
```

---

### Tabel Utama

#### `items`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| item_category_id | FK | |
| uom_id | FK | |
| part_name | VARCHAR(255) | |
| part_number | VARCHAR(30) UNIQUE | Format: `[CAT]-[FAM]-[NNNN]` |
| **type** | ENUM | `part`, `product`, `tool` *(baru)* |
| is_serialized | BOOLEAN | true = per unit, false = batch |
| **is_consumable** | BOOLEAN | true = habis pakai *(baru)* |
| description | TEXT NULL | |

#### `receiving_items`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| receiving_id | FK | |
| item_id | FK | |
| qty | INT UNSIGNED | |
| location_id | FK NULL | Target lokasi untuk confirm |
| **notes** | TEXT NULL | *(baru)* |

#### `inventory_serials` *(tabel baru, gantikan `receiving_serials`)*
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| item_id | FK | |
| receiving_item_id | FK NULL | |
| internal_sn | VARCHAR(50) UNIQUE | Auto: `[CAT]-[YYYYMM]-[NNNN]` |
| external_sn | VARCHAR(100) NULL | Dari vendor |
| barcode | VARCHAR(100) UNIQUE NULL | |
| current_location_id | FK NULL | Lokasi saat ini |
| status | VARCHAR(20) | Lihat tabel status |
| notes | TEXT NULL | |

**Status inventory_serials:**

| Status | Jenis Item | Keterangan |
|---|---|---|
| `in_stock` | Consumable | Tersedia di gudang |
| `consumed` | Consumable | Sudah digunakan |
| `scrapped` | Consumable | Dibuang |
| `available` | Non-consumable | Siap digunakan |
| `in_use` | Non-consumable | Sedang dipakai |
| `maintenance` | Non-consumable | Dalam perawatan |
| `broken` | Non-consumable | Rusak |

#### `asset_logs` *(tabel baru)*
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| serial_id | FK → inventory_serials | |
| action | ENUM | `check_out`, `check_in`, `move`, `maintenance`, `repair_done`, `scrapped` |
| from_location_id | FK NULL | |
| to_location_id | FK NULL | |
| performed_by | FK → users NULL | |
| reference_type | VARCHAR NULL | |
| reference_id | BIGINT NULL | |
| notes | TEXT NULL | |
| created_at | TIMESTAMP | |

#### `inventory_batches`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | BIGINT PK | |
| receiving_item_id | FK | |
| item_id | FK | |
| internal_sn | VARCHAR(50) UNIQUE | Auto: `BCH-[YYYYMM]-[NNNN]` |
| barcode | VARCHAR(50) UNIQUE | |
| location_id | FK NULL | |
| qty_initial | INT UNSIGNED | |
| qty_available | INT UNSIGNED | |
| status | ENUM | `available`, `depleted`, `scrap` |

---

## Business Logic & Rules

### Serial Lifecycle (STRICT)

```
receiving (draft)
  └── receiving_items [qty, location_id, notes]
          ↓ CONFIRM only ↓
  └── inventory_serials [N records per serialized item]
          │
          ├── consumable path:
          │     in_stock → consumed / scrapped
          │
          └── non-consumable path:
                available → in_use → available (siklus)
                available → maintenance → available
                available → broken
```

> ⚠️ **Aturan:** Serials TIDAK PERNAH dibuat di fase draft. Data hanya terbentuk saat `confirm()`.

### item_stocks — Hanya untuk Consumables

`item_stocks` hanya diperbarui untuk item dengan `is_consumable = true`.
Untuk non-consumable (tools/assets): stok tidak berubah, hanya status & lokasi serial yang berubah.

### Traceability Aktual

Lokasi aktual batch dihitung dengan **replay movements** (bukan `location_id` stale):
```
dist = {}
for movement in chronological_order:
  if receiving:   dist[to_location] += qty
  if transfer:    dist[from] -= qty; dist[to] += qty
  if usage/scrap: dist[from] -= qty
currentLocations = dist.filter(qty > 0)
```

---

## Format Kode Otomatis

| Format | Contoh | Timing |
|---|---|---|
| Receiving Number: `GR-[YYYYMM]-[NNNN]` | `GR-202604-0001` | Saat buat receiving |
| Internal SN Serial: `[CAT]-[YYYYMM]-[NNNN]` | `MCU-202604-0001` | Saat confirm |
| Internal SN Batch: `BCH-[YYYYMM]-[NNNN]` | `BCH-202604-0001` | Saat confirm |
| Barcode: `BC-[YmdHis]-[RAND4]` | `BC-20260401153045-2847` | Saat confirm |
| Part Number: `[CAT]-[FAM]-[NNNN]` | `MCU-ESP-0001` | Input manual, regex-validated |

---

## Struktur File

```
aufaerp/
├── app/
│   ├── Console/Commands/
│   │   └── MigrateSerials.php          ← Artisan: migrate receiving_serials → inventory_serials
│   ├── Http/Controllers/Inventory/
│   │   ├── DashboardController.php
│   │   ├── ItemController.php
│   │   ├── ItemCategoryController.php
│   │   ├── VendorController.php
│   │   ├── LocationController.php
│   │   ├── ReceivingController.php
│   │   ├── SerialController.php         ← BARU
│   │   ├── AssetController.php          ← BARU
│   │   ├── BarcodeController.php
│   │   ├── ScanController.php
│   │   ├── MovementController.php
│   │   ├── StockController.php
│   │   └── TraceabilityController.php
│   └── Models/
│       ├── Vendor.php
│       ├── ItemCategory.php
│       ├── Uom.php
│       ├── Location.php
│       ├── Item.php                     ← +type, +is_consumable
│       ├── Receiving.php
│       ├── ReceivingItem.php            ← +notes, +inventorySerials relation
│       ├── InventorySerial.php          ← BARU (gantikan ReceivingSerial)
│       ├── AssetLog.php                 ← BARU
│       ├── InventoryBatch.php
│       ├── ItemStock.php
│       └── StockMovement.php
│
├── database/
│   ├── migrations/
│   │   ├── ..._create_inventory_tables.php
│   │   ├── 2026_04_02_000001_create_inventory_serials_table.php   ← BARU
│   │   ├── 2026_04_02_000002_create_asset_logs_table.php          ← BARU
│   │   ├── 2026_04_02_000003_add_type_consumable_to_items.php     ← BARU
│   │   ├── 2026_04_02_000013_add_notes_to_receiving_items.php     ← BARU
│   │   └── 2026_04_02_000099_drop_receiving_serials_table.php     ← BARU
│   └── seeders/
│       └── InventorySeeder.php
│
├── routes/web.php                       ← +serials, +assets routes
│
└── resources/js/
    ├── types/inventory.ts               ← +InventorySerial, +AssetLog, +type/is_consumable on Item
    ├── hooks/useServerTable.ts
    ├── components/inventory/
    │   ├── DataTable.tsx
    │   ├── StatusBadge.tsx
    │   ├── StatsCard.tsx
    │   └── Timeline.tsx
    └── pages/inventory/
        ├── dashboard.tsx
        ├── items/
        │   ├── index.tsx                ← +type badge, +consumable chip, +type filter
        │   ├── create.tsx               ← +type selector, +consumable toggle
        │   └── edit.tsx                 ← +type selector, +consumable toggle (BARU)
        ├── receiving/
        │   ├── index.tsx
        │   ├── create.tsx
        │   └── show.tsx                 ← Draft: hanya lokasi; Confirmed: inline edit serials
        ├── serials/
        │   └── index.tsx                ← BARU (DataTable + status/type filter)
        ├── assets/
        │   └── index.tsx                ← BARU (DataTable + action modal)
        ├── barcodes/
        │   └── index.tsx
        ├── stocks/
        │   └── index.tsx
        ├── scan/
        │   └── index.tsx
        ├── movement/
        │   └── index.tsx
        ├── traceability/
        │   └── index.tsx
        ├── locations/
        │   └── index.tsx
        └── vendors/
            └── index.tsx
```

---

## URL & Navigasi

### Sidebar

```
├── [INVENTORY]
│   ├── Overview      /inventory
│   ├── Stock         /inventory/stocks
│   ├── Items         /inventory/items
│   ├── Receiving     /inventory/receiving
│   ├── Serials       /inventory/serials       ← BARU
│   ├── Assets        /inventory/assets        ← BARU
│   ├── Barcodes      /inventory/barcodes
│   ├── Scan          /inventory/scan
│   ├── Movements     /inventory/movements
│   └── Traceability  /inventory/traceability
│
└── [MASTER DATA]
    ├── Vendors       /inventory/vendors
    └── Locations     /inventory/locations
```

### Route Lengkap

| Method | URL | Controller | Keterangan |
|---|---|---|---|
| GET | `/inventory` | DashboardController@index | Overview |
| GET | `/inventory/items` | ItemController@index | List items |
| GET | `/inventory/items/data` | ItemController@data | DataTable JSON |
| GET | `/inventory/items/create` | ItemController@create | |
| POST | `/inventory/items` | ItemController@store | |
| GET | `/inventory/items/{id}/edit` | ItemController@edit | |
| PUT | `/inventory/items/{id}` | ItemController@update | |
| DELETE | `/inventory/items/{id}` | ItemController@destroy | |
| GET | `/inventory/receiving` | ReceivingController@index | |
| GET | `/inventory/receiving/data` | ReceivingController@data | DataTable JSON |
| GET | `/inventory/receiving/create` | ReceivingController@create | |
| POST | `/inventory/receiving` | ReceivingController@store | Buat draft |
| GET | `/inventory/receiving/{id}` | ReceivingController@show | |
| POST | `/inventory/receiving/{id}/confirm` | ReceivingController@confirm | **Generate serials** |
| PATCH | `/inventory/receiving/{id}/serials/{sid}` | ReceivingController@updateSerial | Inline edit |
| PATCH | `/inventory/receiving/{id}/items/{iid}/location` | ReceivingController@updateItemLocation | |
| GET | `/inventory/serials` | SerialController@index | ← BARU |
| GET | `/inventory/serials/data` | SerialController@data | ← BARU |
| PATCH | `/inventory/serials/{id}` | SerialController@update | ← BARU |
| GET | `/inventory/assets` | AssetController@index | ← BARU |
| GET | `/inventory/assets/data` | AssetController@data | ← BARU |
| POST | `/inventory/assets/{id}/checkout` | AssetController@checkout | ← BARU |
| POST | `/inventory/assets/{id}/checkin` | AssetController@checkin | ← BARU |
| PATCH | `/inventory/assets/{id}/move` | AssetController@move | ← BARU |
| POST | `/inventory/assets/{id}/maintenance` | AssetController@maintenance | ← BARU |
| POST | `/inventory/assets/{id}/repair-done` | AssetController@repairDone | ← BARU |
| GET | `/inventory/barcodes` | BarcodeController@index | |
| GET | `/inventory/barcodes/data` | BarcodeController@data | DataTable JSON |
| PUT | `/inventory/barcodes/{type}/{id}` | BarcodeController@update | |
| GET | `/inventory/scan` | ScanController@index | |
| POST | `/inventory/scan/lookup` | ScanController@lookup | |
| GET | `/inventory/movements` | MovementController@index | |
| POST | `/inventory/movements` | MovementController@store | |
| GET | `/inventory/traceability` | TraceabilityController@index | |
| GET | `/inventory/traceability/lookup` | TraceabilityController@lookup | |
| GET | `/inventory/stocks` | StockController@index | |
| GET | `/inventory/stocks/data` | StockController@data | |
| GET | `/inventory/stocks/{item}` | StockController@show | Per-item units |

---

## Cara Menjalankan

### Prerequisites
- PHP 8.3+
- MySQL (via Laragon)
- Node.js 20+
- Composer

### Setup Awal

```bash
# Install dependencies
composer install
npm install

# Copy env
cp .env.example .env
php artisan key:generate

# Migrate + seed
php artisan migrate
php artisan db:seed
```

### Jalankan Dev Server

```bash
# Terminal 1 — Vite HMR
npm run dev

# Terminal 2 — Laravel (opsional jika pakai Laragon)
php artisan serve
```

### Akses

| | |
|---|---|
| **URL (Laragon)** | `http://aufaerp.test` |
| **URL (artisan serve)** | `http://localhost:8000` |
| **Email** | `test@example.com` |
| **Password** | `password` |

---

## Changelog

### v2.0 — Unified Inventory Lifecycle (April 2026)

**Breaking Changes:**
- Tabel `receiving_serials` **dihapus** dan digantikan oleh `inventory_serials`
- Field `location_id` pada serial digantikan menjadi `current_location_id`
- Status serial berubah: `available/used/scrap` → set status baru (lihat tabel status)

**Fitur Baru:**
- ✅ **Item types:** field `type` (`part`/`product`/`tool`) & `is_consumable` pada tabel `items`
- ✅ **Strict Serial Lifecycle:** serials hanya dibuat saat receiving di-*confirm*, tidak saat draft
- ✅ **Inventory Serials page** (`/inventory/serials`) — list & filter semua SN
- ✅ **Assets page** (`/inventory/assets`) — lifecycle management non-consumable items
- ✅ **Asset Logs** — audit trail check-out/in, move, maintenance, repair
- ✅ **Field `notes`** ditambahkan ke `receiving_items`
- ✅ **Post-confirm inline editing** — edit `external_sn` & `barcode` per serial setelah receiving dikonfirmasi
- ✅ **Movement logic** diperbarui: `item_stocks` hanya berubah untuk consumable items
- ✅ **Traceability** diperbarui untuk membaca dari `inventory_serials` + `asset_logs`
- ✅ **Barcodes, Scan, Dashboard** diperbarui dari `ReceivingSerial` → `InventorySerial`
- ✅ **Sidebar** ditambah: Serials, Assets

**Artisan Commands:**
```bash
# Migrasi data legacy receiving_serials → inventory_serials
php artisan inventory:migrate-serials --dry-run   # preview dulu
php artisan inventory:migrate-serials              # jalankan
```

---

### v1.0 — Initial Release (Maret 2026)

- Receiving flow (draft → confirm)
- Serialized & batch tracking
- Barcode scan & movement recording
- Traceability timeline
- Vendor & Location CRUD
- Role-based access (admin / viewer)
