export interface MasterlistItem {
    id: number;
    sku?: string;
    item_name: string;
    category_id: number;
    category_name?: string;
    unit: string;
    price: number;
    quantity: number;
    reorder_level: number;
}


export interface CreateMasterlistPayload {
    sku?: string;
    item_name: string;
    category_id: number;
    unit: string;
    unit_price: number;
    quantity: number;
    reorder_level: number;
}