export interface ShipmentHistory {
  id: string;
  eventType: string;
  eventName: string;
  sourceWarehouseId: string;
  sourceWarehouseName: string;
  destinationWarehouseId: string;
  destinationWarehouseName: string;
  userId: string | null;
  userName: string | null;
  createdOnUtc: string;
  details: string;
}
