export interface MasterlistItem {
  id: number;
  sku?: string;
  item_name: string;
  category_id: number;
  category_name?: string;
  unit: string;
  unit_price: number;
  quantity: number;
  reorder_level: number;
}