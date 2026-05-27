export interface TicketDashboard {
  totalTickets: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  byType: Record<string, number>;
}

export interface InventoryDashboard {
  totalConsumables: number;
  lowStockCount: number;
  movementsByType: Record<string, number>;
}

export interface ProjectDashboard {
  totalProjects: number;
  totalTasks: number;
  overdueTasks: number;
  tasksByColumn: Record<string, number>;
}
