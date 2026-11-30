export interface MasterlistItems {
    id: number;
    item_name: string;
    category_id: number;
    category_name: string;
    unit: string;
    price: number;
    quantity: number;
    reorder_level: number;
}

export interface CreateMasterlistItems {
    item_name: string;
    category_id: number;
    unit: string;
    price?: number;
    quantity?: number;
    reorder_level?: number;
}