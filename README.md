# Taller GraphQL — Backend Node.js + TypeScript

API **GraphQL** para la gestión de **usuarios**, **proyectos** (módulo 1), **tareas** (módulo 2, vinculadas a proyectos y a usuarios) y **comentarios** sobre tareas, con autenticación **JWT** y autorización por **roles** (`SUPERADMIN`, `REGULAR`).

Es la traducción a GraphQL de una API REST de gestión de usuarios y comentarios: se conservan las operaciones CRUD, la autenticación y los roles, y se aprovecha GraphQL para pedir en una sola petición exactamente los datos relacionados que se necesitan (proyecto → tareas → asignado → comentarios → autor), sin sobrecarga de campos ni múltiples viajes al servidor.

| | |
|---|---|
| **Endpoint** | `POST /graphql` (Apollo Sandbox en `GET /graphql` desde el navegador) |
| **Salud** | `GET /health` → `{ "status": "ok", "database": "up" }` |
| **Despliegue en la nube (AWS, HTTPS)** | <https://d1bvoxqizdf9fc.cloudfront.net/graphql> · salud: <https://d1bvoxqizdf9fc.cloudfront.net/health> (ver [Despliegue](#despliegue-en-la-nube)) |
| **Archivo de revisión** | [`postman/GraphQL-Workshop.postman_collection.json`](postman/GraphQL-Workshop.postman_collection.json) y [`operations/operations.graphql`](operations/operations.graphql) |

---

## Tabla de contenido

1. [Tecnologías](#tecnologías)
2. [Configuración y ejecución](#configuración-y-ejecución)
3. [Estructura del proyecto](#estructura-del-proyecto)
4. [Roles y reglas de autorización](#roles-y-reglas-de-autorización)
5. [Esquema GraphQL: operaciones y tipos de entrada](#esquema-graphql-operaciones-y-tipos-de-entrada)
6. [Fragments](#fragments)
7. [Manejo de errores](#manejo-de-errores)
8. [Validaciones](#validaciones)
9. [Revisión de funcionalidades (Postman y pruebas)](#revisión-de-funcionalidades-postman-y-pruebas)
10. [Despliegue en la nube](#despliegue-en-la-nube)
11. [Pendientes, limitaciones y dificultades](#pendientes-limitaciones-y-dificultades)

---

## Tecnologías

- **Node.js 24** y **TypeScript 5** (modo `strict`).
- **Apollo Server 5** sobre **Express 5** (`@as-integrations/express5`).
- **PostgreSQL 16** con **TypeORM**.
- **jsonwebtoken** (HS256) y **bcryptjs** para autenticación.
- **zod** para validación de entradas y de variables de entorno.
- **DataLoader** para evitar el problema N+1 en relaciones.
- **graphql-codegen** para generar los tipos TypeScript de los resolvers a partir del esquema.
- **Vitest** + **Supertest** para pruebas de integración.

## Configuración y ejecución

### Requisitos

- Node.js 20 o superior (probado con 24) y npm.
- Docker (para PostgreSQL local) o cualquier instancia PostgreSQL accesible.

### Pasos

```bash
# 1. Instalar dependencias
npm install

# 2. Variables de entorno
cp .env.example .env        # en PowerShell: Copy-Item .env.example .env
#    Edite JWT_SECRET (mínimo 32 caracteres) y, si quiere, el SUPERADMIN inicial.

# 3. Levantar PostgreSQL local (puerto 5435)
npm run db:up

# 4. (Opcional) cargar datos de demostración
npm run seed

# 5. Ejecutar en desarrollo (recarga automática)
npm run dev
#    o compilar y ejecutar como en producción
npm run build && npm start
```

Abra <http://localhost:4000/graphql> en el navegador para usar **Apollo Sandbox** (explorador con autocompletado y documentación del esquema). Para operaciones protegidas agregue el encabezado `Authorization: Bearer <token>`.

### Variables de entorno

| Variable | Descripción | Por defecto |
|---|---|---|
| `PORT` | Puerto HTTP | `4000` |
| `NODE_ENV` | `development` / `test` / `production` (en producción se ocultan detalles internos de errores) | `development` |
| `DATABASE_URL` | Cadena de conexión PostgreSQL (tiene prioridad sobre `DB_*`) | — |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Conexión por partes | ver `.env.example` |
| `DB_SSL` | `true` para proveedores que exigen SSL | `false` |
| `JWT_SECRET` | Secreto de firma del JWT (**obligatorio**, ≥ 32 caracteres) | — |
| `JWT_EXPIRES_IN` | Vigencia del token | `1h` |
| `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | SUPERADMIN que se crea al arrancar si no existe | `admin@workshop.dev` / `Admin123*` |
| `SEED_DEMO_DATA` | `true` carga datos de demostración al arrancar | `false` |
| `CORS_ORIGIN` | Orígenes permitidos separados por coma, o `*` | `*` |

### Scripts

| Script | Uso |
|---|---|
| `npm run dev` | Servidor en modo desarrollo con recarga |
| `npm run build` / `npm start` | Compilar a `dist/` y ejecutar |
| `npm run seed` | Datos de demostración (idempotente) |
| `npm test` | Pruebas de integración (requiere `npm run db:test:up`) |
| `npm run typecheck` | Verificación de tipos |
| `npm run codegen` | Regenera `src/graphql/generated/types.ts` desde el esquema |
| `npm run postman` | Regenera la colección de Postman desde `operations/operations.graphql` |

### Usuarios de demostración (`npm run seed` o `SEED_DEMO_DATA=true`)

| Correo | Contraseña | Rol |
|---|---|---|
| `admin@workshop.dev` | `Admin123*` (o `SEED_ADMIN_PASSWORD`) | SUPERADMIN |
| `ana@workshop.dev` | `Demo1234*` | REGULAR (dueña del proyecto «Sitio web corporativo») |
| `luis@workshop.dev` | `Demo1234*` | REGULAR (dueño de «App móvil», asignado a una tarea de Ana) |

> Cambie estas contraseñas en cualquier despliegue público.

## Estructura del proyecto

```
src/
├── index.ts                 # Arranque: BD, SUPERADMIN inicial, servidor HTTP
├── app.ts                   # Express + Apollo Server (/graphql, /health, depth limit, formatError)
├── config/env.ts            # Variables de entorno validadas con zod
├── auth/
│   ├── middleware.ts        # Middleware Express: verifica el JWT y deja req.auth
│   ├── guards.ts            # requireAuth / requireRole (autorización en resolvers)
│   ├── jwt.ts               # Firma y verificación (HS256, issuer, audience, expiración)
│   └── password.ts          # Hash bcrypt
├── database/
│   ├── data-source.ts       # Conexión TypeORM
│   ├── entities/            # User, Project, Task, Comment y enums
│   └── seed.ts              # SUPERADMIN inicial y datos de demostración
├── errors/index.ts          # Errores tipados y formatError
├── validation/schemas.ts    # Esquemas zod de cada input
├── services/                # Lógica de negocio y reglas de autorización por módulo
└── graphql/
    ├── typeDefs.ts          # Esquema SDL
    ├── resolvers.ts         # Resolvers (delgados, delegan en servicios)
    ├── loaders.ts           # DataLoaders por petición
    ├── context.ts           # Contexto: usuario actual, loaders, servicios
    ├── scalars.ts           # Escalar DateTime
    └── generated/types.ts   # Tipos generados por graphql-codegen
operations/operations.graphql  # Todas las operaciones del cliente, con fragments
postman/                        # Colección de Postman (generada)
tests/                          # Pruebas de integración
```

**Flujo de una petición:** `Express` → `authMiddleware` (verifica el JWT) → `Apollo Server` → `buildContext` (carga el usuario desde la BD) → resolver → servicio (`validate` con zod + `requireAuth`/`requireRole` + reglas de propiedad) → TypeORM. Las relaciones se resuelven con DataLoaders.

## Roles y reglas de autorización

Toda operación, excepto `register` y `login`, exige un JWT válido. El usuario se vuelve a cargar desde la base de datos en cada petición: si se elimina o cambia de rol, el token anterior deja de otorgar esos permisos de inmediato.

| Recurso | REGULAR | SUPERADMIN |
|---|---|---|
| **Usuarios** – listar / consultar | ✅ | ✅ |
| **Usuarios** – crear / modificar / eliminar | ❌ `FORBIDDEN` | ✅ (no puede eliminarse a sí mismo, cambiar su propio rol ni dejar el sistema sin SUPERADMIN) |
| `user.projects` / `user.assignedTasks` | Solo los propios | Cualquiera |
| **Proyectos** – CRUD | Solo sus proyectos | Cualquier proyecto; puede crearlos o transferirlos a otro usuario (`ownerId`) |
| **Tareas** – CRUD | En sus proyectos | En cualquier proyecto |
| **Tareas** – asignado | Puede ver la tarea y cambiar **solo** su `status` | — |
| **Comentarios** – leer / crear | Si puede ver la tarea (dueño del proyecto o asignado) | ✅ |
| **Comentarios** – editar | Solo el autor | Solo el autor |
| **Comentarios** – eliminar | El autor o el dueño del proyecto (moderación) | ✅ |

El registro público siempre crea usuarios `REGULAR`: el input `RegisterInput` no tiene campo `role`.

## Esquema GraphQL: operaciones y tipos de entrada

El esquema completo está en [`src/graphql/typeDefs.ts`](src/graphql/typeDefs.ts) y se puede explorar con introspección desde Apollo Sandbox.

### Tipos de salida

- `User { id name email role projects assignedTasks createdAt updatedAt }`
- `Project { id name description status owner tasks(status) taskCount createdAt updatedAt }`
- `Task { id title description status priority dueDate project assignee comments createdAt updatedAt }`
- `Comment { id content author task createdAt updatedAt }`
- `AuthPayload { token expiresIn user }` · `DeletePayload { id success message }`
- Enums: `Role (SUPERADMIN, REGULAR)`, `ProjectStatus (PLANNED, ACTIVE, COMPLETED, ARCHIVED)`, `TaskStatus (TODO, IN_PROGRESS, DONE)`, `TaskPriority (LOW, MEDIUM, HIGH)`. Escalar `DateTime` (ISO-8601).

### Queries

| Operación | Argumentos | Devuelve | Acceso |
|---|---|---|---|
| `me` | — | `User!` | Autenticado |
| `users` | `filter: UserFilter { search, role }`, `pagination: PaginationInput { limit, offset }` | `[User!]!` | Autenticado |
| `user` | `id: ID!` | `User!` | Autenticado |
| `projects` | `filter: ProjectFilter { status, search, ownerId }`, `pagination` | `[Project!]!` | Propios / todos (SUPERADMIN) |
| `project` | `id: ID!` | `Project!` | Dueño o SUPERADMIN |
| `tasks` | `projectId: ID!`, `status: TaskStatus` | `[Task!]!` | Dueño del proyecto o SUPERADMIN |
| `task` | `id: ID!` | `Task!` | Dueño, asignado o SUPERADMIN |
| `myTasks` | `status: TaskStatus` | `[Task!]!` | Autenticado (tareas asignadas a él) |
| `comments` | `taskId: ID!` | `[Comment!]!` | Quien puede ver la tarea |

### Mutations

| Operación | Input | Devuelve | Acceso |
|---|---|---|---|
| `register` | `RegisterInput { name!, email!, password! }` | `AuthPayload!` | Público |
| `login` | `LoginInput { email!, password! }` | `AuthPayload!` | Público |
| `createUser` | `CreateUserInput { name!, email!, password!, role = REGULAR }` | `User!` | SUPERADMIN |
| `updateUser` | `id`, `UpdateUserInput { name, email, password, role }` | `User!` | SUPERADMIN |
| `deleteUser` | `id` | `DeletePayload!` | SUPERADMIN |
| `createProject` | `CreateProjectInput { name!, description, status = PLANNED, ownerId* }` | `Project!` | Autenticado (*`ownerId` solo SUPERADMIN) |
| `updateProject` | `id`, `UpdateProjectInput { name, description, status, ownerId* }` | `Project!` | Dueño o SUPERADMIN |
| `deleteProject` | `id` | `DeletePayload!` (borra sus tareas y comentarios) | Dueño o SUPERADMIN |
| `createTask` | `CreateTaskInput { projectId!, title!, description, status = TODO, priority = MEDIUM, dueDate, assigneeId }` | `Task!` | Dueño del proyecto o SUPERADMIN |
| `updateTask` | `id`, `UpdateTaskInput { title, description, status, priority, dueDate, assigneeId }` (`assigneeId: null` desasigna) | `Task!` | Dueño/SUPERADMIN; el asignado solo `status` |
| `deleteTask` | `id` | `DeletePayload!` | Dueño del proyecto o SUPERADMIN |
| `createComment` | `CreateCommentInput { taskId!, content! }` | `Comment!` | Quien puede ver la tarea |
| `updateComment` | `id`, `UpdateCommentInput { content! }` | `Comment!` | Autor |
| `deleteComment` | `id` | `DeletePayload!` | Autor, dueño del proyecto o SUPERADMIN |

### Ejemplo con HTTP

```bash
curl -X POST http://localhost:4000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation($i: LoginInput!){ login(input:$i){ token user { name role } } }","variables":{"i":{"email":"admin@workshop.dev","password":"Admin123*"}}}'
```

```graphql
# Con el token en Authorization: Bearer <token>
query {
  projects {
    name
    taskCount
    tasks(status: IN_PROGRESS) {
      title
      assignee { name }
      comments { content author { name } }
    }
  }
}
```

## Fragments

[`operations/operations.graphql`](operations/operations.graphql) contiene todas las operaciones del cliente construidas con **fragments reutilizables**, para no repetir selecciones de campos:

| Fragment | Tipo | Reutiliza | Se usa en |
|---|---|---|---|
| `UserBasic` | `User` | — | Todos los lugares donde aparece un usuario anidado (dueño, asignado, autor) |
| `UserDetail` | `User` | `UserBasic` | `Me`, `Users`, `User`, `CreateUser`, `UpdateUser`, `AuthResult` |
| `Timestamps` | `Project` | — | `ProjectSummary` |
| `ProjectSummary` | `Project` | `UserBasic`, `Timestamps` | `Projects`, `CreateProject`, `UpdateProject`, `UserWithWork` |
| `ProjectDetail` | `Project` | `ProjectSummary`, `TaskSummary` | `Project` |
| `TaskSummary` | `Task` | `UserBasic` | `Tasks`, `MyTasks`, `CreateTask`, `UpdateTask` |
| `TaskDetail` | `Task` | `TaskSummary`, `CommentDetail` | `Task` |
| `CommentDetail` | `Comment` | `UserBasic` | `Comments`, `CreateComment`, `UpdateComment` |
| `AuthResult` | `AuthPayload` | `UserDetail` | `Register`, `Login` |
| `DeleteResult` | `DeletePayload` | — | Todas las mutaciones `delete*` |

Así, agregar un campo a `UserBasic` lo agrega automáticamente en todas las operaciones que muestran usuarios. Una prueba automatizada valida que el archivo completo sea válido contra el esquema, y la colección de Postman se genera desde él incluyendo en cada request solo los fragments que esa operación usa (`graphql.separateOperations`).

## Manejo de errores

Todos los errores siguen el formato estándar de GraphQL e incluyen un **código estable** en `extensions.code` y el estado HTTP equivalente en `extensions.httpStatus`:

```json
{
  "errors": [{
    "message": "Los datos enviados no son válidos",
    "path": ["register"],
    "extensions": {
      "code": "BAD_USER_INPUT",
      "httpStatus": 400,
      "fieldErrors": {
        "email": ["Correo electrónico inválido"],
        "password": ["La contraseña debe tener al menos 8 caracteres"]
      }
    }
  }],
  "data": null
}
```

| `code` | Cuándo |
|---|---|
| `UNAUTHENTICATED` | Sin token, token inválido/expirado/firmado con otro secreto, usuario del token eliminado, credenciales incorrectas |
| `FORBIDDEN` | Rol insuficiente o recurso de otro usuario |
| `BAD_USER_INPUT` | Validación de entrada fallida (`fieldErrors` por campo), UUID mal formado, paginación fuera de rango |
| `NOT_FOUND` | El recurso no existe |
| `CONFLICT` | Correo ya registrado (también se traduce la violación `UNIQUE` de PostgreSQL) |
| `GRAPHQL_PARSE_FAILED` / `GRAPHQL_VALIDATION_FAILED` | Sintaxis inválida, campos inexistentes, profundidad de consulta mayor a 8 |
| `INTERNAL_SERVER_ERROR` | Error inesperado; en producción el mensaje se reemplaza por uno genérico y nunca se envía el stack trace |

Implementación: [`src/errors/index.ts`](src/errors/index.ts) define clases tipadas (`AuthenticationError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `ValidationError`) y la función `formatError` de Apollo, que además traduce errores de zod y de PostgreSQL.

## Validaciones

Además de la validación de tipos de GraphQL, cada input se valida con **zod** ([`src/validation/schemas.ts`](src/validation/schemas.ts)):

- **Correo**: formato válido, se normaliza a minúsculas y sin espacios.
- **Contraseña**: 8–72 caracteres, con mayúscula, minúscula y número.
- **Nombres y títulos**: se recortan espacios; longitudes mínimas y máximas (usuario 2–100, proyecto 3–120, tarea 3–150, comentario 1–2000).
- **Ids**: deben ser UUID válidos; `ownerId`/`assigneeId` deben existir.
- **Updates**: deben traer al menos un campo; no se acepta `null` en campos obligatorios.
- **Paginación**: `limit` entre 1 y 100, `offset` ≥ 0.
- **DateTime**: ISO-8601 válido.
- **Consultas**: profundidad máxima 8 y cuerpo JSON de hasta 100 kB.

## Revisión de funcionalidades (Postman y pruebas)

### Colección de Postman

1. Importe [`postman/GraphQL-Workshop.postman_collection.json`](postman/GraphQL-Workshop.postman_collection.json).
2. La variable de colección `baseUrl` ya apunta al despliegue en AWS (`https://d1bvoxqizdf9fc.cloudfront.net`). Complete `adminPassword` con la contraseña del SUPERADMIN de ese despliegue (se entrega aparte).
   - Para probar en local: `baseUrl` = `http://localhost:4000` y `adminPassword` = `Admin123*` (o su `SEED_ADMIN_PASSWORD`).
3. En local, asegúrese de tener los datos de demostración (`npm run seed` o `SEED_DEMO_DATA=true`); en la nube ya están cargados.
4. Ejecute la colección completa con **Run collection**: los scripts guardan tokens e ids automáticamente.

Carpetas: *Autenticación* → *Usuarios* → *Proyectos* → *Tareas* → *Comentarios* → *Manejo de errores y autorización* → *Limpieza* (35 requests, cada uno con pruebas).

### Pruebas automatizadas

```bash
npm run db:test:up   # PostgreSQL desechable en el puerto 5436
npm test
```

36 pruebas de integración que levantan la app real sobre una base limpia: autenticación JWT (tokens falsificados, expirados), roles, CRUD de cada módulo, reglas de propiedad, validaciones, códigos de error, límite de profundidad, y la ejecución completa de la colección de Postman. GitHub Actions las ejecuta en cada push ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Despliegue en la nube

### Despliegue actual: Amazon EC2 (AWS, región us-east-2)

La API está desplegada en **<https://d1bvoxqizdf9fc.cloudfront.net/graphql>** (Apollo Sandbox se abre en esa URL desde el navegador). Las peticiones por `http://` se redirigen a `https://`.

```
Cliente ──HTTPS──▶ Amazon CloudFront ──HTTP (solo IPs de CloudFront)──▶ EC2 :80 ──▶ contenedor api ──▶ contenedor postgres
```

| Elemento | Detalle |
|---|---|
| Cómputo | 1 instancia EC2 `t3.micro` con Amazon Linux 2023 y disco gp3 cifrado de 8 GB |
| Contenedores | `api` (imagen construida con el [`Dockerfile`](Dockerfile)) y `postgres` (PostgreSQL 16 con volumen persistente), en una red Docker privada; la base **no** se expone a Internet |
| HTTPS | Distribución de **Amazon CloudFront** con su certificado TLS por defecto (`*.cloudfront.net`), redirección HTTP→HTTPS, sin caché (política `CachingDisabled`) y reenvío de encabezados, query y cuerpo al origen (`AllViewerExceptHostHeader`) para que `Authorization` llegue a la API |
| Red | El security group de la instancia solo acepta el puerto 80 desde la lista de prefijos administrada de CloudFront (`com.amazonaws.global.cloudfront.origin-facing`): la IP de la instancia **no** es accesible directamente desde Internet |
| Secretos | `JWT_SECRET` y la contraseña de la base se generan aleatoriamente en la instancia; la contraseña del SUPERADMIN (`admin@workshop.dev`) **no es la por defecto** y se entrega aparte |
| Datos | `SEED_DEMO_DATA=true`: existen los usuarios demo `ana@workshop.dev` y `luis@workshop.dev` (`Demo1234*`) |
| Automatización | [`deploy/ec2-user-data.sh`](deploy/ec2-user-data.sh): instala Docker, clona este repositorio, construye la imagen y arranca los contenedores |

La colección de Postman ya trae `baseUrl` = `https://d1bvoxqizdf9fc.cloudfront.net`; solo falta completar `adminPassword` con la contraseña del SUPERADMIN entregada. La colección completa (35 requests) fue ejecutada por HTTPS contra este despliegue sin fallos.

> El origen de CloudFront es el nombre DNS público de la instancia: si la instancia se detiene y vuelve a iniciar, ese nombre cambia y hay que actualizar el origen de la distribución.

### Alternativa: Railway

El proyecto incluye también [`railway.json`](railway.json). Pasos en **Railway**:

1. *New Project* → *Deploy from GitHub repo* → seleccionar este repositorio.
2. Agregar un servicio **PostgreSQL** (*New* → *Database* → *PostgreSQL*).
3. En el servicio de la API, variables:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `JWT_SECRET` = un valor aleatorio largo
   - `NODE_ENV` = `production`
   - `SEED_ADMIN_PASSWORD` = una contraseña propia
   - `SEED_DEMO_DATA` = `true` (opcional, para la colección de Postman)
4. *Settings* → *Networking* → *Generate Domain*. La API queda en `https://<dominio>/graphql` y el healthcheck en `/health`.

La misma imagen funciona en Render, Fly.io u otro servicio de contenedores con cualquier PostgreSQL gestionado (`DB_SSL=true` si el proveedor lo exige).

## Pendientes, limitaciones y dificultades

**No desarrollado / limitaciones conocidas**

- **Migraciones**: el esquema de la base se crea con `synchronize` de TypeORM a partir de las entidades. Es suficiente para el taller, pero en un sistema real se usarían migraciones versionadas.
- **Paginación** por `limit`/`offset`; no se implementó paginación por cursores (Relay connections).
- **Sin refresh tokens ni revocación de sesión (logout)**: el JWT vale hasta que expira (`JWT_EXPIRES_IN`), aunque deja de servir en cuanto el usuario se elimina, y los cambios de rol aplican de inmediato.
- **Sin rate limiting** en `login`; se mitiga con bcrypt y mensajes genéricos, pero en producción convendría limitar intentos.
- **Sin suscripciones** (tiempo real) de GraphQL.
- **Sin dominio propio**: el HTTPS usa el dominio y certificado por defecto de CloudFront (`*.cloudfront.net`). El tramo CloudFront→EC2 va por HTTP dentro de AWS, restringido a las IPs de CloudFront. Para producción convendría además una base gestionada (Amazon RDS) con respaldos en lugar de PostgreSQL en la misma instancia.
- Los usuarios regulares no pueden editar su propio perfil: según el enunciado, solo el SUPERADMIN modifica usuarios.

**Dificultades encontradas**

- **Problema N+1**: resolver relaciones campo por campo (p. ej. el autor de cada comentario) generaba una consulta por elemento. Se resolvió con DataLoaders por petición.
- **Autorización a nivel de campo**: en GraphQL un usuario puede «navegar» a datos ajenos por relaciones (p. ej. `task → project → tasks`). Se añadieron reglas en los resolvers de campo (`Project.tasks` filtra para asignados; `User.projects` es privado).
- **Login sin romper con tokens vencidos**: el middleware no rechaza la petición si el token es inválido, para que `login`/`register` sigan funcionando; el error se informa solo cuando la operación requiere autenticación.
- **Primer despliegue en EC2**: el contenedor de la API se reiniciaba en bucle. Revisando el log de arranque de la instancia se encontró que el `umask 077` usado al crear el archivo de secretos quedaba activo para el `git clone`, y el usuario `node` del contenedor no podía leer `package.json`. Se limitó el `umask` a un subshell y se hizo que el healthcheck de PostgreSQL use TCP.
- **Tipado de resolvers**: se usó graphql-codegen con *mappers* a las entidades de TypeORM para que los resolvers estén fuertemente tipados sin duplicar interfaces a mano.
