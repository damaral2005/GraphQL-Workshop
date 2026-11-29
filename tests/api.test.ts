import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSchema, parse, validate } from 'graphql';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { typeDefs } from '../src/graphql/typeDefs';
import { ADMIN, errorCode, setup, type TestContext } from './helpers';

let t: TestContext;
let adminToken: string;
let aliceToken: string;
let bobToken: string;
let aliceId: string;
let bobId: string;

const ALICE = { name: 'Alice', email: 'alice@test.dev', password: 'Alice1234' };
const BOB = { name: 'Bob', email: 'BOB@Test.dev ', password: 'Bob12345' };

beforeAll(async () => {
  t = await setup();
  adminToken = await t.login(ADMIN.email, ADMIN.password);
});

afterAll(async () => {
  await t?.close();
});

describe('Archivo de operaciones y fragments', () => {
  it('todas las operaciones son válidas contra el esquema', () => {
    const doc = parse(readFileSync(join(__dirname, '..', 'operations', 'operations.graphql'), 'utf8'));
    const errors = validate(buildSchema(typeDefs), doc);
    expect(errors.map((e) => e.message)).toEqual([]);
    const fragments = doc.definitions.filter((d) => d.kind === 'FragmentDefinition');
    expect(fragments.length).toBeGreaterThanOrEqual(8);
  });
});

describe('Autenticación (JWT)', () => {
  it('registra usuarios como REGULAR y normaliza el correo', async () => {
    const a = await t.op('Register', { input: ALICE });
    expect(a.errors).toBeUndefined();
    expect(a.data!.register.user.role).toBe('REGULAR');
    expect(a.data!.register.token).toEqual(expect.any(String));
    aliceToken = a.data!.register.token;
    aliceId = a.data!.register.user.id;

    const b = await t.op('Register', { input: BOB });
    expect(b.data!.register.user.email).toBe('bob@test.dev');
    bobToken = b.data!.register.token;
    bobId = b.data!.register.user.id;
  });

  it('rechaza correos duplicados con CONFLICT', async () => {
    const res = await t.op('Register', { input: ALICE });
    expect(errorCode(res)).toBe('CONFLICT');
  });

  it('valida la entrada del registro con detalle por campo', async () => {
    const res = await t.op('Register', { input: { name: 'X', email: 'no-es-correo', password: 'debil' } });
    expect(errorCode(res)).toBe('BAD_USER_INPUT');
    const fieldErrors = res.errors![0]!.extensions.fieldErrors as Record<string, string[]>;
    expect(Object.keys(fieldErrors).sort()).toEqual(['email', 'name', 'password']);
  });

  it('no permite inyectar el rol al registrarse', async () => {
    const res = await t.raw(
      'mutation { register(input: { name: "Eve", email: "eve@test.dev", password: "Eve12345", role: SUPERADMIN }) { token } }',
    );
    expect(errorCode(res)).toBe('GRAPHQL_VALIDATION_FAILED');
  });

  it('inicia sesión y rechaza credenciales incorrectas con mensaje genérico', async () => {
    expect(await t.login(ALICE.email, ALICE.password)).toEqual(expect.any(String));
    const wrong = await t.op('Login', { input: { email: ALICE.email, password: 'Incorrecta1' } });
    const unknown = await t.op('Login', { input: { email: 'nadie@test.dev', password: 'Incorrecta1' } });
    expect(errorCode(wrong)).toBe('UNAUTHENTICATED');
    expect(wrong.errors![0]!.message).toBe(unknown.errors![0]!.message);
  });

  it('exige autenticación para operaciones protegidas', async () => {
    const res = await t.op('Me');
    expect(errorCode(res)).toBe('UNAUTHENTICATED');
  });

  it('rechaza tokens inválidos, con otro algoritmo o expirados', async () => {
    expect(errorCode(await t.op('Me', {}, 'basura'))).toBe('UNAUTHENTICATED');

    const forged = jwt.sign({ role: 'SUPERADMIN' }, 'otro-secreto-de-al-menos-32-caracteres!!', { subject: aliceId });
    expect(errorCode(await t.op('Me', {}, forged))).toBe('UNAUTHENTICATED');

    const expired = jwt.sign({ role: 'REGULAR' }, process.env.JWT_SECRET!, {
      subject: aliceId,
      issuer: 'graphql-workshop',
      audience: 'graphql-workshop-clients',
      expiresIn: -10,
    });
    const res = await t.op('Me', {}, expired);
    expect(errorCode(res)).toBe('UNAUTHENTICATED');
    expect(res.errors![0]!.message).toMatch(/expirado/);
  });

  it('devuelve el usuario autenticado sin exponer la contraseña', async () => {
    const res = await t.op('Me', {}, aliceToken);
    expect(res.data!.me.email).toBe(ALICE.email);
    const leak = await t.raw('{ me { passwordHash } }', {}, aliceToken);
    expect(errorCode(leak)).toBe('GRAPHQL_VALIDATION_FAILED');
  });
});

describe('Gestión de usuarios y roles', () => {
  let tempUserId: string;

  it('cualquier usuario autenticado lista usuarios con filtros y paginación', async () => {
    const all = await t.op('Users', {}, aliceToken);
    expect(all.data!.users).toHaveLength(3);
    const admins = await t.op('Users', { filter: { role: 'SUPERADMIN' } }, aliceToken);
    expect(admins.data!.users).toHaveLength(1);
    const search = await t.op('Users', { filter: { search: 'ali' } }, aliceToken);
    expect(search.data!.users.map((u: { name: string }) => u.name)).toEqual(['Alice']);
    const page = await t.op('Users', { pagination: { limit: 1, offset: 1 } }, aliceToken);
    expect(page.data!.users).toHaveLength(1);
    const bad = await t.op('Users', { pagination: { limit: 1000 } }, aliceToken);
    expect(errorCode(bad)).toBe('BAD_USER_INPUT');
  });

  it('solo SUPERADMIN crea usuarios', async () => {
    const input = { name: 'Temporal', email: 'temp@test.dev', password: 'Temp1234', role: 'REGULAR' };
    expect(errorCode(await t.op('CreateUser', { input }, aliceToken))).toBe('FORBIDDEN');
    const res = await t.op('CreateUser', { input }, adminToken);
    expect(res.data!.createUser.email).toBe('temp@test.dev');
    tempUserId = res.data!.createUser.id;
  });

  it('solo SUPERADMIN modifica usuarios', async () => {
    const input = { name: 'Temporal Editado' };
    expect(errorCode(await t.op('UpdateUser', { id: tempUserId, input }, aliceToken))).toBe('FORBIDDEN');
    const res = await t.op('UpdateUser', { id: tempUserId, input: { ...input, role: 'SUPERADMIN' } }, adminToken);
    expect(res.data!.updateUser).toMatchObject({ name: 'Temporal Editado', role: 'SUPERADMIN' });
  });

  it('el cambio de rol aplica de inmediato aunque el token sea anterior', async () => {
    const token = await t.login('temp@test.dev', 'Temp1234');
    await t.op('UpdateUser', { id: tempUserId, input: { role: 'REGULAR' } }, adminToken);
    const res = await t.op('CreateUser', { input: { name: 'Otro', email: 'x@test.dev', password: 'Xx123456' } }, token);
    expect(errorCode(res)).toBe('FORBIDDEN');
  });

  it('valida actualizaciones vacías, ids mal formados e inexistentes', async () => {
    expect(errorCode(await t.op('UpdateUser', { id: tempUserId, input: {} }, adminToken))).toBe('BAD_USER_INPUT');
    expect(errorCode(await t.op('User', { id: 'no-es-uuid' }, adminToken))).toBe('BAD_USER_INPUT');
    expect(errorCode(await t.op('User', { id: '00000000-0000-4000-8000-000000000000' }, adminToken))).toBe('NOT_FOUND');
  });

  it('protege al último SUPERADMIN y a la propia cuenta', async () => {
    const me = await t.op('Me', {}, adminToken);
    const adminId = me.data!.me.id;
    expect(errorCode(await t.op('DeleteUser', { id: adminId }, adminToken))).toBe('FORBIDDEN');
    expect(errorCode(await t.op('UpdateUser', { id: adminId, input: { role: 'REGULAR' } }, adminToken))).toBe('FORBIDDEN');
  });

  it('solo SUPERADMIN elimina usuarios; el token del eliminado deja de servir', async () => {
    const token = await t.login('temp@test.dev', 'Temp1234');
    expect(errorCode(await t.op('DeleteUser', { id: tempUserId }, aliceToken))).toBe('FORBIDDEN');
    const res = await t.op('DeleteUser', { id: tempUserId }, adminToken);
    expect(res.data!.deleteUser).toMatchObject({ id: tempUserId, success: true });
    expect(errorCode(await t.op('Me', {}, token))).toBe('UNAUTHENTICATED');
  });
});

describe('Proyectos (módulo 1), tareas (módulo 2) y comentarios', () => {
  let aliceProjectId: string;
  let bobProjectId: string;
  let taskId: string;
  let commentId: string;

  it('un usuario crea sus propios proyectos', async () => {
    const res = await t.op('CreateProject', { input: { name: 'Proyecto de Alice', description: 'Demo' } }, aliceToken);
    expect(res.errors).toBeUndefined();
    expect(res.data!.createProject).toMatchObject({ status: 'PLANNED', taskCount: 0, owner: { id: aliceId } });
    aliceProjectId = res.data!.createProject.id;

    const bob = await t.op('CreateProject', { input: { name: 'Proyecto de Bob', status: 'ACTIVE' } }, bobToken);
    bobProjectId = bob.data!.createProject.id;
  });

  it('un usuario regular no crea proyectos a nombre de otro; el SUPERADMIN sí', async () => {
    const input = { name: 'Ajeno', ownerId: bobId };
    expect(errorCode(await t.op('CreateProject', { input }, aliceToken))).toBe('FORBIDDEN');
    const res = await t.op('CreateProject', { input }, adminToken);
    expect(res.data!.createProject.owner.id).toBe(bobId);
  });

  it('valida la entrada de proyectos', async () => {
    const res = await t.op('CreateProject', { input: { name: 'ab' } }, aliceToken);
    expect(errorCode(res)).toBe('BAD_USER_INPUT');
    expect(res.errors![0]!.extensions.fieldErrors).toHaveProperty('name');
  });

  it('cada usuario regular ve solo sus proyectos; el SUPERADMIN ve todos', async () => {
    const alice = await t.op('Projects', {}, aliceToken);
    expect(alice.data!.projects.map((p: { id: string }) => p.id)).toEqual([aliceProjectId]);
    const admin = await t.op('Projects', {}, adminToken);
    expect(admin.data!.projects).toHaveLength(3);
    const filtered = await t.op('Projects', { filter: { ownerId: bobId, status: 'ACTIVE' } }, adminToken);
    expect(filtered.data!.projects).toHaveLength(1);
    expect(errorCode(await t.op('Projects', { filter: { ownerId: bobId } }, aliceToken))).toBe('FORBIDDEN');
  });

  it('no permite ver, editar ni eliminar proyectos ajenos', async () => {
    expect(errorCode(await t.op('Project', { id: bobProjectId }, aliceToken))).toBe('FORBIDDEN');
    expect(errorCode(await t.op('UpdateProject', { id: bobProjectId, input: { name: 'Hackeado' } }, aliceToken))).toBe(
      'FORBIDDEN',
    );
    expect(errorCode(await t.op('DeleteProject', { id: bobProjectId }, aliceToken))).toBe('FORBIDDEN');
  });

  it('el dueño y el SUPERADMIN actualizan proyectos', async () => {
    const own = await t.op('UpdateProject', { id: aliceProjectId, input: { status: 'ACTIVE' } }, aliceToken);
    expect(own.data!.updateProject.status).toBe('ACTIVE');
    const admin = await t.op('UpdateProject', { id: bobProjectId, input: { description: 'Revisado' } }, adminToken);
    expect(admin.data!.updateProject.description).toBe('Revisado');
  });

  it('crea tareas vinculadas al proyecto y asignadas a otro usuario', async () => {
    const res = await t.op(
      'CreateTask',
      {
        input: {
          projectId: aliceProjectId,
          title: 'Primera tarea',
          priority: 'HIGH',
          dueDate: '2026-12-31T23:59:00.000Z',
          assigneeId: bobId,
        },
      },
      aliceToken,
    );
    expect(res.errors).toBeUndefined();
    expect(res.data!.createTask).toMatchObject({
      status: 'TODO',
      priority: 'HIGH',
      dueDate: '2026-12-31T23:59:00.000Z',
      assignee: { id: bobId },
    });
    taskId = res.data!.createTask.id;

    await t.op('CreateTask', { input: { projectId: aliceProjectId, title: 'Segunda tarea' } }, aliceToken);
  });

  it('no permite crear tareas en proyectos ajenos ni con asignado inexistente', async () => {
    const foreign = await t.op('CreateTask', { input: { projectId: bobProjectId, title: 'Intruso' } }, aliceToken);
    expect(errorCode(foreign)).toBe('FORBIDDEN');
    const ghost = await t.op(
      'CreateTask',
      { input: { projectId: aliceProjectId, title: 'Fantasma', assigneeId: '00000000-0000-4000-8000-000000000000' } },
      aliceToken,
    );
    expect(errorCode(ghost)).toBe('BAD_USER_INPUT');
    const badDate = await t.op(
      'CreateTask',
      { input: { projectId: aliceProjectId, title: 'Fecha', dueDate: 'mañana' } },
      aliceToken,
    );
    expect(badDate.errors).toBeDefined();
  });

  it('consulta el proyecto con sus tareas anidadas (relación entre módulos)', async () => {
    const res = await t.op('Project', { id: aliceProjectId }, aliceToken);
    expect(res.data!.project.taskCount).toBe(2);
    expect(res.data!.project.tasks).toHaveLength(2);
    const todo = await t.op('Tasks', { projectId: aliceProjectId, status: 'TODO' }, aliceToken);
    expect(todo.data!.tasks).toHaveLength(2);
  });

  it('el usuario asignado ve la tarea y solo puede cambiar su estado', async () => {
    const mine = await t.op('MyTasks', {}, bobToken);
    expect(mine.data!.myTasks.map((x: { id: string }) => x.id)).toEqual([taskId]);

    const view = await t.op('Task', { id: taskId }, bobToken);
    expect(view.data!.task.project.id).toBe(aliceProjectId);

    const status = await t.op('UpdateTask', { id: taskId, input: { status: 'IN_PROGRESS' } }, bobToken);
    expect(status.data!.updateTask.status).toBe('IN_PROGRESS');

    const title = await t.op('UpdateTask', { id: taskId, input: { title: 'Cambiado por Bob' } }, bobToken);
    expect(errorCode(title)).toBe('FORBIDDEN');
    expect(errorCode(await t.op('DeleteTask', { id: taskId }, bobToken))).toBe('FORBIDDEN');
  });

  it('un asignado que navega a project.tasks solo ve sus tareas', async () => {
    const res = await t.raw(
      'query($id: ID!) { task(id: $id) { project { tasks { id } } } }',
      { id: taskId },
      bobToken,
    );
    expect(res.data!.task.project.tasks.map((x: { id: string }) => x.id)).toEqual([taskId]);
  });

  it('la privacidad de user.projects se respeta', async () => {
    const own = await t.op('UserWithWork', { id: bobId }, bobToken);
    expect(own.data!.user.assignedTasks).toHaveLength(1);
    const other = await t.op('UserWithWork', { id: bobId }, aliceToken);
    expect(errorCode(other)).toBe('FORBIDDEN');
    const admin = await t.op('UserWithWork', { id: bobId }, adminToken);
    expect(admin.data!.user.projects.length).toBeGreaterThanOrEqual(2);
  });

  it('el dueño desasigna una tarea enviando assigneeId null', async () => {
    const res = await t.op('UpdateTask', { id: taskId, input: { assigneeId: null, priority: 'LOW' } }, aliceToken);
    expect(res.data!.updateTask).toMatchObject({ assignee: null, priority: 'LOW' });
    await t.op('UpdateTask', { id: taskId, input: { assigneeId: bobId } }, aliceToken);
  });

  it('comentarios: crear, listar, editar (solo autor) y eliminar', async () => {
    const created = await t.op('CreateComment', { input: { taskId, content: '  Hola equipo  ' } }, bobToken);
    expect(created.data!.createComment).toMatchObject({ content: 'Hola equipo', author: { id: bobId } });
    commentId = created.data!.createComment.id;

    await t.op('CreateComment', { input: { taskId, content: 'Gracias' } }, aliceToken);
    const list = await t.op('Comments', { taskId }, aliceToken);
    expect(list.data!.comments).toHaveLength(2);

    const detail = await t.op('Task', { id: taskId }, aliceToken);
    expect(detail.data!.task.comments).toHaveLength(2);

    expect(errorCode(await t.op('UpdateComment', { id: commentId, input: { content: 'X' } }, aliceToken))).toBe(
      'FORBIDDEN',
    );
    const edited = await t.op('UpdateComment', { id: commentId, input: { content: 'Editado' } }, bobToken);
    expect(edited.data!.updateComment.content).toBe('Editado');

    expect(errorCode(await t.op('CreateComment', { input: { taskId, content: '   ' } }, bobToken))).toBe(
      'BAD_USER_INPUT',
    );

    // El dueño del proyecto puede moderar (eliminar) comentarios de otros.
    const removed = await t.op('DeleteComment', { id: commentId }, aliceToken);
    expect(removed.data!.deleteComment.success).toBe(true);
  });

  it('un usuario sin relación con la tarea no puede verla ni comentarla', async () => {
    const reg = await t.op('Register', { input: { name: 'Carol', email: 'carol@test.dev', password: 'Carol123' } });
    const carol = reg.data!.register.token;
    expect(errorCode(await t.op('Task', { id: taskId }, carol))).toBe('FORBIDDEN');
    expect(errorCode(await t.op('Comments', { taskId }, carol))).toBe('FORBIDDEN');
    expect(errorCode(await t.op('CreateComment', { input: { taskId, content: 'Hola' } }, carol))).toBe('FORBIDDEN');
  });

  it('elimina tareas y proyectos en cascada', async () => {
    const delTask = await t.op('DeleteTask', { id: taskId }, aliceToken);
    expect(delTask.data!.deleteTask.success).toBe(true);
    expect(errorCode(await t.op('Task', { id: taskId }, aliceToken))).toBe('NOT_FOUND');

    const delProject = await t.op('DeleteProject', { id: aliceProjectId }, aliceToken);
    expect(delProject.data!.deleteProject.success).toBe(true);
    expect(errorCode(await t.op('Project', { id: aliceProjectId }, aliceToken))).toBe('NOT_FOUND');

    const adminDel = await t.op('DeleteProject', { id: bobProjectId }, adminToken);
    expect(adminDel.data!.deleteProject.success).toBe(true);
  });
});

describe('Robustez y manejo de errores', () => {
  it('rechaza consultas demasiado profundas', async () => {
    const deep =
      '{ me { projects { tasks { project { tasks { project { tasks { project { tasks { id } } } } } } } } } }';
    const res = await t.raw(deep, {}, aliceToken);
    expect(res.errors).toBeDefined();
    expect(res.errors![0]!.message).toMatch(/depth/i);
  });

  it('informa errores de sintaxis y campos inexistentes', async () => {
    expect(errorCode(await t.raw('{ me { ', {}, aliceToken))).toBe('GRAPHQL_PARSE_FAILED');
    expect(errorCode(await t.raw('{ noExiste }', {}, aliceToken))).toBe('GRAPHQL_VALIDATION_FAILED');
  });

  it('expone un endpoint de salud', async () => {
    const res = await request(t.app).get('/health');
    expect(res.body).toEqual({ status: 'ok', database: 'up' });
  });
});
