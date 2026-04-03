<?php

namespace Database\Seeders;

use App\Models\InventoryBatch;
use App\Models\Item;
use App\Models\ItemCategory;
use App\Models\ItemStock;
use App\Models\Location;
use App\Models\Receiving;
use App\Models\ReceivingItem;
use App\Models\ReceivingSerial;
use App\Models\StockMovement;
use App\Models\Uom;
use App\Models\Vendor;
use Illuminate\Database\Seeder;

class InventorySeeder extends Seeder
{
    public function run(): void
    {
        // UoMs
        $pcs = Uom::create(['name' => 'Piece', 'symbol' => 'pcs']);
        $mtr = Uom::create(['name' => 'Meter', 'symbol' => 'm']);
        $kg  = Uom::create(['name' => 'Kilogram', 'symbol' => 'kg']);
        $rol = Uom::create(['name' => 'Roll', 'symbol' => 'roll']);

        // Item Categories
        $catMcu = ItemCategory::create(['code' => 'MCU', 'name' => 'Microcontroller', 'description' => 'Microcontroller units']);
        $catSen = ItemCategory::create(['code' => 'SEN', 'name' => 'Sensor', 'description' => 'Electronic sensors']);
        $catCbl = ItemCategory::create(['code' => 'CBL', 'name' => 'Cable', 'description' => 'Cables and wires']);
        $catPwr = ItemCategory::create(['code' => 'PWR', 'name' => 'Power', 'description' => 'Power components']);

        // Locations
        $wh1  = Location::create(['name' => 'Warehouse A', 'type' => 'warehouse', 'description' => 'Main receiving warehouse']);
        $wh2  = Location::create(['name' => 'Warehouse B', 'type' => 'warehouse']);
        $mfg  = Location::create(['name' => 'Production Floor', 'type' => 'manufacturing']);
        $scr  = Location::create(['name' => 'Scrap Zone', 'type' => 'scrap']);
        $cust = Location::create(['name' => 'Customer Deliveries', 'type' => 'customer']);

        // Vendors
        $v1 = Vendor::create([
            'code'           => 'VND-001',
            'name'           => 'Espressif Systems',
            'contact_person' => 'Ahmad Reza',
            'email'          => 'sales@espressif.com',
            'phone'          => '+62-21-12345678',
            'address'        => 'Shanghai, China',
        ]);
        $v2 = Vendor::create([
            'code'           => 'VND-002',
            'name'           => 'Bosch Sensortec',
            'contact_person' => 'Dian Sari',
            'email'          => 'order@bosch.com',
            'phone'          => '+62-21-87654321',
            'address'        => 'Reutlingen, Germany',
        ]);

        // Items (mix of serialized and batch)
        $itemEsp32 = Item::create([
            'item_category_id' => $catMcu->id,
            'uom_id'           => $pcs->id,
            'part_name'        => 'ESP32-WROOM-32E',
            'part_number'      => 'MCU-ESP-0001',
            'is_serialized'    => true,
            'description'      => 'Dual-core WiFi+BT microcontroller',
        ]);
        $itemRp2040 = Item::create([
            'item_category_id' => $catMcu->id,
            'uom_id'           => $pcs->id,
            'part_name'        => 'Raspberry Pi Pico',
            'part_number'      => 'MCU-RPi-0001',
            'is_serialized'    => true,
            'description'      => 'RP2040-based dev board',
        ]);
        $itemBme280 = Item::create([
            'item_category_id' => $catSen->id,
            'uom_id'           => $pcs->id,
            'part_name'        => 'BME280 Temp/Humidity Sensor',
            'part_number'      => 'SEN-BME-0001',
            'is_serialized'    => false,
            'description'      => 'Combined temperature, humidity, pressure sensor',
        ]);
        $itemCable = Item::create([
            'item_category_id' => $catCbl->id,
            'uom_id'           => $mtr->id,
            'part_name'        => 'USB-C Cable 1m',
            'part_number'      => 'CBL-USC-0001',
            'is_serialized'    => false,
            'description'      => 'USB Type-C cable, 1 meter',
        ]);

        // ── Receiving 1: Espressif (serialized) ─────────────────────────
        $rcv1 = Receiving::create([
            'receiving_number' => 'GR-202604-0001',
            'vendor_id'        => $v1->id,
            'invoice_number'   => 'INV-ESP-2026-001',
            'received_date'    => now()->subDays(5)->toDateString(),
            'status'           => 'confirmed',
        ]);

        $ri1 = ReceivingItem::create([
            'receiving_id' => $rcv1->id,
            'item_id'      => $itemEsp32->id,
            'qty'          => 3,
        ]);

        $serials = [];
        for ($i = 1; $i <= 3; $i++) {
            $sn = ReceivingSerial::generateInternalSn($catMcu->code);
            $bc = ReceivingSerial::generateBarcode();
            $s  = ReceivingSerial::create([
                'receiving_item_id' => $ri1->id,
                'item_id'           => $itemEsp32->id,
                'internal_sn'       => $sn,
                'external_sn'       => 'ESP-EXT-' . str_pad($i, 4, '0', STR_PAD_LEFT),
                'barcode'           => $bc,
                'location_id'       => $wh1->id,
                'status'            => 'available',
            ]);
            $serials[] = $s;

            StockMovement::create([
                'item_id'          => $itemEsp32->id,
                'source_type'      => 'serial',
                'source_id'        => $s->id,
                'from_location_id' => null,
                'to_location_id'   => $wh1->id,
                'qty'              => 1,
                'movement_type'    => 'receiving',
                'reference_type'   => Receiving::class,
                'reference_id'     => $rcv1->id,
                'created_by'       => 1,
            ]);
        }
        ItemStock::addQty($itemEsp32->id, $wh1->id, 3);

        // ── Receiving 2: Bosch (batch items) ────────────────────────────
        $rcv2 = Receiving::create([
            'receiving_number' => 'GR-202604-0002',
            'vendor_id'        => $v2->id,
            'invoice_number'   => 'INV-BOSCH-2026-042',
            'received_date'    => now()->subDays(2)->toDateString(),
            'status'           => 'confirmed',
        ]);

        $ri2 = ReceivingItem::create([
            'receiving_id' => $rcv2->id,
            'item_id'      => $itemBme280->id,
            'qty'          => 50,
        ]);

        $batchSn = InventoryBatch::generateInternalSn();
        $batchBc = InventoryBatch::generateBarcode();
        $batch   = InventoryBatch::create([
            'receiving_item_id' => $ri2->id,
            'item_id'           => $itemBme280->id,
            'internal_sn'       => $batchSn,
            'barcode'           => $batchBc,
            'location_id'       => $wh1->id,
            'qty_initial'       => 50,
            'qty_available'     => 50,
            'status'            => 'available',
        ]);
        StockMovement::create([
            'item_id'          => $itemBme280->id,
            'source_type'      => 'batch',
            'source_id'        => $batch->id,
            'from_location_id' => null,
            'to_location_id'   => $wh1->id,
            'qty'              => 50,
            'movement_type'    => 'receiving',
            'reference_type'   => Receiving::class,
            'reference_id'     => $rcv2->id,
            'created_by'       => 1,
        ]);
        ItemStock::addQty($itemBme280->id, $wh1->id, 50);

        // Draft receiving (not yet confirmed)
        Receiving::create([
            'receiving_number' => 'GR-202604-0003',
            'vendor_id'        => $v1->id,
            'invoice_number'   => 'INV-ESP-2026-002',
            'received_date'    => now()->toDateString(),
            'status'           => 'draft',
        ]);
    }
}
