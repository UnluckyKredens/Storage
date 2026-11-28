import { PurchaseOrderItem } from './purchase-order-item.model';

export interface PurchaseOrder {
  id: string;
  number: string;
  warehouseId: string;
  warehouseName: string;
  contractorId: string;
  contractorName: string;
  status: string;
  createdOnUtc: string;
  approvedOnUtc: string | null;
  receivedOnUtc: string | null;
  invoiceNumber: string | null;
  paperDocumentNumber: string | null;
  notes: string | null;
  totalValue: number;
  items: PurchaseOrderItem[];
  warehouseAddress: string | null;
  warehouseTaxNumber: string | null;
  contractorTaxNumber: string | null;
  contractorAddress: string | null;
  contractorEmail: string | null;
  contractorPhone: string | null;
  createdBy: string | null;
  approvedBy: string | null;
  receivedBy: string | null;
}
