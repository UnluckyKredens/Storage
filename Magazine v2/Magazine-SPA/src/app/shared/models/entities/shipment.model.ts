import { ShipmentItem } from './shipment-item.model';

export interface Shipment {
  id: string;
  number: string;
  sourceWarehouseId: string;
  sourceWarehouseName: string;
  destinationWarehouseId: string;
  destinationWarehouseName: string;
  status: string;
  createdOnUtc: string;
  approvedOnUtc: string | null;
  receivedOnUtc: string | null;
  items: ShipmentItem[];
  sourceWarehouseAddress: string | null;
  sourceWarehouseTaxNumber: string | null;
  destinationWarehouseAddress: string | null;
  destinationWarehouseTaxNumber: string | null;
  createdBy: string | null;
  approvedBy: string | null;
  packedBy: string | null;
  packedOnUtc: string | null;
  sentBy: string | null;
  sentOnUtc: string | null;
  receivedBy: string | null;
}
