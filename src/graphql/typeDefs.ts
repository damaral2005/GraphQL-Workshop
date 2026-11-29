/**
 * Esquema GraphQL (SDL). El comentario mágico `/* GraphQL *\/` permite que
 * graphql-codegen lo extraiga para generar los tipos de TypeScript de los
 * resolvers (src/graphql/generated/types.ts).
 */
export const typeDefs = /* GraphQL */ `
  """
  Fecha y hora en formato ISO-8601 (por ejemplo 2026-12-01T15:00:00.000Z).
  """
  scalar DateTime

  "Roles disponibles. SUPERADMIN administra usuarios y cualquier proyecto."
  enum Role {
    SUPERADMIN
    REGULAR
  }

  enum ProjectStatus {
    PLANNED
    ACTIVE
    COMPLETED
    ARCHIVED
  }

  enum TaskStatus {
    TODO
    IN_PROGRESS
    DONE
  }

  enum TaskPriority {
    LOW
    MEDIUM
    HIGH
  }

  "Usuario registrado. La contraseña nunca se expone."
  type User {
    id: ID!
    name: String!
    email: String!
    role: Role!
    "Proyectos del usuario. Solo visible para el propio usuario o un SUPERADMIN."
    projects: [Project!]!
    "Tareas asignadas al usuario. Solo visible para el propio usuario o un SUPERADMIN."
    assignedTasks: [Task!]!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  "Proyecto (módulo 1). Agrupa tareas y pertenece a un propietario."
  type Project {
    id: ID!
    name: String!
    description: String
    status: ProjectStatus!
    owner: User!
    "Tareas del proyecto, opcionalmente filtradas por estado."
    tasks(status: TaskStatus): [Task!]!
    "Número total de tareas del proyecto."
    taskCount: Int!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  "Tarea (módulo 2). Vinculada a un proyecto y opcionalmente asignada a un usuario."
  type Task {
    id: ID!
    title: String!
    description: String
    status: TaskStatus!
    priority: TaskPriority!
    dueDate: DateTime
    project: Project!
    assignee: User
    comments: [Comment!]!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  "Comentario sobre una tarea."
  type Comment {
    id: ID!
    content: String!
    author: User!
    task: Task!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  "Respuesta de registro e inicio de sesión."
  type AuthPayload {
    "JWT que debe enviarse en el encabezado Authorization: Bearer <token>."
    token: String!
    "Vigencia del token (por ejemplo 1h)."
    expiresIn: String!
    user: User!
  }

  "Resultado de una operación de eliminación."
  type DeletePayload {
    id: ID!
    success: Boolean!
    message: String!
  }

  input RegisterInput {
    name: String!
    email: String!
    "Mínimo 8 caracteres, con mayúscula, minúscula y número."
    password: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input CreateUserInput {
    name: String!
    email: String!
    password: String!
    role: Role = REGULAR
  }

  input UpdateUserInput {
    name: String
    email: String
    password: String
    role: Role
  }

  input UserFilter {
    "Busca por nombre o correo (no distingue mayúsculas)."
    search: String
    role: Role
  }

  input CreateProjectInput {
    name: String!
    description: String
    status: ProjectStatus = PLANNED
    "Solo SUPERADMIN: crea el proyecto a nombre de otro usuario."
    ownerId: ID
  }

  input UpdateProjectInput {
    name: String
    description: String
    status: ProjectStatus
    "Solo SUPERADMIN: transfiere el proyecto a otro usuario."
    ownerId: ID
  }

  input ProjectFilter {
    status: ProjectStatus
    "Busca por nombre (no distingue mayúsculas)."
    search: String
    "Solo SUPERADMIN: filtra por propietario."
    ownerId: ID
  }

  input CreateTaskInput {
    projectId: ID!
    title: String!
    description: String
    status: TaskStatus = TODO
    priority: TaskPriority = MEDIUM
    dueDate: DateTime
    assigneeId: ID
  }

  input UpdateTaskInput {
    title: String
    description: String
    status: TaskStatus
    priority: TaskPriority
    dueDate: DateTime
    "Enviar null para dejar la tarea sin asignar."
    assigneeId: ID
  }

  input CreateCommentInput {
    taskId: ID!
    content: String!
  }

  input UpdateCommentInput {
    content: String!
  }

  "Paginación por desplazamiento."
  input PaginationInput {
    "Entre 1 y 100. Por defecto 20."
    limit: Int = 20
    offset: Int = 0
  }

  type Query {
    "Usuario autenticado."
    me: User!
    "Lista de usuarios (requiere autenticación)."
    users(filter: UserFilter, pagination: PaginationInput): [User!]!
    user(id: ID!): User!

    "Proyectos visibles: los propios (REGULAR) o todos (SUPERADMIN)."
    projects(filter: ProjectFilter, pagination: PaginationInput): [Project!]!
    project(id: ID!): Project!

    "Tareas de un proyecto."
    tasks(projectId: ID!, status: TaskStatus): [Task!]!
    task(id: ID!): Task!
    "Tareas asignadas al usuario autenticado."
    myTasks(status: TaskStatus): [Task!]!

    "Comentarios de una tarea."
    comments(taskId: ID!): [Comment!]!
  }

  type Mutation {
    "Registro público. Crea un usuario REGULAR y devuelve su token."
    register(input: RegisterInput!): AuthPayload!
    "Inicio de sesión con correo y contraseña."
    login(input: LoginInput!): AuthPayload!

    "Solo SUPERADMIN."
    createUser(input: CreateUserInput!): User!
    "Solo SUPERADMIN."
    updateUser(id: ID!, input: UpdateUserInput!): User!
    "Solo SUPERADMIN."
    deleteUser(id: ID!): DeletePayload!

    createProject(input: CreateProjectInput!): Project!
    updateProject(id: ID!, input: UpdateProjectInput!): Project!
    deleteProject(id: ID!): DeletePayload!

    createTask(input: CreateTaskInput!): Task!
    updateTask(id: ID!, input: UpdateTaskInput!): Task!
    deleteTask(id: ID!): DeletePayload!

    createComment(input: CreateCommentInput!): Comment!
    updateComment(id: ID!, input: UpdateCommentInput!): Comment!
    deleteComment(id: ID!): DeletePayload!
  }
`;
