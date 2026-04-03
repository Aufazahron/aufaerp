export type Vendor = {
    id: number;
    code: string;
    name: string;
    contact_person: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    is_active: boolean;
    receivings_count?: number;
    created_at: string;
    updated_at: string;
};

export type ItemCategory = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    items_count?: number;
};

export type Uom = {
    id: number;
    name: string;
    symbol: string;
};

export type Location = {
    id: number;
    parent_id: number | null;
    name: string;
    full_name?: string;
    type: 'warehouse' | 'manufacturing' | 'scrap' | 'customer';
    description: string | null;
    is_active: boolean;
    total_items?: number;
    parent?: Location;
    children?: Location[];
};

export type Item = {
    id: number;
    item_category_id: number;
    uom_id: number;
    part_name: string;
    part_number: string;
    type: 'part' | 'product' | 'tool';
    is_serialized: boolean;
    is_consumable: boolean;
    description: string | null;
    category?: ItemCategory;
    uom?: Uom;
    created_at: string;
    updated_at: string;
};

export type Receiving = {
    id: number;
    receiving_number: string;
    vendor_id: number;
    invoice_number: string | null;
    received_date: string;
    status: 'draft' | 'confirmed' | 'cancelled';
    notes: string | null;
    vendor?: Vendor;
    receiving_items?: ReceivingItem[];
    receiving_items_count?: number;
    created_at: string;
    updated_at: string;
};

export type ReceivingItem = {
    id: number;
    receiving_id: number;
    item_id: number;
    qty: number;
    location_id?: number | null;
    notes?: string | null;
    item?: Item;
    inventory_serials?: InventorySerial[];
    inventory_batches?: InventoryBatch[];
};

export type InventorySerial = {
    id: number;
    item_id: number;
    receiving_item_id: number | null;
    internal_sn: string;
    external_sn: string | null;
    barcode: string | null;
    current_location_id: number | null;
    // Consumable: in_stock | consumed | scrapped
    // Non-consumable: available | in_use | maintenance | broken
    status: string;
    notes: string | null;
    location?: Location;
    item?: Item;
    receiving_item?: ReceivingItem;
    created_at: string;
    updated_at: string;
};

export type AssetLog = {
    id: number;
    serial_id: number;
    action: 'check_out' | 'check_in' | 'move' | 'maintenance' | 'repair_done' | 'scrapped';
    from_location_id: number | null;
    to_location_id: number | null;
    performed_by: number | null;
    reference_type: string | null;
    reference_id: number | null;
    notes: string | null;
    from_location?: Location;
    to_location?: Location;
    created_at: string;
};

export type InventoryBatch = {
    id: number;
    receiving_item_id: number;
    item_id: number;
    internal_sn: string;
    barcode: string;
    location_id: number | null;
    qty_initial: number;
    qty_available: number;
    status: 'available' | 'depleted' | 'scrap';
    location?: Location;
    item?: Item;
    receiving_item?: ReceivingItem & { receiving: Receiving };
    created_at: string;
    updated_at: string;
};

export type ItemStock = {
    id: number;
    item_id: number;
    location_id: number;
    qty: number;
    item?: Item;
    location?: Location;
};

export type StockMovement = {
    id: number;
    item_id: number;
    source_type: 'serial' | 'batch';
    source_id: number;
    from_location_id: number | null;
    to_location_id: number | null;
    qty: number;
    movement_type: 'receiving' | 'transfer' | 'usage' | 'scrap';
    reference_type: string | null;
    reference_id: number | null;
    notes: string | null;
    created_by: number | null;
    item?: Item;
    from_location?: Location;
    to_location?: Location;
    created_by_user?: { id: number; name: string };
    created_at: string;
    updated_at: string;
};

export type ScanResult = {
    type: 'serial' | 'batch';
    barcode: string;
    internal_sn: string;
    external_sn?: string;
    status: string;
    location_id: number | null;
    location: string | null;
    qty_initial?: number;
    qty_available?: number;
    item: {
        id: number;
        part_name: string;
        part_number: string;
        category: string;
        uom: string;
    };
    receiving: {
        number: string;
        date: string;
        vendor: string;
        invoice: string | null;
    };
    available_locations: { id: number; name: string; qty: number | null }[];
};

export type PaginatedData<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
    links: { url: string | null; label: string; active: boolean }[];
};
