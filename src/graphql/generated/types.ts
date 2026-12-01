/* Archivo generado por graphql-codegen (npm run codegen). No editar a mano. */
import { Role } from '../../database/entities';
import { ProjectStatus } from '../../database/entities';
import { TaskStatus } from '../../database/entities';
import { TaskPriority } from '../../database/entities';
import { Gender } from '../../database/entities';
import { ReactionType } from '../../database/entities';
import { GraphQLResolveInfo, GraphQLScalarType, GraphQLScalarTypeConfig } from 'graphql';
import { User as UserEntity, Project as ProjectEntity, Task as TaskEntity, Comment as CommentEntity, Reaction as ReactionEntity, Student as StudentEntity, Grade as GradeEntity } from '../../database/entities';
import { GraphQLContext } from '../context';
export type Maybe<T> = T | null;
export type InputMaybe<T> = T | null | undefined;
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
export type EnumResolverSignature<T, AllowedValues = any> = { [key in keyof T]?: AllowedValues };
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /** Fecha y hora en formato ISO-8601 (por ejemplo 2026-12-01T15:00:00.000Z). */
  DateTime: { input: Date; output: Date | string; }
};

/** Respuesta de registro e inicio de sesión. */
export type AuthPayload = {
  __typename?: 'AuthPayload';
  /** Vigencia del token (por ejemplo 1h). */
  expiresIn: Scalars['String']['output'];
  /** JWT que debe enviarse en el encabezado Authorization: Bearer <token>. */
  token: Scalars['String']['output'];
  user: User;
};

/** Comentario sobre una tarea. */
export type Comment = {
  __typename?: 'Comment';
  author: User;
  content: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  /** Reacción del usuario autenticado, o null si no ha reaccionado. */
  myReaction?: Maybe<ReactionType>;
  /** Conteo de reacciones por tipo (solo tipos con al menos una). */
  reactionSummary: Array<ReactionCount>;
  /** Todas las reacciones del comentario. */
  reactions: Array<Reaction>;
  task: Task;
  updatedAt: Scalars['DateTime']['output'];
};

export type CreateCommentInput = {
  content: Scalars['String']['input'];
  taskId: Scalars['ID']['input'];
};

export type CreateProjectInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  /** Solo SUPERADMIN: crea el proyecto a nombre de otro usuario. */
  ownerId?: InputMaybe<Scalars['ID']['input']>;
  status?: InputMaybe<ProjectStatus>;
};

export type CreateStudentInput = {
  age: Scalars['Int']['input'];
  email: Scalars['String']['input'];
  favoriteSubjects?: InputMaybe<Array<Scalars['String']['input']>>;
  gender: Gender;
  grades?: InputMaybe<Array<GradeInput>>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  name: Scalars['String']['input'];
  /** Opcional; si no se envía se usa el nombre. */
  nickname?: InputMaybe<Scalars['String']['input']>;
};

export type CreateTaskInput = {
  assigneeId?: InputMaybe<Scalars['ID']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  dueDate?: InputMaybe<Scalars['DateTime']['input']>;
  priority?: InputMaybe<TaskPriority>;
  projectId: Scalars['ID']['input'];
  status?: InputMaybe<TaskStatus>;
  title: Scalars['String']['input'];
};

export type CreateUserInput = {
  email: Scalars['String']['input'];
  name: Scalars['String']['input'];
  password: Scalars['String']['input'];
  role?: InputMaybe<Role>;
};

/** Resultado de una operación de eliminación. */
export type DeletePayload = {
  __typename?: 'DeletePayload';
  id: Scalars['ID']['output'];
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export { Gender };

/** Nota de un estudiante en una asignatura (escala 0 a 5). */
export type Grade = {
  __typename?: 'Grade';
  grade: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  subject: Scalars['String']['output'];
};

/** Nota de una asignatura. En una actualización, si la asignatura ya existe se reemplaza su nota. */
export type GradeInput = {
  /** Entero entre 0 y 5. */
  grade: Scalars['Int']['input'];
  subject: Scalars['String']['input'];
};

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type Mutation = {
  __typename?: 'Mutation';
  createComment: Comment;
  createProject: Project;
  /** Crea un estudiante con sus notas (REST: POST /student). */
  createStudent: Student;
  createTask: Task;
  /** Solo SUPERADMIN. */
  createUser: User;
  deleteComment: DeletePayload;
  deleteProject: DeletePayload;
  /** Elimina una reacción por id: su autor o un SUPERADMIN. */
  deleteReaction: DeletePayload;
  /** Solo SUPERADMIN (REST: DELETE /student/:id, rol admin). */
  deleteStudent: DeletePayload;
  deleteTask: DeletePayload;
  /** Solo SUPERADMIN. */
  deleteUser: DeletePayload;
  /** Inicio de sesión con correo y contraseña. */
  login: AuthPayload;
  /** Crea o cambia la reacción del usuario autenticado en un comentario. */
  reactToComment: Reaction;
  /** Registro público. Crea un usuario REGULAR y devuelve su token. */
  register: AuthPayload;
  /** Quita la reacción del usuario autenticado en un comentario. */
  removeReaction: DeletePayload;
  /** Solo SUPERADMIN. Borra todos los estudiantes y carga los iniciales (REST: GET /seed). */
  seedStudents: SeedPayload;
  updateComment: Comment;
  updateProject: Project;
  /** Actualiza un estudiante; las notas se combinan por asignatura (REST: PATCH /student/:id). */
  updateStudent: Student;
  updateTask: Task;
  /** Solo SUPERADMIN. */
  updateUser: User;
};


export type MutationCreateCommentArgs = {
  input: CreateCommentInput;
};


export type MutationCreateProjectArgs = {
  input: CreateProjectInput;
};


export type MutationCreateStudentArgs = {
  input: CreateStudentInput;
};


export type MutationCreateTaskArgs = {
  input: CreateTaskInput;
};


export type MutationCreateUserArgs = {
  input: CreateUserInput;
};


export type MutationDeleteCommentArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteProjectArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteReactionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteStudentArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteTaskArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteUserArgs = {
  id: Scalars['ID']['input'];
};


export type MutationLoginArgs = {
  input: LoginInput;
};


export type MutationReactToCommentArgs = {
  input: ReactToCommentInput;
};


export type MutationRegisterArgs = {
  input: RegisterInput;
};


export type MutationRemoveReactionArgs = {
  commentId: Scalars['ID']['input'];
};


export type MutationUpdateCommentArgs = {
  id: Scalars['ID']['input'];
  input: UpdateCommentInput;
};


export type MutationUpdateProjectArgs = {
  id: Scalars['ID']['input'];
  input: UpdateProjectInput;
};


export type MutationUpdateStudentArgs = {
  id: Scalars['ID']['input'];
  input: UpdateStudentInput;
};


export type MutationUpdateTaskArgs = {
  id: Scalars['ID']['input'];
  input: UpdateTaskInput;
};


export type MutationUpdateUserArgs = {
  id: Scalars['ID']['input'];
  input: UpdateUserInput;
};

/** Paginación por desplazamiento. */
export type PaginationInput = {
  /** Entre 1 y 100. Por defecto 20. */
  limit?: InputMaybe<Scalars['Int']['input']>;
  offset?: InputMaybe<Scalars['Int']['input']>;
};

/** Proyecto (módulo 1). Agrupa tareas y pertenece a un propietario. */
export type Project = {
  __typename?: 'Project';
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  owner: User;
  status: ProjectStatus;
  /** Número total de tareas del proyecto. */
  taskCount: Scalars['Int']['output'];
  /** Tareas del proyecto, opcionalmente filtradas por estado. */
  tasks: Array<Task>;
  updatedAt: Scalars['DateTime']['output'];
};


/** Proyecto (módulo 1). Agrupa tareas y pertenece a un propietario. */
export type ProjectTasksArgs = {
  status?: InputMaybe<TaskStatus>;
};

export type ProjectFilter = {
  /** Solo SUPERADMIN: filtra por propietario. */
  ownerId?: InputMaybe<Scalars['ID']['input']>;
  /** Busca por nombre (no distingue mayúsculas). */
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<ProjectStatus>;
};

export { ProjectStatus };

export type Query = {
  __typename?: 'Query';
  /** Comentarios de una tarea. */
  comments: Array<Comment>;
  /** Usuario autenticado. */
  me: User;
  /** Tareas asignadas al usuario autenticado. */
  myTasks: Array<Task>;
  project: Project;
  /** Proyectos visibles: los propios (REGULAR) o todos (SUPERADMIN). */
  projects: Array<Project>;
  /** Reacciones de un comentario (quien puede ver la tarea). */
  reactions: Array<Reaction>;
  /** Busca un estudiante por id, nombre o apodo (REST: GET /student/:term). */
  student: Student;
  /** Lista de estudiantes (REST: GET /student?limit&skip). */
  students: Array<Student>;
  task: Task;
  /** Tareas de un proyecto. */
  tasks: Array<Task>;
  user: User;
  /** Lista de usuarios (requiere autenticación). */
  users: Array<User>;
};


export type QueryCommentsArgs = {
  taskId: Scalars['ID']['input'];
};


export type QueryMyTasksArgs = {
  status?: InputMaybe<TaskStatus>;
};


export type QueryProjectArgs = {
  id: Scalars['ID']['input'];
};


export type QueryProjectsArgs = {
  filter?: InputMaybe<ProjectFilter>;
  pagination?: InputMaybe<PaginationInput>;
};


export type QueryReactionsArgs = {
  commentId: Scalars['ID']['input'];
  type?: InputMaybe<ReactionType>;
};


export type QueryStudentArgs = {
  term: Scalars['String']['input'];
};


export type QueryStudentsArgs = {
  filter?: InputMaybe<StudentFilter>;
  pagination?: InputMaybe<PaginationInput>;
};


export type QueryTaskArgs = {
  id: Scalars['ID']['input'];
};


export type QueryTasksArgs = {
  projectId: Scalars['ID']['input'];
  status?: InputMaybe<TaskStatus>;
};


export type QueryUserArgs = {
  id: Scalars['ID']['input'];
};


export type QueryUsersArgs = {
  filter?: InputMaybe<UserFilter>;
  pagination?: InputMaybe<PaginationInput>;
};

export type ReactToCommentInput = {
  commentId: Scalars['ID']['input'];
  type: ReactionType;
};

/** Reacción de un usuario a un comentario (una por usuario y comentario). */
export type Reaction = {
  __typename?: 'Reaction';
  comment: Comment;
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  type: ReactionType;
  updatedAt: Scalars['DateTime']['output'];
  user: User;
};

/** Cantidad de reacciones de un tipo. */
export type ReactionCount = {
  __typename?: 'ReactionCount';
  count: Scalars['Int']['output'];
  type: ReactionType;
};

export { ReactionType };

export type RegisterInput = {
  email: Scalars['String']['input'];
  name: Scalars['String']['input'];
  /** Mínimo 8 caracteres, con mayúscula, minúscula y número. */
  password: Scalars['String']['input'];
};

export { Role };

/** Resultado de ejecutar el seed de estudiantes. */
export type SeedPayload = {
  __typename?: 'SeedPayload';
  message: Scalars['String']['output'];
  studentsCreated: Scalars['Int']['output'];
};

/** Estudiante: traducción a GraphQL del recurso /student de la API REST del curso. */
export type Student = {
  __typename?: 'Student';
  age: Scalars['Int']['output'];
  /** Promedio de las notas (null si no tiene notas). Campo calculado, no existía en REST. */
  average?: Maybe<Scalars['Float']['output']>;
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  favoriteSubjects: Array<Scalars['String']['output']>;
  gender: Gender;
  grades: Array<Grade>;
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  /** Generado: nombre (o apodo enviado) en minúsculas con _ en lugar de espacios, más la edad. */
  nickname: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type StudentFilter = {
  gender?: InputMaybe<Gender>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  /** Busca por nombre, apodo o correo (no distingue mayúsculas). */
  search?: InputMaybe<Scalars['String']['input']>;
};

/** Tarea (módulo 2). Vinculada a un proyecto y opcionalmente asignada a un usuario. */
export type Task = {
  __typename?: 'Task';
  assignee?: Maybe<User>;
  comments: Array<Comment>;
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  dueDate?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['ID']['output'];
  priority: TaskPriority;
  project: Project;
  status: TaskStatus;
  title: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export { TaskPriority };

export { TaskStatus };

export type UpdateCommentInput = {
  content: Scalars['String']['input'];
};

export type UpdateProjectInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  /** Solo SUPERADMIN: transfiere el proyecto a otro usuario. */
  ownerId?: InputMaybe<Scalars['ID']['input']>;
  status?: InputMaybe<ProjectStatus>;
};

export type UpdateStudentInput = {
  age?: InputMaybe<Scalars['Int']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  favoriteSubjects?: InputMaybe<Array<Scalars['String']['input']>>;
  gender?: InputMaybe<Gender>;
  /** Se combinan por asignatura: actualiza las existentes y agrega las nuevas. */
  grades?: InputMaybe<Array<GradeInput>>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  nickname?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateTaskInput = {
  /** Enviar null para dejar la tarea sin asignar. */
  assigneeId?: InputMaybe<Scalars['ID']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  dueDate?: InputMaybe<Scalars['DateTime']['input']>;
  priority?: InputMaybe<TaskPriority>;
  status?: InputMaybe<TaskStatus>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateUserInput = {
  email?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  password?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<Role>;
};

/** Usuario registrado. La contraseña nunca se expone. */
export type User = {
  __typename?: 'User';
  /** Tareas asignadas al usuario. Solo visible para el propio usuario o un SUPERADMIN. */
  assignedTasks: Array<Task>;
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  /** Proyectos del usuario. Solo visible para el propio usuario o un SUPERADMIN. */
  projects: Array<Project>;
  role: Role;
  updatedAt: Scalars['DateTime']['output'];
};

export type UserFilter = {
  role?: InputMaybe<Role>;
  /** Busca por nombre o correo (no distingue mayúsculas). */
  search?: InputMaybe<Scalars['String']['input']>;
};

export type WithIndex<TObject> = TObject & Record<string, any>;
export type ResolversObject<TObject> = WithIndex<TObject>;

export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = Record<PropertyKey, never>, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;





/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = ResolversObject<{
  AuthPayload: ResolverTypeWrapper<Omit<AuthPayload, 'user'> & { user: ResolversTypes['User'] }>;
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  Comment: ResolverTypeWrapper<CommentEntity>;
  CreateCommentInput: CreateCommentInput;
  CreateProjectInput: CreateProjectInput;
  CreateStudentInput: CreateStudentInput;
  CreateTaskInput: CreateTaskInput;
  CreateUserInput: CreateUserInput;
  DateTime: ResolverTypeWrapper<Scalars['DateTime']['output']>;
  DeletePayload: ResolverTypeWrapper<DeletePayload>;
  Float: ResolverTypeWrapper<Scalars['Float']['output']>;
  Gender: Gender;
  Grade: ResolverTypeWrapper<GradeEntity>;
  GradeInput: GradeInput;
  ID: ResolverTypeWrapper<Scalars['ID']['output']>;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  LoginInput: LoginInput;
  Mutation: ResolverTypeWrapper<Record<PropertyKey, never>>;
  PaginationInput: PaginationInput;
  Project: ResolverTypeWrapper<ProjectEntity>;
  ProjectFilter: ProjectFilter;
  ProjectStatus: ProjectStatus;
  Query: ResolverTypeWrapper<Record<PropertyKey, never>>;
  ReactToCommentInput: ReactToCommentInput;
  Reaction: ResolverTypeWrapper<ReactionEntity>;
  ReactionCount: ResolverTypeWrapper<ReactionCount>;
  ReactionType: ReactionType;
  RegisterInput: RegisterInput;
  Role: Role;
  SeedPayload: ResolverTypeWrapper<SeedPayload>;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
  Student: ResolverTypeWrapper<StudentEntity>;
  StudentFilter: StudentFilter;
  Task: ResolverTypeWrapper<TaskEntity>;
  TaskPriority: TaskPriority;
  TaskStatus: TaskStatus;
  UpdateCommentInput: UpdateCommentInput;
  UpdateProjectInput: UpdateProjectInput;
  UpdateStudentInput: UpdateStudentInput;
  UpdateTaskInput: UpdateTaskInput;
  UpdateUserInput: UpdateUserInput;
  User: ResolverTypeWrapper<UserEntity>;
  UserFilter: UserFilter;
}>;

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = ResolversObject<{
  AuthPayload: Omit<AuthPayload, 'user'> & { user: ResolversParentTypes['User'] };
  Boolean: Scalars['Boolean']['output'];
  Comment: CommentEntity;
  CreateCommentInput: CreateCommentInput;
  CreateProjectInput: CreateProjectInput;
  CreateStudentInput: CreateStudentInput;
  CreateTaskInput: CreateTaskInput;
  CreateUserInput: CreateUserInput;
  DateTime: Scalars['DateTime']['output'];
  DeletePayload: DeletePayload;
  Float: Scalars['Float']['output'];
  Grade: GradeEntity;
  GradeInput: GradeInput;
  ID: Scalars['ID']['output'];
  Int: Scalars['Int']['output'];
  LoginInput: LoginInput;
  Mutation: Record<PropertyKey, never>;
  PaginationInput: PaginationInput;
  Project: ProjectEntity;
  ProjectFilter: ProjectFilter;
  Query: Record<PropertyKey, never>;
  ReactToCommentInput: ReactToCommentInput;
  Reaction: ReactionEntity;
  ReactionCount: ReactionCount;
  RegisterInput: RegisterInput;
  SeedPayload: SeedPayload;
  String: Scalars['String']['output'];
  Student: StudentEntity;
  StudentFilter: StudentFilter;
  Task: TaskEntity;
  UpdateCommentInput: UpdateCommentInput;
  UpdateProjectInput: UpdateProjectInput;
  UpdateStudentInput: UpdateStudentInput;
  UpdateTaskInput: UpdateTaskInput;
  UpdateUserInput: UpdateUserInput;
  User: UserEntity;
  UserFilter: UserFilter;
}>;

export type AuthPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AuthPayload'] = ResolversParentTypes['AuthPayload']> = ResolversObject<{
  expiresIn?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  token?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
}>;

export type CommentResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Comment'] = ResolversParentTypes['Comment']> = ResolversObject<{
  author?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  content?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  myReaction?: Resolver<Maybe<ResolversTypes['ReactionType']>, ParentType, ContextType>;
  reactionSummary?: Resolver<Array<ResolversTypes['ReactionCount']>, ParentType, ContextType>;
  reactions?: Resolver<Array<ResolversTypes['Reaction']>, ParentType, ContextType>;
  task?: Resolver<ResolversTypes['Task'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
}>;

export interface DateTimeScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['DateTime'], any> {
  name: 'DateTime';
}

export type DeletePayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DeletePayload'] = ResolversParentTypes['DeletePayload']> = ResolversObject<{
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  message?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  success?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
}>;

export type GenderResolvers = EnumResolverSignature<{ FEMALE?: any, MALE?: any, OTHER?: any }, ResolversTypes['Gender']>;

export type GradeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Grade'] = ResolversParentTypes['Grade']> = ResolversObject<{
  grade?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  subject?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
}>;

export type MutationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = ResolversObject<{
  createComment?: Resolver<ResolversTypes['Comment'], ParentType, ContextType, RequireFields<MutationCreateCommentArgs, 'input'>>;
  createProject?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationCreateProjectArgs, 'input'>>;
  createStudent?: Resolver<ResolversTypes['Student'], ParentType, ContextType, RequireFields<MutationCreateStudentArgs, 'input'>>;
  createTask?: Resolver<ResolversTypes['Task'], ParentType, ContextType, RequireFields<MutationCreateTaskArgs, 'input'>>;
  createUser?: Resolver<ResolversTypes['User'], ParentType, ContextType, RequireFields<MutationCreateUserArgs, 'input'>>;
  deleteComment?: Resolver<ResolversTypes['DeletePayload'], ParentType, ContextType, RequireFields<MutationDeleteCommentArgs, 'id'>>;
  deleteProject?: Resolver<ResolversTypes['DeletePayload'], ParentType, ContextType, RequireFields<MutationDeleteProjectArgs, 'id'>>;
  deleteReaction?: Resolver<ResolversTypes['DeletePayload'], ParentType, ContextType, RequireFields<MutationDeleteReactionArgs, 'id'>>;
  deleteStudent?: Resolver<ResolversTypes['DeletePayload'], ParentType, ContextType, RequireFields<MutationDeleteStudentArgs, 'id'>>;
  deleteTask?: Resolver<ResolversTypes['DeletePayload'], ParentType, ContextType, RequireFields<MutationDeleteTaskArgs, 'id'>>;
  deleteUser?: Resolver<ResolversTypes['DeletePayload'], ParentType, ContextType, RequireFields<MutationDeleteUserArgs, 'id'>>;
  login?: Resolver<ResolversTypes['AuthPayload'], ParentType, ContextType, RequireFields<MutationLoginArgs, 'input'>>;
  reactToComment?: Resolver<ResolversTypes['Reaction'], ParentType, ContextType, RequireFields<MutationReactToCommentArgs, 'input'>>;
  register?: Resolver<ResolversTypes['AuthPayload'], ParentType, ContextType, RequireFields<MutationRegisterArgs, 'input'>>;
  removeReaction?: Resolver<ResolversTypes['DeletePayload'], ParentType, ContextType, RequireFields<MutationRemoveReactionArgs, 'commentId'>>;
  seedStudents?: Resolver<ResolversTypes['SeedPayload'], ParentType, ContextType>;
  updateComment?: Resolver<ResolversTypes['Comment'], ParentType, ContextType, RequireFields<MutationUpdateCommentArgs, 'id' | 'input'>>;
  updateProject?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<MutationUpdateProjectArgs, 'id' | 'input'>>;
  updateStudent?: Resolver<ResolversTypes['Student'], ParentType, ContextType, RequireFields<MutationUpdateStudentArgs, 'id' | 'input'>>;
  updateTask?: Resolver<ResolversTypes['Task'], ParentType, ContextType, RequireFields<MutationUpdateTaskArgs, 'id' | 'input'>>;
  updateUser?: Resolver<ResolversTypes['User'], ParentType, ContextType, RequireFields<MutationUpdateUserArgs, 'id' | 'input'>>;
}>;

export type ProjectResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Project'] = ResolversParentTypes['Project']> = ResolversObject<{
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  owner?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['ProjectStatus'], ParentType, ContextType>;
  taskCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  tasks?: Resolver<Array<ResolversTypes['Task']>, ParentType, ContextType, Partial<ProjectTasksArgs>>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
}>;

export type ProjectStatusResolvers = EnumResolverSignature<{ ACTIVE?: any, ARCHIVED?: any, COMPLETED?: any, PLANNED?: any }, ResolversTypes['ProjectStatus']>;

export type QueryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = ResolversObject<{
  comments?: Resolver<Array<ResolversTypes['Comment']>, ParentType, ContextType, RequireFields<QueryCommentsArgs, 'taskId'>>;
  me?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
  myTasks?: Resolver<Array<ResolversTypes['Task']>, ParentType, ContextType, Partial<QueryMyTasksArgs>>;
  project?: Resolver<ResolversTypes['Project'], ParentType, ContextType, RequireFields<QueryProjectArgs, 'id'>>;
  projects?: Resolver<Array<ResolversTypes['Project']>, ParentType, ContextType, Partial<QueryProjectsArgs>>;
  reactions?: Resolver<Array<ResolversTypes['Reaction']>, ParentType, ContextType, RequireFields<QueryReactionsArgs, 'commentId'>>;
  student?: Resolver<ResolversTypes['Student'], ParentType, ContextType, RequireFields<QueryStudentArgs, 'term'>>;
  students?: Resolver<Array<ResolversTypes['Student']>, ParentType, ContextType, Partial<QueryStudentsArgs>>;
  task?: Resolver<ResolversTypes['Task'], ParentType, ContextType, RequireFields<QueryTaskArgs, 'id'>>;
  tasks?: Resolver<Array<ResolversTypes['Task']>, ParentType, ContextType, RequireFields<QueryTasksArgs, 'projectId'>>;
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType, RequireFields<QueryUserArgs, 'id'>>;
  users?: Resolver<Array<ResolversTypes['User']>, ParentType, ContextType, Partial<QueryUsersArgs>>;
}>;

export type ReactionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Reaction'] = ResolversParentTypes['Reaction']> = ResolversObject<{
  comment?: Resolver<ResolversTypes['Comment'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['ReactionType'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  user?: Resolver<ResolversTypes['User'], ParentType, ContextType>;
}>;

export type ReactionCountResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ReactionCount'] = ResolversParentTypes['ReactionCount']> = ResolversObject<{
  count?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['ReactionType'], ParentType, ContextType>;
}>;

export type ReactionTypeResolvers = EnumResolverSignature<{ ANGRY?: any, LAUGH?: any, LIKE?: any, LOVE?: any, SAD?: any, WOW?: any }, ResolversTypes['ReactionType']>;

export type RoleResolvers = EnumResolverSignature<{ REGULAR?: any, SUPERADMIN?: any }, ResolversTypes['Role']>;

export type SeedPayloadResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['SeedPayload'] = ResolversParentTypes['SeedPayload']> = ResolversObject<{
  message?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  studentsCreated?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
}>;

export type StudentResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Student'] = ResolversParentTypes['Student']> = ResolversObject<{
  age?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  average?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  favoriteSubjects?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  gender?: Resolver<ResolversTypes['Gender'], ParentType, ContextType>;
  grades?: Resolver<Array<ResolversTypes['Grade']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isActive?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  nickname?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
}>;

export type TaskResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Task'] = ResolversParentTypes['Task']> = ResolversObject<{
  assignee?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  comments?: Resolver<Array<ResolversTypes['Comment']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  dueDate?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  priority?: Resolver<ResolversTypes['TaskPriority'], ParentType, ContextType>;
  project?: Resolver<ResolversTypes['Project'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['TaskStatus'], ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
}>;

export type TaskPriorityResolvers = EnumResolverSignature<{ HIGH?: any, LOW?: any, MEDIUM?: any }, ResolversTypes['TaskPriority']>;

export type TaskStatusResolvers = EnumResolverSignature<{ DONE?: any, IN_PROGRESS?: any, TODO?: any }, ResolversTypes['TaskStatus']>;

export type UserResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['User'] = ResolversParentTypes['User']> = ResolversObject<{
  assignedTasks?: Resolver<Array<ResolversTypes['Task']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  projects?: Resolver<Array<ResolversTypes['Project']>, ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
}>;

export type Resolvers<ContextType = GraphQLContext> = ResolversObject<{
  AuthPayload?: AuthPayloadResolvers<ContextType>;
  Comment?: CommentResolvers<ContextType>;
  DateTime?: GraphQLScalarType;
  DeletePayload?: DeletePayloadResolvers<ContextType>;
  Gender?: GenderResolvers;
  Grade?: GradeResolvers<ContextType>;
  Mutation?: MutationResolvers<ContextType>;
  Project?: ProjectResolvers<ContextType>;
  ProjectStatus?: ProjectStatusResolvers;
  Query?: QueryResolvers<ContextType>;
  Reaction?: ReactionResolvers<ContextType>;
  ReactionCount?: ReactionCountResolvers<ContextType>;
  ReactionType?: ReactionTypeResolvers;
  Role?: RoleResolvers;
  SeedPayload?: SeedPayloadResolvers<ContextType>;
  Student?: StudentResolvers<ContextType>;
  Task?: TaskResolvers<ContextType>;
  TaskPriority?: TaskPriorityResolvers;
  TaskStatus?: TaskStatusResolvers;
  User?: UserResolvers<ContextType>;
}>;

