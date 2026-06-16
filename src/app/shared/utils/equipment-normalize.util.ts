import {
  EquipmentAssignment,
  EquipmentAssignmentHistory,
} from '../../core/models/equipment.models';

type AssignmentApi = EquipmentAssignment & {
  assignedAt?: string;
  endedAt?: string;
};

type HistoryApi = EquipmentAssignmentHistory & {
  assignedAt?: string;
  endedAt?: string;
};

export function mapEquipmentAssignment(item: AssignmentApi): EquipmentAssignment {
  return {
    ...item,
    startDate: item.startDate ?? item.assignedAt ?? '',
    endDate: item.endDate ?? item.endedAt,
  };
}

export function mapEquipmentAssignments(items: AssignmentApi[]): EquipmentAssignment[] {
  return (items ?? []).map(mapEquipmentAssignment);
}

export function mapEquipmentAssignmentHistory(item: HistoryApi): EquipmentAssignmentHistory {
  return {
    ...item,
    startDate: item.startDate ?? item.assignedAt ?? '',
    endDate: item.endDate ?? item.endedAt,
  };
}

export function mapEquipmentAssignmentHistories(items: HistoryApi[]): EquipmentAssignmentHistory[] {
  return (items ?? []).map(mapEquipmentAssignmentHistory);
}
