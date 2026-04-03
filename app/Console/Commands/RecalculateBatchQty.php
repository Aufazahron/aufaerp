<?php

namespace App\Console\Commands;

use App\Models\InventoryBatch;
use App\Models\ItemStock;
use App\Models\StockMovement;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class RecalculateBatchQty extends Command
{
    protected $signature   = 'inventory:recalculate-batch-qty {--dry-run : Preview changes without saving}';
    protected $description = 'Recalculate inventory_batches.qty_available based on actual usage/scrap movements';

    public function handle(): int
    {
        $dryRun  = $this->option('dry-run');
        $batches = InventoryBatch::all();

        if ($batches->isEmpty()) {
            $this->info('No batches found.');
            return 0;
        }

        $fixed = 0;

        $this->info('Recalculating batch quantities...');
        $this->newLine();

        foreach ($batches as $batch) {
            /*
             * qty_available = qty_initial − total consumed (usage + scrap)
             * Transfer movements do NOT reduce available quantity.
             */
            $consumed = StockMovement::where('source_type', 'batch')
                ->where('source_id', $batch->id)
                ->whereIn('movement_type', ['usage', 'scrap'])
                ->sum('qty');

            $correctQty    = max(0, $batch->qty_initial - $consumed);
            $correctStatus = match (true) {
                $correctQty <= 0 => 'depleted',
                default          => 'available',
            };

            if ($batch->qty_available !== $correctQty || $batch->status !== $correctStatus) {
                $this->line(sprintf(
                    '  [%s] %s | qty_available: %d → %d | status: %s → %s',
                    $batch->internal_sn,
                    $batch->item?->part_name ?? 'N/A',
                    $batch->qty_available,
                    $correctQty,
                    $batch->status,
                    $correctStatus,
                ));

                if (! $dryRun) {
                    $batch->update([
                        'qty_available' => $correctQty,
                        'status'        => $correctStatus,
                    ]);
                }

                $fixed++;
            }
        }

        $this->newLine();

        if ($dryRun) {
            $this->warn("DRY RUN — {$fixed} batch(es) would be fixed. Run without --dry-run to apply.");
        } else {
            $this->info("✓ Fixed {$fixed} batch(es).");
        }

        /*
         * Optionally recalculate item_stocks from scratch.
         * item_stocks should already be correct (transfer logic was right),
         * but this ensures consistency after any manual DB edits.
         */
        if (! $dryRun && $this->confirm('Also rebuild item_stocks from movement history?', false)) {
            $this->rebuildItemStocks();
        }

        return 0;
    }

    private function rebuildItemStocks(): void
    {
        $this->info('Rebuilding item_stocks...');

        DB::transaction(function () {
            // Clear all stock records
            ItemStock::truncate();

            // Replay receiving movements (these add to stock)
            $receivings = StockMovement::where('movement_type', 'receiving')
                ->whereNotNull('to_location_id')
                ->get();

            foreach ($receivings as $mv) {
                ItemStock::addQty($mv->item_id, $mv->to_location_id, $mv->qty);
            }

            // Replay transfer movements (remove from source, add to destination)
            $transfers = StockMovement::where('movement_type', 'transfer')
                ->orderBy('created_at')
                ->get();

            foreach ($transfers as $mv) {
                if ($mv->from_location_id) {
                    ItemStock::removeQty($mv->item_id, $mv->from_location_id, $mv->qty);
                }
                if ($mv->to_location_id) {
                    ItemStock::addQty($mv->item_id, $mv->to_location_id, $mv->qty);
                }
            }

            // Replay usage/scrap (remove from source, not added anywhere)
            $consumptions = StockMovement::whereIn('movement_type', ['usage', 'scrap'])
                ->orderBy('created_at')
                ->get();

            foreach ($consumptions as $mv) {
                if ($mv->from_location_id) {
                    ItemStock::removeQty($mv->item_id, $mv->from_location_id, $mv->qty);
                }
            }
        });

        $this->info('✓ item_stocks rebuilt from movement history.');
    }
}
