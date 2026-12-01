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

  "Género de un estudiante (en la API REST original: Male, Female, Other)."
  enum Gender {
    MALE
    FEMALE
    OTHER
  }

  "Tipo de reacción a un comentario."
  enum ReactionType {
    LIKE
    LOVE
    LAUGH
    WOW
    SAD
    ANGRY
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
    "Todas las reacciones del comentario."
    reactions: [Reaction!]!
    "Conteo de reacciones por tipo (solo tipos con al menos una)."
    reactionSummary: [ReactionCount!]!
    "Reacción del usuario autenticado, o null si no ha reaccionado."
    myReaction: ReactionType
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  "Reacción de un usuario a un comentario (una por usuario y comentario)."
  type Reaction {
    id: ID!
    type: ReactionType!
    user: User!
    comment: Comment!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  "Cantidad de reacciones de un tipo."
  type ReactionCount {
    type: ReactionType!
    count: Int!
  }

  """
  Estudiante: traducción a GraphQL del recurso /student de la API REST del curso.
  """
  type Student {
    id: ID!
    name: String!
    age: Int!
    email: String!
    isActive: Boolean!
    gender: Gender!
    favoriteSubjects: [String!]!
    "Generado: nombre (o apodo enviado) en minúsculas con _ en lugar de espacios, más la edad."
    nickname: String!
    grades: [Grade!]!
    "Promedio de las notas (null si no tiene notas). Campo calculado, no existía en REST."
    average: Float
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  "Nota de un estudiante en una asignatura (escala 0 a 5)."
  type Grade {
    id: ID!
    subject: String!
    grade: Int!
  }

  "Resultado de ejecutar el seed de estudiantes."
  type SeedPayload {
    message: String!
    studentsCreated: Int!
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

  input ReactToCommentInput {
    commentId: ID!
    type: ReactionType!
  }

  "Nota de una asignatura. En una actualización, si la asignatura ya existe se reemplaza su nota."
  input GradeInput {
    subject: String!
    "Entero entre 0 y 5."
    grade: Int!
  }

  input CreateStudentInput {
    name: String!
    age: Int!
    email: String!
    isActive: Boolean = true
    gender: Gender!
    favoriteSubjects: [String!] = []
    "Opcional; si no se envía se usa el nombre."
    nickname: String
    grades: [GradeInput!] = []
  }

  input UpdateStudentInput {
    name: String
    age: Int
    email: String
    isActive: Boolean
    gender: Gender
    favoriteSubjects: [String!]
    nickname: String
    "Se combinan por asignatura: actualiza las existentes y agrega las nuevas."
    grades: [GradeInput!]
  }

  input StudentFilter {
    "Busca por nombre, apodo o correo (no distingue mayúsculas)."
    search: String
    isActive: Boolean
    gender: Gender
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

    "Reacciones de un comentario (quien puede ver la tarea)."
    reactions(commentId: ID!, type: ReactionType): [Reaction!]!

    "Lista de estudiantes (REST: GET /student?limit&skip)."
    students(filter: StudentFilter, pagination: PaginationInput): [Student!]!
    "Busca un estudiante por id, nombre o apodo (REST: GET /student/:term)."
    student(term: String!): Student!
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

    "Crea o cambia la reacción del usuario autenticado en un comentario."
    reactToComment(input: ReactToCommentInput!): Reaction!
    "Quita la reacción del usuario autenticado en un comentario."
    removeReaction(commentId: ID!): DeletePayload!
    "Elimina una reacción por id: su autor o un SUPERADMIN."
    deleteReaction(id: ID!): DeletePayload!

    "Crea un estudiante con sus notas (REST: POST /student)."
    createStudent(input: CreateStudentInput!): Student!
    "Actualiza un estudiante; las notas se combinan por asignatura (REST: PATCH /student/:id)."
    updateStudent(id: ID!, input: UpdateStudentInput!): Student!
    "Solo SUPERADMIN (REST: DELETE /student/:id, rol admin)."
    deleteStudent(id: ID!): DeletePayload!
    "Solo SUPERADMIN. Borra todos los estudiantes y carga los iniciales (REST: GET /seed)."
    seedStudents: SeedPayload!
  }
`;
