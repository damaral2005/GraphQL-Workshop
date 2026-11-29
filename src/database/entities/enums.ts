/** Roles de usuario soportados por la API. */
export enum Role {
  SUPERADMIN = 'SUPERADMIN',
  REGULAR = 'REGULAR',
}

/** Ciclo de vida de un proyecto. */
export enum ProjectStatus {
  PLANNED = 'PLANNED',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  ARCHIVED = 'ARCHIVED',
}

/** Estado de una tarea dentro de un proyecto. */
export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

/** Prioridad de una tarea. */
export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}
