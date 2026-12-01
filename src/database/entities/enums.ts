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

/**
 * Género de un estudiante. Los valores almacenados coinciden con los de la
 * API REST original ("Male", "Female", "Other").
 */
export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female',
  OTHER = 'Other',
}

/** Tipos de reacción que un usuario puede dejar en un comentario. */
export enum ReactionType {
  LIKE = 'LIKE',
  LOVE = 'LOVE',
  LAUGH = 'LAUGH',
  WOW = 'WOW',
  SAD = 'SAD',
  ANGRY = 'ANGRY',
}

/** Prioridad de una tarea. */
export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}
