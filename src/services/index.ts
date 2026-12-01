import type { GraphQLContext } from '../graphql/context';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { ProjectService } from './project.service';
import { TaskService } from './task.service';
import { CommentService } from './comment.service';
import { ReactionService } from './reaction.service';
import { StudentService } from './student.service';

/** Servicios de dominio, instanciados por petición con el contexto actual. */
export interface Services {
  auth: AuthService;
  users: UserService;
  projects: ProjectService;
  tasks: TaskService;
  comments: CommentService;
  reactions: ReactionService;
  students: StudentService;
}

export function createServices(ctx: GraphQLContext): Services {
  const projects = new ProjectService(ctx);
  const tasks = new TaskService(ctx, projects);
  return {
    auth: new AuthService(ctx),
    users: new UserService(ctx),
    projects,
    tasks,
    comments: new CommentService(ctx, tasks),
    reactions: new ReactionService(ctx, tasks),
    students: new StudentService(ctx),
  };
}

export { AuthService, UserService, ProjectService, TaskService, CommentService, ReactionService, StudentService };
