/**
 * Genera la colección de Postman (postman/GraphQL-Workshop.postman_collection.json)
 * a partir de operations/operations.graphql. Cada request contiene solo la
 * operación y los fragments que necesita (graphql.separateOperations), así el
 * archivo de operaciones es la única fuente de verdad.
 *
 * Uso: npm run postman
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, print, separateOperations } from 'graphql';

const root = join(__dirname, '..');
const ops = separateOperations(parse(readFileSync(join(root, 'operations', 'operations.graphql'), 'utf8')));

type TokenVar = 'adminToken' | 'token' | 'luisToken' | null;

interface Step {
  /** Nombre visible en Postman. */
  name: string;
  /** Operación del archivo operations.graphql (o consulta literal en `query`). */
  operation?: string;
  query?: string;
  variables?: Record<string, unknown>;
  auth: TokenVar;
  /** Código de error esperado; si no se indica, se espera éxito. */
  expectError?: string;
  /** Guarda un valor de la respuesta en una variable de colección: [variable, ruta en data]. */
  save?: [string, string][];
  description?: string;
}

const steps: Record<string, Step[]> = {
  '1. Autenticación': [
    {
      name: 'Login SUPERADMIN',
      operation: 'Login',
      variables: { input: { email: '{{adminEmail}}', password: '{{adminPassword}}' } },
      auth: null,
      save: [['adminToken', 'login.token']],
      description: 'Inicia sesión con el SUPERADMIN inicial (variables SEED_ADMIN_*).',
    },
    {
      name: 'Register (usuario REGULAR)',
      operation: 'Register',
      variables: { input: { name: 'Usuario Postman', email: 'postman-{{$timestamp}}@workshop.dev', password: 'Postman123' } },
      auth: null,
      save: [
        ['token', 'register.token'],
        ['myUserId', 'register.user.id'],
      ],
      description: 'Registro público: siempre crea un usuario REGULAR y devuelve su JWT.',
    },
    {
      name: 'Login usuario demo (Luis)',
      operation: 'Login',
      variables: { input: { email: 'luis@workshop.dev', password: 'Demo1234*' } },
      auth: null,
      save: [
        ['luisToken', 'login.token'],
        ['luisId', 'login.user.id'],
      ],
      description: 'Requiere haber ejecutado `npm run seed` (datos de demostración).',
    },
    { name: 'Me', operation: 'Me', auth: 'token' },
  ],
  '2. Usuarios': [
    { name: 'Listar usuarios', operation: 'Users', variables: { pagination: { limit: 10, offset: 0 } }, auth: 'token' },
    { name: 'Buscar usuarios por rol', operation: 'Users', variables: { filter: { role: 'SUPERADMIN' } }, auth: 'token' },
    { name: 'Obtener usuario', operation: 'User', variables: { id: '{{luisId}}' }, auth: 'token' },
    {
      name: 'Crear usuario (SUPERADMIN)',
      operation: 'CreateUser',
      variables: { input: { name: 'Creado por admin', email: 'admin-made-{{$timestamp}}@workshop.dev', password: 'Created123', role: 'REGULAR' } },
      auth: 'adminToken',
      save: [['userId', 'createUser.id']],
    },
    {
      name: 'Actualizar usuario (SUPERADMIN)',
      operation: 'UpdateUser',
      variables: { id: '{{userId}}', input: { name: 'Nombre actualizado' } },
      auth: 'adminToken',
    },
    {
      name: 'Proyectos y tareas de un usuario (SUPERADMIN)',
      operation: 'UserWithWork',
      variables: { id: '{{luisId}}' },
      auth: 'adminToken',
    },
    {
      name: 'Eliminar usuario (SUPERADMIN)',
      operation: 'DeleteUser',
      variables: { id: '{{userId}}' },
      auth: 'adminToken',
    },
  ],
  '3. Proyectos': [
    {
      name: 'Crear proyecto',
      operation: 'CreateProject',
      variables: { input: { name: 'Proyecto desde Postman', description: 'Creado para revisar el CRUD', status: 'ACTIVE' } },
      auth: 'token',
      save: [['projectId', 'createProject.id']],
    },
    {
      name: 'Listar mis proyectos',
      operation: 'Projects',
      variables: { filter: { status: 'ACTIVE' }, pagination: { limit: 20 } },
      auth: 'token',
    },
    { name: 'Listar todos los proyectos (SUPERADMIN)', operation: 'Projects', auth: 'adminToken' },
    { name: 'Obtener proyecto con tareas', operation: 'Project', variables: { id: '{{projectId}}' }, auth: 'token' },
    {
      name: 'Actualizar proyecto',
      operation: 'UpdateProject',
      variables: { id: '{{projectId}}', input: { description: 'Descripción actualizada', status: 'COMPLETED' } },
      auth: 'token',
    },
  ],
  '4. Tareas': [
    {
      name: 'Crear tarea asignada a Luis',
      operation: 'CreateTask',
      variables: {
        input: {
          projectId: '{{projectId}}',
          title: 'Tarea desde Postman',
          description: 'Revisar la API',
          priority: 'HIGH',
          dueDate: '2026-12-15T17:00:00.000Z',
          assigneeId: '{{luisId}}',
        },
      },
      auth: 'token',
      save: [['taskId', 'createTask.id']],
    },
    { name: 'Tareas del proyecto', operation: 'Tasks', variables: { projectId: '{{projectId}}' }, auth: 'token' },
    { name: 'Detalle de tarea', operation: 'Task', variables: { id: '{{taskId}}' }, auth: 'token' },
    { name: 'Mis tareas asignadas (Luis)', operation: 'MyTasks', auth: 'luisToken' },
    {
      name: 'Asignado cambia el estado (Luis)',
      operation: 'UpdateTask',
      variables: { id: '{{taskId}}', input: { status: 'IN_PROGRESS' } },
      auth: 'luisToken',
    },
    {
      name: 'Actualizar tarea (dueño)',
      operation: 'UpdateTask',
      variables: { id: '{{taskId}}', input: { priority: 'MEDIUM', title: 'Tarea revisada' } },
      auth: 'token',
    },
  ],
  '5. Comentarios': [
    {
      name: 'Comentar tarea (Luis)',
      operation: 'CreateComment',
      variables: { input: { taskId: '{{taskId}}', content: 'Ya empecé con esta tarea' } },
      auth: 'luisToken',
      save: [['commentId', 'createComment.id']],
    },
    { name: 'Listar comentarios', operation: 'Comments', variables: { taskId: '{{taskId}}' }, auth: 'token' },
    {
      name: 'Editar comentario (autor)',
      operation: 'UpdateComment',
      variables: { id: '{{commentId}}', input: { content: 'Avance: 50%' } },
      auth: 'luisToken',
    },
  ],
  '6. Reacciones': [
    {
      name: 'Reaccionar a comentario (dueño)',
      operation: 'ReactToComment',
      variables: { input: { commentId: '{{commentId}}', type: 'LIKE' } },
      auth: 'token',
      save: [['reactionId', 'reactToComment.id']],
      description: 'Crea la reacción del usuario autenticado; si ya existía, cambia su tipo.',
    },
    {
      name: 'Cambiar reacción (dueño)',
      operation: 'ReactToComment',
      variables: { input: { commentId: '{{commentId}}', type: 'LOVE' } },
      auth: 'token',
    },
    {
      name: 'Reaccionar (Luis, asignado)',
      operation: 'ReactToComment',
      variables: { input: { commentId: '{{commentId}}', type: 'LAUGH' } },
      auth: 'luisToken',
    },
    { name: 'Listar reacciones', operation: 'Reactions', variables: { commentId: '{{commentId}}' }, auth: 'token' },
    {
      name: 'Filtrar reacciones por tipo',
      operation: 'Reactions',
      variables: { commentId: '{{commentId}}', type: 'LOVE' },
      auth: 'token',
    },
    { name: 'Quitar mi reacción (Luis)', operation: 'RemoveReaction', variables: { commentId: '{{commentId}}' }, auth: 'luisToken' },
    {
      name: 'Eliminar reacción por id (SUPERADMIN)',
      operation: 'DeleteReaction',
      variables: { id: '{{reactionId}}' },
      auth: 'adminToken',
    },
    { name: 'Eliminar comentario', operation: 'DeleteComment', variables: { id: '{{commentId}}' }, auth: 'luisToken' },
  ],
  '7. Estudiantes (traducción de la API REST /student)': [
    {
      name: 'Seed de estudiantes (REST: GET /seed) — SUPERADMIN',
      operation: 'SeedStudents',
      auth: 'adminToken',
      description: 'Borra todos los estudiantes y carga los 40 del seed de la API REST del curso.',
    },
    {
      name: 'Listar estudiantes (REST: GET /student?limit&skip)',
      operation: 'Students',
      variables: { pagination: { limit: 10, offset: 0 } },
      auth: 'token',
    },
    {
      name: 'Filtrar estudiantes activos de género OTHER',
      operation: 'Students',
      variables: { filter: { isActive: true, gender: 'OTHER' } },
      auth: 'token',
    },
    {
      name: 'Buscar por apodo (REST: GET /student/:term)',
      operation: 'Student',
      variables: { term: 'gus21' },
      auth: 'token',
    },
    { name: 'Buscar por nombre', operation: 'Student', variables: { term: 'Juan Pablo' }, auth: 'token' },
    {
      name: 'Crear estudiante (REST: POST /student)',
      operation: 'CreateStudent',
      variables: {
        input: {
          name: 'Estudiante Postman',
          age: 20,
          email: 'student-{{$timestamp}}@workshop.dev',
          gender: 'FEMALE',
          nickname: 'postman{{$timestamp}}',
          favoriteSubjects: ['Math', 'Programming'],
          grades: [
            { subject: 'Math', grade: 4 },
            { subject: 'Programming', grade: 5 },
          ],
        },
      },
      auth: 'token',
      save: [['studentId', 'createStudent.id']],
    },
    { name: 'Buscar por id', operation: 'Student', variables: { term: '{{studentId}}' }, auth: 'token' },
    {
      name: 'Actualizar y combinar notas (REST: PATCH /student/:id)',
      operation: 'UpdateStudent',
      variables: {
        id: '{{studentId}}',
        input: {
          age: 21,
          grades: [
            { subject: 'Math', grade: 5 },
            { subject: 'History', grade: 3 },
          ],
        },
      },
      auth: 'token',
      description: 'Math cambia de nota, History se agrega y Programming se conserva.',
    },
    {
      name: 'Eliminar estudiante (REST: DELETE /student/:id) — SUPERADMIN',
      operation: 'DeleteStudent',
      variables: { id: '{{studentId}}' },
      auth: 'adminToken',
    },
  ],
  '8. Manejo de errores y autorización': [
    { name: 'Sin token → UNAUTHENTICATED', operation: 'Me', auth: null, expectError: 'UNAUTHENTICATED' },
    {
      name: 'Credenciales inválidas → UNAUTHENTICATED',
      operation: 'Login',
      variables: { input: { email: '{{adminEmail}}', password: 'Incorrecta1' } },
      auth: null,
      expectError: 'UNAUTHENTICATED',
    },
    {
      name: 'REGULAR crea usuario → FORBIDDEN',
      operation: 'CreateUser',
      variables: { input: { name: 'No permitido', email: 'nope@workshop.dev', password: 'Nope12345' } },
      auth: 'token',
      expectError: 'FORBIDDEN',
    },
    {
      name: 'Proyecto ajeno → FORBIDDEN',
      operation: 'UpdateProject',
      variables: { id: '{{projectId}}', input: { name: 'Intento de Luis' } },
      auth: 'luisToken',
      expectError: 'FORBIDDEN',
    },
    {
      name: 'Entrada inválida → BAD_USER_INPUT',
      operation: 'Register',
      variables: { input: { name: 'X', email: 'correo-malo', password: '123' } },
      auth: null,
      expectError: 'BAD_USER_INPUT',
    },
    {
      name: 'Id inexistente → NOT_FOUND',
      operation: 'Project',
      variables: { id: '00000000-0000-4000-8000-000000000000' },
      auth: 'token',
      expectError: 'NOT_FOUND',
    },
    {
      name: 'Campo inexistente → GRAPHQL_VALIDATION_FAILED',
      query: '{ me { id passwordHash } }',
      auth: 'token',
      expectError: 'GRAPHQL_VALIDATION_FAILED',
    },
    {
      name: 'REGULAR elimina estudiante → FORBIDDEN',
      operation: 'DeleteStudent',
      variables: { id: '00000000-0000-4000-8000-000000000000' },
      auth: 'token',
      expectError: 'FORBIDDEN',
    },
    {
      name: 'Nota fuera de rango → BAD_USER_INPUT',
      operation: 'CreateStudent',
      variables: { input: { name: 'Nota Mala', age: 20, email: 'nota@workshop.dev', gender: 'MALE', grades: [{ subject: 'Math', grade: 9 }] } },
      auth: 'token',
      expectError: 'BAD_USER_INPUT',
    },
    {
      name: 'Estudiante inexistente → NOT_FOUND',
      operation: 'Student',
      variables: { term: 'no-existe-99' },
      auth: 'token',
      expectError: 'NOT_FOUND',
    },
  ],
  '9. Limpieza': [
    { name: 'Eliminar tarea', operation: 'DeleteTask', variables: { id: '{{taskId}}' }, auth: 'token' },
    { name: 'Eliminar proyecto', operation: 'DeleteProject', variables: { id: '{{projectId}}' }, auth: 'token' },
  ],
};

function testScript(step: Step): string[] {
  const lines = ['const body = pm.response.json();'];
  if (step.expectError) {
    lines.push(
      `pm.test('Devuelve error ${step.expectError}', () => {`,
      '  pm.expect(body.errors, JSON.stringify(body)).to.be.an("array").that.is.not.empty;',
      `  pm.expect(body.errors[0].extensions.code).to.eql('${step.expectError}');`,
      '});',
    );
  } else {
    lines.push(
      "pm.test('Respuesta sin errores', () => {",
      '  pm.expect(body.errors, JSON.stringify(body.errors)).to.be.undefined;',
      '  pm.expect(body.data).to.be.an("object");',
      '});',
    );
  }
  for (const [variable, path] of step.save ?? []) {
    lines.push(
      `const ${variable}Value = '${path}'.split('.').reduce((o, k) => (o ? o[k] : undefined), body.data);`,
      `if (${variable}Value) pm.collectionVariables.set('${variable}', ${variable}Value);`,
    );
  }
  return lines;
}

function buildItem(step: Step) {
  const query = step.query ?? (step.operation && ops[step.operation] ? print(ops[step.operation]!) : undefined);
  if (!query) throw new Error(`Operación no encontrada: ${step.operation}`);
  const headers = [{ key: 'Content-Type', value: 'application/json' }];
  if (step.auth) headers.push({ key: 'Authorization', value: `Bearer {{${step.auth}}}` });

  return {
    name: step.name,
    event: [{ listen: 'test', script: { type: 'text/javascript', exec: testScript(step) } }],
    request: {
      method: 'POST',
      header: headers,
      body: {
        mode: 'graphql',
        graphql: { query, variables: JSON.stringify(step.variables ?? {}, null, 2) },
      },
      url: { raw: '{{baseUrl}}/graphql', host: ['{{baseUrl}}'], path: ['graphql'] },
      description: step.description ?? `Operación \`${step.operation ?? 'consulta literal'}\` de operations/operations.graphql.`,
    },
  };
}

/** URL pública del despliegue en AWS (CloudFront → EC2) y URL local de desarrollo. */
const CLOUD_URL = 'https://d1bvoxqizdf9fc.cloudfront.net';
const LOCAL_URL = 'http://localhost:4000';

const collection = {
  info: {
    name: 'GraphQL Workshop — Usuarios, Proyectos, Tareas y Comentarios',
    description:
      'Colección generada desde operations/operations.graphql (npm run postman). Ejecutar en orden con el Collection Runner. ' +
      `Por defecto apunta al despliegue en AWS (${CLOUD_URL}); para probar en local cambie \`baseUrl\` a ` +
      `${LOCAL_URL} y \`adminPassword\` a Admin123*. Antes de ejecutar, complete \`adminPassword\` con la ` +
      'contraseña del SUPERADMIN del entorno. En local requiere `npm run seed` para el usuario demo Luis.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  item: Object.entries(steps).map(([folder, items]) => ({ name: folder, item: items.map(buildItem) })),
  variable: [
    { key: 'baseUrl', value: CLOUD_URL, description: `Despliegue en AWS (HTTPS). En local: ${LOCAL_URL}` },
    { key: 'adminEmail', value: 'admin@workshop.dev' },
    {
      key: 'adminPassword',
      value: '',
      description: 'Contraseña del SUPERADMIN: la del despliegue en la nube se entrega aparte; en local es Admin123*',
    },
    ...['adminToken', 'token', 'luisToken', 'luisId', 'myUserId', 'userId', 'projectId', 'taskId', 'commentId', 'reactionId', 'studentId'].map(
      (key) => ({ key, value: '' }),
    ),
  ],
};

mkdirSync(join(root, 'postman'), { recursive: true });
const out = join(root, 'postman', 'GraphQL-Workshop.postman_collection.json');
writeFileSync(out, `${JSON.stringify(collection, null, 2)}\n`);
console.log(`Colección generada: ${out} (${Object.values(steps).flat().length} requests)`);
