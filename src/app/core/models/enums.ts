export enum TicketStatusCode {
  Open = 1,
  Taken = 2,
  InProgress = 3,
  Pending = 4,
  Resolved = 5,
  Closed = 6,
}

export enum ReportType {
  Tickets = 1,
  Inventory = 2,
  Equipment = 3,
  Assignments = 4,
  Consumables = 5,
  Projects = 6,
}

export enum EquipmentStatus {
  Available = 1,
  Assigned = 2,
  Maintenance = 3,
  Retired = 4,
}

export enum ComponentType {
  Cpu = 1,
  Ram = 2,
  Storage = 3,
  Monitor = 4,
  Other = 5,
}

export enum AssignmentType {
  User = 1,
  Department = 2,
  Location = 3,
}

export enum InventoryMovementType {
  In = 1,
  Out = 2,
  Adjustment = 3,
}

export enum PurchaseRequestStatus {
  Draft = 1,
  Submitted = 2,
  Approved = 3,
  Rejected = 4,
  Ordered = 5,
  Received = 6,
}

export enum NotificationChannel {
  System = 1,
  Email = 2,
}
