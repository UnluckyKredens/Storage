export interface AuditLog {
  id: string;
  createdOnUtc: string;
  userId: string | null;
  userName: string | null;
  action: string;
  entityName: string;
  entityId: string | null;
  summary: string | null;
  beforeValuesJson: string | null;
  afterValuesJson: string | null;
}
