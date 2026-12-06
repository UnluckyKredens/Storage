import { Shipment } from '../entities/shipment.model';
import { ShipmentHistory } from '../entities/shipment-history.model';

export interface ShipmentHistoryModalData {
  shipment: Shipment;
  history: ShipmentHistory[];
}
