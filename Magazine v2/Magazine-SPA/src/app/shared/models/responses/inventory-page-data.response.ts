export interface InventoryPageData {
  products: { id: string; name: string; unitAllowsFraction: boolean }[];
  locations: { id: string; code: string; warehouseName: string }[];
}
