import type { Resolvers } from './generated/types';
import { DateTimeScalar } from './scalars';
import { NotFoundError } from '../errors';
import { requireAuth } from '../auth/guards';
import { Comment, Gender } from '../database/entities';

/**
 * Resolvers de la API. Son deliberadamente delgados: delegan la validación,
 * la autorización y la persistencia a los servicios (src/services), y las
 * relaciones a los DataLoaders para evitar consultas N+1.
 */
export const resolvers: Resolvers = {
  DateTime: DateTimeScalar,

  // El esquema expone MALE/FEMALE/OTHER; internamente se guardan los valores de la API REST.
  Gender: { MALE: Gender.MALE, FEMALE: Gender.FEMALE, OTHER: Gender.OTHER },

  Query: {
    me: (_p, _a, { services }) => services.users.me(),
    users: (_p, { filter, pagination }, { services }) => services.users.list(filter, pagination),
    user: (_p, { id }, { services }) => services.users.getById(id),

    projects: (_p, { filter, pagination }, { services }) => services.projects.list(filter, pagination),
    project: (_p, { id }, { services }) => services.projects.getById(id),

    tasks: (_p, { projectId, status }, { services }) => services.tasks.listByProject(projectId, status),
    task: (_p, { id }, { services }) => services.tasks.getById(id),
    myTasks: (_p, { status }, { services }) => services.tasks.myTasks(status),

    comments: (_p, { taskId }, { services }) => services.comments.listByTask(taskId),

    reactions: (_p, { commentId, type }, { services }) => services.reactions.list(commentId, type),

    students: (_p, { filter, pagination }, { services }) => services.students.list(filter, pagination),
    student: (_p, { term }, { services }) => services.students.findByTerm(term),
  },

  Mutation: {
    register: (_p, { input }, { services }) => services.auth.register(input),
    login: (_p, { input }, { services }) => services.auth.login(input),

    createUser: (_p, { input }, { services }) => services.users.create(input),
    updateUser: (_p, { id, input }, { services }) => services.users.update(id, input),
    deleteUser: (_p, { id }, { services }) => services.users.delete(id),

    createProject: (_p, { input }, { services }) => services.projects.create(input),
    updateProject: (_p, { id, input }, { services }) => services.projects.update(id, input),
    deleteProject: (_p, { id }, { services }) => services.projects.delete(id),

    createTask: (_p, { input }, { services }) => services.tasks.create(input),
    updateTask: (_p, { id, input }, { services }) => services.tasks.update(id, input),
    deleteTask: (_p, { id }, { services }) => services.tasks.delete(id),

    createComment: (_p, { input }, { services }) => services.comments.create(input),
    updateComment: (_p, { id, input }, { services }) => services.comments.update(id, input),
    deleteComment: (_p, { id }, { services }) => services.comments.delete(id),

    reactToComment: (_p, { input }, { services }) => services.reactions.react(input),
    removeReaction: (_p, { commentId }, { services }) => services.reactions.removeOwn(commentId),
    deleteReaction: (_p, { id }, { services }) => services.reactions.deleteById(id),

    createStudent: (_p, { input }, { services }) => services.students.create(input),
    updateStudent: (_p, { id, input }, { services }) => services.students.update(id, input),
    deleteStudent: (_p, { id }, { services }) => services.students.delete(id),
    seedStudents: (_p, _a, { services }) => services.students.seed(),
  },

  User: {
    projects: async (user, _a, { services }) => {
      services.users.assertCanViewPrivateData(user);
      return services.projects.list({ ownerId: user.id }, { limit: 100 });
    },
    assignedTasks: (user, _a, { services }) => {
      services.users.assertCanViewPrivateData(user);
      return services.tasks.assignedTo(user.id);
    },
  },

  Project: {
    owner: async (project, _a, { loaders }) => {
      const owner = await loaders.userById.load(project.ownerId);
      if (!owner) throw new NotFoundError('Usuario propietario', project.ownerId);
      return owner;
    },
    tasks: async (project, { status }, ctx) => {
      const user = requireAuth(ctx);
      let tasks = await ctx.loaders.tasksByProjectId.load(project.id);
      // Quien no gestiona el proyecto (p. ej. un asignado que llega por task.project)
      // solo ve las tareas que tiene asignadas.
      if (!ctx.services.projects.canManage(project)) tasks = tasks.filter((t) => t.assigneeId === user.id);
      return status ? tasks.filter((t) => t.status === status) : tasks;
    },
    taskCount: (project, _a, { loaders }) => loaders.taskCountByProjectId.load(project.id),
  },

  Task: {
    project: async (task, _a, { loaders }) => {
      const project = await loaders.projectById.load(task.projectId);
      if (!project) throw new NotFoundError('Proyecto', task.projectId);
      return project;
    },
    assignee: (task, _a, { loaders }) => (task.assigneeId ? loaders.userById.load(task.assigneeId) : null),
    comments: (task, _a, { loaders }) => loaders.commentsByTaskId.load(task.id),
  },

  Comment: {
    author: async (comment, _a, { loaders }) => {
      const author = await loaders.userById.load(comment.authorId);
      if (!author) throw new NotFoundError('Autor', comment.authorId);
      return author;
    },
    task: async (comment, _a, { loaders }) => {
      const task = await loaders.taskById.load(comment.taskId);
      if (!task) throw new NotFoundError('Tarea', comment.taskId);
      return task;
    },
    reactions: (comment, _a, { loaders }) => loaders.reactionsByCommentId.load(comment.id),
    reactionSummary: (comment, _a, { services }) => services.reactions.summary(comment.id),
    myReaction: (comment, _a, { services }) => services.reactions.mine(comment.id),
  },

  Reaction: {
    user: async (reaction, _a, { loaders }) => {
      const user = await loaders.userById.load(reaction.userId);
      if (!user) throw new NotFoundError('Usuario', reaction.userId);
      return user;
    },
    comment: async (reaction, _a, { dataSource }) => {
      const comment = await dataSource.getRepository(Comment).findOneBy({ id: reaction.commentId });
      if (!comment) throw new NotFoundError('Comentario', reaction.commentId);
      return comment;
    },
  },

  Student: {
    grades: (student, _a, { loaders }) => loaders.gradesByStudentId.load(student.id),
    average: async (student, _a, { loaders }) => {
      const grades = await loaders.gradesByStudentId.load(student.id);
      if (grades.length === 0) return null;
      return Math.round((grades.reduce((sum, g) => sum + g.grade, 0) / grades.length) * 100) / 100;
    },
  },
};
