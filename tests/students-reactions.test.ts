import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, errorCode, setup, type TestContext } from './helpers';

let t: TestContext;
let adminToken: string;
let ownerToken: string;
let assigneeToken: string;
let outsiderToken: string;

const register = async (name: string, email: string) => {
  const res = await t.op('Register', { input: { name, email, password: 'Passw0rd1' } });
  return { token: res.data!.register.token as string, id: res.data!.register.user.id as string };
};

beforeAll(async () => {
  t = await setup();
  adminToken = await t.login(ADMIN.email, ADMIN.password);
  ownerToken = (await register('Owner', 'owner@test.dev')).token;
  const assignee = await register('Assignee', 'assignee@test.dev');
  assigneeToken = assignee.token;
  outsiderToken = (await register('Outsider', 'outsider@test.dev')).token;
  void assignee.id;
});

afterAll(async () => {
  await t?.close();
});

describe('Estudiantes y notas (traducción de la API REST /student)', () => {
  let studentId: string;

  it('exige autenticación', async () => {
    expect(errorCode(await t.op('Students'))).toBe('UNAUTHENTICATED');
    expect(errorCode(await t.op('Student', { term: 'gus21' }))).toBe('UNAUTHENTICATED');
  });

  it('seedStudents (GET /seed) solo SUPERADMIN y carga los 40 estudiantes del curso', async () => {
    expect(errorCode(await t.op('SeedStudents', {}, ownerToken))).toBe('FORBIDDEN');
    const res = await t.op('SeedStudents', {}, adminToken);
    expect(res.data!.seedStudents).toEqual({ message: 'SEED EXECUTED', studentsCreated: 40 });
  });

  it('lista con paginación (limit/skip de REST) y filtros', async () => {
    const page = await t.op('Students', { pagination: { limit: 10, offset: 0 } }, ownerToken);
    expect(page.data!.students).toHaveLength(10);
    const others = await t.op('Students', { filter: { gender: 'OTHER' } }, ownerToken);
    expect(others.data!.students.map((s: { name: string }) => s.name).sort()).toEqual(['Alex', 'Ariel', 'Robin', 'Sam']);
    const inactive = await t.op('Students', { filter: { isActive: false } }, ownerToken);
    expect(inactive.data!.students).toHaveLength(2);
  });

  it('busca por id, nombre (sin mayúsculas) o apodo, como GET /student/:term', async () => {
    const byNick = await t.op('Student', { term: 'gus21' }, ownerToken);
    expect(byNick.data!.student).toMatchObject({ name: 'Gus', nickname: 'gus21', gender: 'MALE', average: 5 });
    const byName = await t.op('Student', { term: 'JUAN PABLO' }, ownerToken);
    expect(byName.data!.student.nickname).toBe('juan_pablo34');
    const byId = await t.op('Student', { term: byNick.data!.student.id }, ownerToken);
    expect(byId.data!.student.email).toBe('gus@gmail.com');
    expect(errorCode(await t.op('Student', { term: 'nadie99' }, ownerToken))).toBe('NOT_FOUND');
  });

  it('crea un estudiante con notas y genera el apodo', async () => {
    const res = await t.op(
      'CreateStudent',
      {
        input: {
          name: 'Ana Maria',
          age: 22,
          email: 'ANA.MARIA@test.dev',
          gender: 'FEMALE',
          favoriteSubjects: ['Math', 'Math', 'Art'],
          grades: [
            { subject: 'Math', grade: 4 },
            { subject: 'Art', grade: 5 },
          ],
        },
      },
      ownerToken,
    );
    expect(res.errors).toBeUndefined();
    expect(res.data!.createStudent).toMatchObject({
      nickname: 'ana_maria22',
      email: 'ana.maria@test.dev',
      isActive: true,
      favoriteSubjects: ['Math', 'Art'],
      average: 4.5,
    });
    expect(res.data!.createStudent.grades).toHaveLength(2);
    studentId = res.data!.createStudent.id;
  });

  it('valida la entrada y rechaza duplicados', async () => {
    const bad = await t.op(
      'CreateStudent',
      { input: { name: 'X', age: -1, email: 'no', gender: 'MALE', grades: [{ subject: 'Math', grade: 9 }] } },
      ownerToken,
    );
    expect(errorCode(bad)).toBe('BAD_USER_INPUT');
    const fields = Object.keys(bad.errors![0]!.extensions.fieldErrors as object);
    expect(fields).toEqual(expect.arrayContaining(['name', 'age', 'email', 'grades.0.grade']));

    const repeated = await t.op(
      'CreateStudent',
      {
        input: {
          name: 'Repe',
          age: 30,
          email: 'repe@test.dev',
          gender: 'MALE',
          grades: [
            { subject: 'Math', grade: 3 },
            { subject: 'math', grade: 4 },
          ],
        },
      },
      ownerToken,
    );
    expect(errorCode(repeated)).toBe('BAD_USER_INPUT');

    const dupEmail = await t.op(
      'CreateStudent',
      { input: { name: 'Otro Gus', age: 40, email: 'gus@gmail.com', gender: 'MALE' } },
      ownerToken,
    );
    expect(errorCode(dupEmail)).toBe('CONFLICT');
  });

  it('actualiza combinando notas por asignatura (PATCH /student/:id) y recalcula el apodo', async () => {
    const res = await t.op(
      'UpdateStudent',
      {
        id: studentId,
        input: {
          age: 23,
          grades: [
            { subject: 'math', grade: 2 },
            { subject: 'History', grade: 5 },
          ],
        },
      },
      ownerToken,
    );
    expect(res.errors).toBeUndefined();
    const s = res.data!.updateStudent;
    expect(s.nickname).toBe('ana_maria23');
    const grades = Object.fromEntries(s.grades.map((g: { subject: string; grade: number }) => [g.subject, g.grade]));
    expect(grades).toEqual({ Art: 5, History: 5, Math: 2 });
    expect(s.average).toBe(4);

    const renamed = await t.op('UpdateStudent', { id: studentId, input: { nickname: 'Anita' } }, ownerToken);
    expect(renamed.data!.updateStudent.nickname).toBe('anita23');
    expect(errorCode(await t.op('UpdateStudent', { id: studentId, input: {} }, ownerToken))).toBe('BAD_USER_INPUT');
  });

  it('solo SUPERADMIN elimina estudiantes (DELETE /student/:id, rol admin)', async () => {
    expect(errorCode(await t.op('DeleteStudent', { id: studentId }, ownerToken))).toBe('FORBIDDEN');
    const res = await t.op('DeleteStudent', { id: studentId }, adminToken);
    expect(res.data!.deleteStudent.success).toBe(true);
    expect(errorCode(await t.op('Student', { term: studentId }, ownerToken))).toBe('NOT_FOUND');
  });
});

describe('Reacciones a comentarios', () => {
  let commentId: string;
  let reactionId: string;

  beforeAll(async () => {
    const assigneeId = (await t.op('Me', {}, assigneeToken)).data!.me.id;
    const project = await t.op('CreateProject', { input: { name: 'Proyecto reacciones' } }, ownerToken);
    const task = await t.op(
      'CreateTask',
      { input: { projectId: project.data!.createProject.id, title: 'Tarea con comentarios', assigneeId } },
      ownerToken,
    );
    const comment = await t.op(
      'CreateComment',
      { input: { taskId: task.data!.createTask.id, content: '¿Qué opinan?' } },
      ownerToken,
    );
    commentId = comment.data!.createComment.id;
  });

  it('exige autenticación', async () => {
    expect(errorCode(await t.op('ReactToComment', { input: { commentId, type: 'LIKE' } }))).toBe('UNAUTHENTICATED');
  });

  it('quien puede ver la tarea reacciona; reaccionar otra vez cambia el tipo', async () => {
    const first = await t.op('ReactToComment', { input: { commentId, type: 'LIKE' } }, assigneeToken);
    expect(first.errors).toBeUndefined();
    reactionId = first.data!.reactToComment.id;
    expect(first.data!.reactToComment.comment).toMatchObject({
      myReaction: 'LIKE',
      reactionSummary: [{ type: 'LIKE', count: 1 }],
    });

    const changed = await t.op('ReactToComment', { input: { commentId, type: 'LOVE' } }, assigneeToken);
    expect(changed.data!.reactToComment.id).toBe(reactionId);
    expect(changed.data!.reactToComment.type).toBe('LOVE');

    await t.op('ReactToComment', { input: { commentId, type: 'LOVE' } }, ownerToken);
    const list = await t.op('Reactions', { commentId }, ownerToken);
    expect(list.data!.reactions).toHaveLength(2);
    const loves = await t.op('Reactions', { commentId, type: 'LIKE' }, ownerToken);
    expect(loves.data!.reactions).toHaveLength(0);
  });

  it('los comentarios exponen el resumen y la reacción propia', async () => {
    const res = await t.raw(
      'query($id: ID!) { comments(taskId: $id) { reactionSummary { type count } myReaction reactions { type } } }',
      { id: (await t.op('MyTasks', {}, assigneeToken)).data!.myTasks[0].id },
      assigneeToken,
    );
    expect(res.data!.comments[0]).toMatchObject({ reactionSummary: [{ type: 'LOVE', count: 2 }], myReaction: 'LOVE' });
  });

  it('un usuario sin acceso a la tarea no puede reaccionar ni ver reacciones', async () => {
    expect(errorCode(await t.op('ReactToComment', { input: { commentId, type: 'WOW' } }, outsiderToken))).toBe('FORBIDDEN');
    expect(errorCode(await t.op('Reactions', { commentId }, outsiderToken))).toBe('FORBIDDEN');
  });

  it('valida el comentario y el tipo', async () => {
    expect(errorCode(await t.op('ReactToComment', { input: { commentId: 'x', type: 'LIKE' } }, ownerToken))).toBe(
      'BAD_USER_INPUT',
    );
    const missing = await t.op(
      'ReactToComment',
      { input: { commentId: '00000000-0000-4000-8000-000000000000', type: 'LIKE' } },
      ownerToken,
    );
    expect(errorCode(missing)).toBe('NOT_FOUND');
    expect(errorCode(await t.op('ReactToComment', { input: { commentId, type: 'HATE' } }, ownerToken))).toBe(
      'BAD_USER_INPUT',
    );
  });

  it('solo el autor o un SUPERADMIN eliminan una reacción', async () => {
    expect(errorCode(await t.op('DeleteReaction', { id: reactionId }, ownerToken))).toBe('FORBIDDEN');
    const removed = await t.op('RemoveReaction', { commentId }, ownerToken);
    expect(removed.data!.removeReaction.success).toBe(true);
    expect(errorCode(await t.op('RemoveReaction', { commentId }, ownerToken))).toBe('NOT_FOUND');
    const byAdmin = await t.op('DeleteReaction', { id: reactionId }, adminToken);
    expect(byAdmin.data!.deleteReaction.success).toBe(true);
    const left = await t.op('Reactions', { commentId }, ownerToken);
    expect(left.data!.reactions).toHaveLength(0);
  });

  it('al eliminar el comentario se eliminan sus reacciones', async () => {
    await t.op('ReactToComment', { input: { commentId, type: 'WOW' } }, assigneeToken);
    const del = await t.op('DeleteComment', { id: commentId }, ownerToken);
    expect(del.data!.deleteComment.success).toBe(true);
    expect(errorCode(await t.op('Reactions', { commentId }, ownerToken))).toBe('NOT_FOUND');
  });
});
