import type { Repository } from 'typeorm';
import { Comment, Reaction, ReactionType } from '../database/entities';
import { ForbiddenError, NotFoundError } from '../errors';
import { reactToCommentSchema, validate, validateId } from '../validation/schemas';
import { isSuperAdmin, requireAuth } from '../auth/guards';
import type { GraphQLContext } from '../graphql/context';
import type { TaskService } from './task.service';

/**
 * Reacciones a comentarios.
 * - Reacciona y ve reacciones quien puede ver la tarea del comentario.
 * - Cada usuario tiene una reacción por comentario: reaccionar de nuevo la cambia.
 * - Quitar una reacción: su autor; un SUPERADMIN puede eliminar cualquiera.
 */
export class ReactionService {
  private readonly reactions: Repository<Reaction>;

  constructor(
    private readonly ctx: GraphQLContext,
    private readonly tasks: TaskService,
  ) {
    this.reactions = ctx.dataSource.getRepository(Reaction);
  }

  async list(commentId: string, type?: ReactionType | null): Promise<Reaction[]> {
    const comment = await this.getAccessibleComment(commentId);
    const all = await this.ctx.loaders.reactionsByCommentId.load(comment.id);
    return type ? all.filter((r) => r.type === type) : all;
  }

  /** Crea la reacción o, si el usuario ya había reaccionado, cambia su tipo. */
  async react(input: unknown): Promise<Reaction> {
    const user = requireAuth(this.ctx);
    const data = validate(reactToCommentSchema, input);
    const comment = await this.getAccessibleComment(data.commentId);

    const existing = await this.reactions.findOneBy({ commentId: comment.id, userId: user.id });
    const reaction = existing ?? this.reactions.create({ commentId: comment.id, userId: user.id });
    reaction.type = data.type;
    const saved = await this.reactions.save(reaction);
    this.ctx.loaders.reactionsByCommentId.clear(comment.id);
    return saved;
  }

  /** Quita la reacción del usuario autenticado en el comentario. */
  async removeOwn(commentId: string): Promise<{ id: string; success: boolean; message: string }> {
    const user = requireAuth(this.ctx);
    const comment = await this.getAccessibleComment(commentId);
    const reaction = await this.reactions.findOneBy({ commentId: comment.id, userId: user.id });
    if (!reaction) throw new NotFoundError('Reacción del usuario en el comentario', comment.id);
    return this.remove(reaction);
  }

  /** Elimina una reacción por id: su autor o un SUPERADMIN. */
  async deleteById(id: string): Promise<{ id: string; success: boolean; message: string }> {
    const user = requireAuth(this.ctx);
    const reaction = await this.reactions.findOneBy({ id: validateId(id) });
    if (!reaction) throw new NotFoundError('Reacción', id);
    if (reaction.userId !== user.id && !isSuperAdmin(user)) {
      throw new ForbiddenError('Solo el autor de la reacción o un SUPERADMIN pueden eliminarla');
    }
    return this.remove(reaction);
  }

  /** Conteo por tipo, en el orden del enum, omitiendo los tipos sin reacciones. */
  async summary(commentId: string): Promise<{ type: ReactionType; count: number }[]> {
    const all = await this.ctx.loaders.reactionsByCommentId.load(commentId);
    return Object.values(ReactionType)
      .map((type) => ({ type, count: all.filter((r) => r.type === type).length }))
      .filter((r) => r.count > 0);
  }

  async mine(commentId: string): Promise<ReactionType | null> {
    const user = requireAuth(this.ctx);
    const all = await this.ctx.loaders.reactionsByCommentId.load(commentId);
    return all.find((r) => r.userId === user.id)?.type ?? null;
  }

  private async remove(reaction: Reaction) {
    await this.reactions.delete({ id: reaction.id });
    this.ctx.loaders.reactionsByCommentId.clear(reaction.commentId);
    return { id: reaction.id, success: true, message: 'Reacción eliminada' };
  }

  /** Verifica que el comentario exista y que el usuario pueda ver su tarea. */
  private async getAccessibleComment(commentId: string): Promise<Comment> {
    requireAuth(this.ctx);
    const comment = await this.ctx.dataSource.getRepository(Comment).findOneBy({ id: validateId(commentId, 'commentId') });
    if (!comment) throw new NotFoundError('Comentario', commentId);
    await this.tasks.getById(comment.taskId);
    return comment;
  }
}
