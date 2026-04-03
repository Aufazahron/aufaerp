<?php

namespace App\Console\Commands;

use App\Models\InventorySerial;
use App\Models\Item;
use App\Models\ReceivingSerial;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class MigrateSerials extends Command
{
    protected $signature   = 'inventory:migrate-serials {--dry-run : Preview without writing}';
    protected $description = 'Migrate legacy receiving_serials → inventory_serials';

    public function handle(): int
    {
        if (!Schema::hasTable('receiving_serials')) {
            $this->error('Table receiving_serials does not exist — nothing to migrate.');
            return 1;
        }

        $rows  = DB::table('receiving_serials')->get();
        $total = $rows->count();

        if ($total === 0) {
            $this->info('No records found in receiving_serials.');
            return 0;
        }

        $this->info("Found {$total} records to migrate.");
        $dryRun  = $this->option('dry-run');
        $success = 0;
        $skipped = 0;

        $items = Item::all()->keyBy('id');

        DB::transaction(function () use ($rows, $items, $dryRun, &$success, &$skipped) {
            foreach ($rows as $row) {
                /** @var Item|null $item */
                $item = $items->get($row->item_id);

                // Map old status → new status
                $newStatus = $this->mapStatus($row->status, $item?->is_consumable ?? true);

                if ($dryRun) {
                    $this->line("  [{$row->internal_sn}] {$row->status} → {$newStatus}");
                    $success++;
                    continue;
                }

                // Skip if already migrated (idempotent)
                if (InventorySerial::where('internal_sn', $row->internal_sn)->exists()) {
                    $this->warn("  Skipping {$row->internal_sn} (already exists).");
                    $skipped++;
                    continue;
                }

                InventorySerial::create([
                    'item_id'             => $row->item_id,
                    'receiving_item_id'   => $row->receiving_item_id,
                    'internal_sn'         => $row->internal_sn,
                    'external_sn'         => $row->external_sn,
                    'barcode'             => $row->barcode,
                    'current_location_id' => $row->location_id,
                    'status'              => $newStatus,
                ]);

                $success++;
            }
        });

        if ($dryRun) {
            $this->warn('DRY RUN — no data was written.');
        } else {
            $this->info("✓ Migrated: {$success} | Skipped: {$skipped}");
            $this->line('');
            $this->warn('After verifying data, run the following to remove the legacy table:');
            $this->line('  php artisan migrate --path=database/migrations/2026_04_02_000099_drop_receiving_serials_table.php');
        }

        return 0;
    }

    private function mapStatus(string $oldStatus, bool $isConsumable): string
    {
        if ($isConsumable) {
            return match ($oldStatus) {
                'available' => 'in_stock',
                'used'      => 'consumed',
                'scrap'     => 'scrapped',
                default     => 'in_stock',
            };
        }

        return match ($oldStatus) {
            'available' => 'available',
            'used'      => 'in_use',
            'scrap'     => 'broken',
            default     => 'available',
        };
    }
}
