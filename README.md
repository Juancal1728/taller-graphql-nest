# Taller GraphQL con NestJS

Migración de la API REST `2026-2-parcial-final-api` a GraphQL (code-first) con NestJS 11, TypeORM y PostgreSQL. Incluye la lógica de negocio de MealMap (macros, plan semanal, nevera y lista de compras) y la relación entre proyectos, estudiantes y comentarios con reacciones.

- Endpoint GraphQL en producción: https://taller-graphql-nest.onrender.com/graphql
- Endpoint GraphQL en local: `http://localhost:9000/graphql`.
- Sandbox de Apollo: el mismo endpoint, abierto en el navegador.
- Mapeo completo REST → GraphQL: [docs/mapeo-rest-graphql.md](docs/mapeo-rest-graphql.md).
- Plan, decisiones y cumplimiento de la guía: [docs/proceso-y-plan.md](docs/proceso-y-plan.md).

## Requisitos

- Node.js 24
- pnpm 11. La versión queda fijada en `package.json`; con Corepack basta `corepack enable`.
- Docker, para PostgreSQL local.

## Inicio rápido

```bash
corepack enable
pnpm install
cp .env.example .env
docker compose up -d --wait db
pnpm run start:dev
```

PostgreSQL queda en el puerto `5433` (base `compunet3_final`). Las tablas se crean al arrancar, porque `DB_SYNC=true`.

## Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | Sí, en local | Conexión a PostgreSQL. |
| `DATABASE_URL` | Sí, en Render | Cadena de conexión completa. Si existe, reemplaza a las variables `DB_*`. |
| `DB_SSL` | No | `true` activa SSL. Render lo necesita. |
| `DB_SYNC` | No | `true` crea o ajusta las tablas al arrancar. Por defecto activo. |
| `JWT_SECRET` | Sí | Secreto para firmar los tokens (expiran en 1 hora). |
| `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` | Recomendadas | Crean el superadmin al arrancar, o le asignan el rol si la cuenta ya existe. Es idempotente. |
| `CORS_ORIGIN` | No | Orígenes permitidos para el navegador, separados por coma. Sin valor, ningún origen cruzado está permitido. |
| `PORT` | No | Puerto del servidor. Por defecto `9000`. |

## Autenticación y roles

1. `signup` crea una cuenta con rol `user`. No se puede elegir otro rol al registrarse.
2. `login` devuelve `{ token, user }`. El token va en la cabecera `Authorization: Bearer <token>`.
3. Los roles son `superadmin` y `user`. Solo un superadmin puede crear usuarios con otro rol (`createUser`, `updateUser`).
4. El superadmin inicial se crea desde `SUPERADMIN_EMAIL` y `SUPERADMIN_PASSWORD`. No hay una forma pública de crear un superadmin.

| Rol | Puede |
| --- | --- |
| `superadmin` | Administrar usuarios, programas, estudiantes (eliminar), el seed y cualquier proyecto o comentario. |
| `user` | Crear estudiantes, gestionar sus propios proyectos, comentar, reaccionar, usar su nevera y su plan semanal. |

Los permisos se verifican con `@Auth(...)`, que combina el guard JWT con el guard de rol. El usuario autenticado se obtiene con `@GetUser()`.

## Operaciones

La tabla resume las operaciones principales. La lista completa, con equivalencias REST, está en [docs/mapeo-rest-graphql.md](docs/mapeo-rest-graphql.md).

| Operación | Rol requerido | Tipo |
| --- | --- | --- |
| `signup(signupInput)` | Público | Mutación |
| `login(loginInput)` | Público | Mutación |
| `me` | Autenticado | Consulta |
| `createUser`, `updateUser`, `deleteUser` | superadmin | Mutación |
| `createProgram`, `bulkCreatePrograms`, `assignStudents` | superadmin | Mutación |
| `programs(paginationInput)`, `program(id)` | Autenticado | Consulta |
| `createStudent`, `updateStudent` | Autenticado | Mutación |
| `removeStudent(id)` | superadmin | Mutación |
| `students(paginationInput)`, `student(term)` | Autenticado | Consulta |
| `createClub(createClubInput)` | Autenticado | Mutación |
| `clubs(paginationInput)` | Autenticado (el superadmin ve todos) | Consulta |
| `club(id)` | Dueño o superadmin | Consulta |
| `updateClub`, `deleteClub(id)` | Dueño o superadmin | Mutación |
| `addClubMembers(id, addMembersInput)` | Dueño o superadmin | Mutación |
| `addComment(createCommentInput)` | Autenticado | Mutación |
| `commentsByClub(clubId, paginationInput)` | Autenticado | Consulta |
| `updateComment`, `deleteComment` | Autor o superadmin | Mutación |
| `reactToComment(commentId, type)`, `removeReaction(commentId)` | Autenticado | Mutación |
| `categories`, `ingredients`, `recipes`, `recipe(id)` | Autenticado | Consulta |
| `updateMacroGoals`, `generateMealPlan`, `currentMealPlan`, `shoppingList` | Autenticado | Mutación o consulta |
| `fridgeItems`, `fridgeSuggestions(maxMissing)` | Autenticado | Consulta |
| `addFridgeIngredient`, `removeFridgeIngredient` | Autenticado | Mutación |
| `runSeed` | superadmin | Mutación (borra estudiantes, programas y proyectos, y recarga datos de ejemplo) |

## Reglas de entrada

- Los IDs son UUID. Un ID con otro formato responde `BAD_REQUEST`.
- La paginación usa `paginationInput: { limit, skip }`. `limit` va de 1 a 100 y, si se omite, son 10 registros. `skip` es 0 o más.
- Los correos se validan con formato de correo.
- Los campos desconocidos en un input se rechazan (`forbidNonWhitelisted`).

Ejemplo de consulta paginada:

```graphql
query Proyectos {
  clubs(paginationInput: { limit: 5, skip: 0 }) {
    id
    name
    members { id fullName }
  }
}
```

## Fragments

Los fragments reutilizables están en [docs/operations/fragments.graphql](docs/operations/fragments.graphql): `UserBasic`, `CommentFields`, `IngredientFields`, `RecipeCard`, `MealPlanFields` y `ShoppingFields`. La colección de Postman los usa en las peticiones.

## Errores

Las respuestas GraphQL siempre son HTTP 200 con un arreglo `errors`. Cada error trae `message` y `extensions.code`.

| Código | Cuándo ocurre | Ejemplo |
| --- | --- | --- |
| `UNAUTHENTICATED` | Falta el token, no es válido o el login falla | `me` sin cabecera `Authorization` |
| `FORBIDDEN` | El rol no alcanza, o no eres dueño del recurso | Un `user` ejecuta `createUser` |
| `NOT_FOUND` | El recurso no existe | `deleteComment` con un UUID inexistente |
| `BAD_REQUEST` | Un input no pasa la validación | `signup` con un correo inválido |
| `CONFLICT` | Choca con un dato único | Un correo de estudiante o un nombre de proyecto repetido |
| `GRAPHQL_VALIDATION_FAILED` | La consulta no coincide con el esquema | Un campo que no existe |
| `INTERNAL_SERVER_ERROR` | Error no previsto. El mensaje es genérico; la traza solo se muestra fuera de producción | — |

## Postman

Colección: [postman/taller-graphql-nest.postman_collection.json](postman/taller-graphql-nest.postman_collection.json). Variables: `baseUrl`, `email`, `password` y `memberEmail`. Para las peticiones de superadmin, inicia sesión con una cuenta `superadmin`.

## Despliegue en Render

1. En Render: **New > Blueprint** y conecta este repositorio. `render.yaml` crea la base y el servicio.
2. Cuando Render pida `SUPERADMIN_EMAIL` y `SUPERADMIN_PASSWORD`, escríbelos ahí. No van en el repositorio.
3. El build ejecuta `corepack enable && pnpm install --frozen-lockfile && pnpm run build`, y el servicio arranca con `pnpm run start:prod`.
4. Si la base ya existía con los roles anteriores (`super-user`, `teacher`, `admin`), bórrala y créala de nuevo: los valores de roles cambiaron.
5. Servicio desplegado en https://taller-graphql-nest.onrender.com (GraphQL en `/graphql`).

## Scripts

| Comando | Qué hace |
| --- | --- |
| `pnpm run start:dev` | Modo watch |
| `pnpm run build` | Compila a `dist/` |
| `pnpm run start:prod` | Ejecuta el build compilado |
| `pnpm test` | Pruebas unitarias (Jest, 46 pruebas) |
| `pnpm run test:e2e` | Pruebas end-to-end contra el endpoint (27 pruebas). Necesita PostgreSQL y una base limpia: `docker compose down -v && docker compose up -d --wait db` |
| `pnpm run lint` | ESLint con corrección automática |
| `pnpm run format` | Prettier |

## Pendientes y dificultades

- **Versiones de Nest.** Se usa `@nestjs/apollo` 13 con NestJS 11. La versión 14 pide NestJS 12 como peer, y subir Nest quedó fuera de este taller.
- **pnpm 11 y scripts de build.** pnpm 11 ignora `pnpm.onlyBuiltDependencies`; la aprobación de `bcrypt`, `@parcel/watcher` y `@apollo/protobufjs` vive en `pnpm-workspace.yaml` (`allowBuilds`).
- **Sincronización del esquema.** `DB_SYNC=true` es práctico para el taller; en un proyecto real se usarían migraciones.
- **Despliegue.** Desplegado en Render con el blueprint de `render.yaml`. Revisar el Sandbox y la colección de Postman contra la URL pública.
