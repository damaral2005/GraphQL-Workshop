import type { Repository } from 'typeorm';
import { Comment } from '../database/entities';
import { ForbiddenError, NotFoundError } from '../errors';
import { createCommentSchema, updateCommentSchema, validate, validateId } from '../validation/schemas';
import { isSuperAdmin, requireAuth } from '../auth/guards';
import type { GraphQLContext } from '../graphql/context';
import type { TaskService } from './task.service';

/**
 * Comentarios sobre tareas.
 * - Comenta y lee quien puede ver la tarea (dueño del proyecto, asignado o SUPERADMIN).
 * - Solo el autor edita su comentario.
 * - Elimina el autor, el dueño del proyecto o un SUPERADMIN (moderación).
 */
export class CommentService {
  private readonly comments: Repository<Comment>;

  constructor(
    private readonly ctx: GraphQLContext,
    private readonly tasks: TaskService,
  ) {
    this.comments = ctx.dataSource.getRepository(Comment);
  }

  async listByTask(taskId: string): Promise<Comment[]> {
    const task = await this.tasks.getById(taskId);
    return this.ctx.loaders.commentsByTaskId.load(task.id);
  }

  async create(input: unknown): Promise<Comment> {
    const user = requireAuth(this.ctx);
    const data = validate(createCommentSchema, input);
    const task = await this.tasks.getById(data.taskId);
    const comment = await this.comments.save(
      this.comments.create({ taskId: task.id, authorId: user.id, content: data.content }),
    );
    this.ctx.loaders.commentsByTaskId.clear(task.id);
    return comment;
  }

  async update(id: string, input: unknown): Promise<Comment> {
    const user = requireAuth(this.ctx);
    const data = validate(updateCommentSchema, input);
    const comment = await this.findOrFail(id);
    if (comment.authorId !== user.id) throw new ForbiddenError('Solo el autor puede editar el comentario');
    comment.content = data.content;
    const saved = await this.comments.save(comment);
    this.ctx.loaders.commentsByTaskId.clear(saved.taskId);
    return saved;
  }

  async delete(id: string): Promise<{ id: string; success: boolean; message: string }> {
    const user = requireAuth(this.ctx);
    const comment = await this.findOrFail(id);
    const task = await this.tasks.findOrFail(comment.taskId);
    const allowed = comment.authorId === user.id || isSuperAdmin(user) || (await this.tasks.canManage(task));
    if (!allowed) throw new ForbiddenError('No puedes eliminar este comentario');

    await this.comments.delete({ id: comment.id });
    this.ctx.loaders.commentsByTaskId.clear(comment.taskId);
    return { id: comment.id, success: true, message: 'Comentario eliminado' };
  }

  private async findOrFail(id: string): Promise<Comment> {
    requireAuth(this.ctx);
    const comment = await this.comments.findOneBy({ id: validateId(id) });
    if (!comment) throw new NotFoundError('Comentario', id);
    return comment;
  }
}
