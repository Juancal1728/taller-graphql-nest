# Plan y proceso de desarrollo

Este documento cuenta cómo se hizo el taller: el plan, las decisiones, lo que se verificó y lo que todavía no cumple la guía del docente. Es el registro honesto del estado del proyecto, no una lista de logros.

## 1. Enunciado

- Taller Backend NodeJS, Universidad Icesi, docente Gustavo Adolfo González Medina.
- Fecha de entrega indicada: martes 1 de diciembre de 2026.
- Traducir una API REST de usuarios y comentarios a GraphQL con Node.js y TypeScript, manteniendo todas las funcionalidades.
- Requisitos: CRUD de usuarios (superadmin crea, modifica y elimina; cualquier autenticado lista), roles, proyectos con CRUD propio y acceso de administradores, vínculo con un módulo 2, JWT y guards, README, despliegue en la nube y colección de Postman.
- Rúbrica del enunciado: GraphQL 50 % (consultas y mutaciones 30 %, fragments 10 %, manejo de errores 10 %), calidad y TypeScript 15 %, funcionalidad y validaciones 15 %, seguridad 10 %, documentación 10 %.

## 2. Referencias usadas

| Referencia | Para qué se usó | Estado |
|---|---|---|
| App REST original (`2026-2-parcial-final-api`) | Inventario de rutas, reglas y validaciones a migrar | Leída y mapeada en [mapeo-rest-graphql.md](mapeo-rest-graphql.md) |
| MealMap (`MealMapWeb/MealMap26`) | Lógica de negocio a portar: catálogo, macros, nevera, plan semanal y lista de compras | Portada (funciones puras con pruebas) |
| Guía del docente (`LINEAMIENTOS.md`, del repo base `profe-gus/2026-2-graphql-basics`) | Reglas de estilo, roles, README, Postman y checklist de cierre | Leída. Ver la sección 6: no todo está cumplido |

## 3. Plan por fases

El plan original sigue las fases de la guía. Cada fase tuvo una verificación antes de pasar a la siguiente.

1. **Descubrimiento.** Leer la REST y mapear cada ruta a su operación GraphQL. Verificado con el mapeo y la lectura de los controladores.
2. **Base del proyecto.** NestJS 11, GraphQL code-first (`@nestjs/graphql` 13 con `@as-integrations/express5`), TypeORM con PostgreSQL 14 en Docker, `ValidationPipe` global y `formatError`. Verificado: la app arranca y `/graphql` responde.
3. **Auth y usuarios.** `signup`, `login`, JWT de una hora, roles, guard `@Auth(...)` y CRUD de usuarios. Verificado con pruebas e2e de autenticación y roles.
4. **Módulo 1: proyectos.** CRUD con dueño y acceso de administrador. Verificado con pruebas de propio, ajeno y administrador.
5. **Módulo 2 y relaciones.** Comentarios y reacciones ligados a proyectos y usuarios; estudiantes y programas; miembros de proyecto. Verificado con pruebas e2e.
6. **Errores y validaciones.** `formatError` con `extensions.code`, reglas de entrada y validación de anidados (`GradeInput`). Parcialmente verificado (ver sección 6).
7. **Fragments, Postman y README.** `docs/operations/fragments.graphql`, colección de 43 operaciones validada contra el esquema, README completo.
8. **Despliegue.** `render.yaml` (base de datos y servicio web). Pendiente: lo crea el responsable en Render.
9. **Revisión final.** Checklist de la guía (sección 6 de este documento).

Fases adicionales que surgieron durante el trabajo:

- Portar la lógica de MealMap (catálogo, macros, nevera, plan, lista de compras) con pruebas unitarias de las funciones puras y e2e de los flujos.
- Recuperar una brecha de la migración inicial: `POST /club/:id/members` no se había portado. Se agregó `addClubMembers` con las mismas reglas de la REST más validación de dueño o admin.

## 4. Decisiones y por qué

- **GraphQL code-first.** La guía lo pide, y genera `src/schema.gql` a partir de los decoradores.
- **Validación con `class-validator`** y `ValidationPipe` con `whitelist` y `forbidNonWhitelisted`, igual que la REST original.
- **Autorización en dos niveles.** El rol se valida en `@Auth(...)`. La propiedad del recurso se valida en el servicio (dueño o administrador). La guía exige los dos niveles.
- **Contraseña fuera de la respuesta.** Columna con `select: false` y sin `@Field`.
- **Lectura obligatoria de token.** Toda operación pide JWT salvo `signup` y `login`. La REST original tenía lecturas públicas; esto es un cambio deliberado y está documentado en el mapeo.
- **Superadmin por variables de entorno.** `SUPERADMIN_EMAIL` y `SUPERADMIN_PASSWORD` crean la cuenta al arrancar, de forma idempotente. Ninguna contraseña real está en el repositorio.
- **Render como proveedor.** Blueprint en `render.yaml`. El secreto de la base lo inyecta Render (`DATABASE_URL`), y `DB_SSL=true` habilita SSL.
- **Repositorio privado.** Se creó en GitHub como privado. Pasarlo a público es un comando (`gh repo edit --visibility public`).
- **Fragments en la colección.** La colección incluye solo los fragments que cada operación usa, porque GraphQL rechaza los que no se usan. La fuente de verdad está en `docs/operations/fragments.graphql`.

## 5. Verificación realizada

| Verificación | Resultado |
|---|---|
| `tsc --noEmit` | Pasa |
| `pnpm exec eslint "src/**/*.ts" "test/**/*.ts"` | Pasa (reglas `no-unsafe-*` desactivadas solo en `test/`) |
| `pnpm run build` | Pasa; genera `dist/main.js` |
| Pruebas unitarias (Jest) | 46 de 46 |
| Pruebas e2e (`node:test`, contra PostgreSQL limpio) | 27 de 27, incluidas `FORBIDDEN`, `NOT_FOUND`, el tope de paginación y `GRAPHQL_VALIDATION_FAILED` |
| Colección de Postman contra el esquema generado | 48 operaciones válidas; la única inválida es el caso de error intencional `Campo inexistente` |

Cómo repetir la verificación en local:

```bash
docker compose down -v && docker compose up -d --wait db
pnpm test
pnpm run test:e2e
pnpm run build
```

## 6. Estado frente al checklist de la guía del docente

Este apartado sigue la sección 16 de `LINEAMIENTOS.md`. ✔ = cumple. ◐ = parcial. ✘ = no cumple. ⧗ = pendiente de quien despliega.

**GraphQL (50 %)**

| Punto | Estado | Detalle |
|---|---|---|
| Todos los endpoints REST tienen equivalente | ◐ | Todos, salvo la búsqueda de proyecto por nombre (`GET /club/:term`). `club(id)` solo acepta id; está documentado en el mapeo. |
| CRUD completo con paginación en listados | ✔ | Los listados paginan con `limit` (1 a 100) y `skip`. `commentsByClub` también pagina. |
| Relaciones resueltas como campos anidados | ✔ | Autor, dueño, miembros, reacciones, ingredientes de receta y entradas del plan. |
| Fragments reutilizados en todas las operaciones documentadas | ✔ | Cada request usa los fragments que necesita, y `docs/operations/fragments.graphql` es la fuente de verdad. |
| Errores consistentes, sin stack traces expuestos | ✔ | Códigos estables (`UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `BAD_REQUEST`, `CONFLICT`, `GRAPHQL_VALIDATION_FAILED`, `INTERNAL_SERVER_ERROR`). Las trazas solo salen fuera de producción y los errores no previstos devuelven un mensaje genérico. Verificado en e2e. |

**Código y TypeScript (15 %)**

| Punto | Estado | Detalle |
|---|---|---|
| Estructura por módulos como el repo base | ◐ | Por módulo, con diferencias: `types/` solo en `fridge`; el decorador se llama `GetUser` y no `@CurrentUser()`. |
| Sin `any` nuevos, sin código muerto | ✔ | Se eliminó `test.decorator.ts`. Lint limpio. |
| Comentarios útiles, lint, format y build limpios | ✔ | Lint y build pasan; Prettier usa `singleQuote` y `trailingComma: all`. |

**Funcionalidad y validaciones (15 %)**

| Punto | Estado | Detalle |
|---|---|---|
| Todas las funcionalidades del enunciado | ✔ | Ver sección 1. |
| Validación de todos los inputs, incluidos anidados | ✔ | Los anidados se validan (`GradeInput`) y `PaginationInput.limit` tiene máximo de 100. |

**Seguridad (10 %)**

| Punto | Estado | Detalle |
|---|---|---|
| `@Auth` en todo salvo `signup` y `login` | ✔ | |
| Matriz de permisos de la guía (sección 6) | ✔ | Roles `superadmin` y `user`, verificados en e2e. |
| Contraseña nunca expuesta; secretos fuera de Git | ✔ | `.env` en `.gitignore`; `.env.example` versionado. |
| CORS acotado | ✔ | Solo los orígenes de `CORS_ORIGIN`; sin la variable, ningún origen cruzado. |
| Usuarios inactivos rechazados; rol leído de la BD | ✔ | `JwtStrategy.validate` consulta la base en cada petición. |

**Documentación y entrega (10 %)**

| Punto | Estado | Detalle |
|---|---|---|
| README completo, con lo no desarrollado y dificultades | ✔ | README en español, con pendientes y dificultades. |
| Colección de Postman con casos felices y de error | ✔ | Carpeta `Errores` con sin token, rol insuficiente, recurso inexistente, correo inválido, paginación fuera de rango y campo inexistente. Las carpetas siguen la guía: Auth, Users, Módulo 1 y Módulo 2. |
| Despliegue en la nube funcionando y probado | ⧗ | Blueprint listo con pnpm; el despliegue lo crea el responsable en Render. |
| URL del despliegue y repositorio listos | ⧗ | El repositorio existe; falta la URL del despliegue. |

## 7. Brechas frente a la guía

Resueltas en esta versión:

1. **Gestor de paquetes.** Ahora es pnpm 11, con `pnpm-lock.yaml`. `render.yaml` usa `corepack enable && pnpm install --frozen-lockfile`.
2. **Nombres de roles.** Ahora son `superadmin` y `user`. La base de datos de Render debe recrearse por este cambio.
3. **Idioma del README.** En español.
4. **Paginación de comentarios y límite máximo.** Resueltos.
5. **CORS y Apollo Sandbox.** CORS acotado con `CORS_ORIGIN`; el Sandbox queda accesible en producción (`playground: false` y el plugin de Apollo).

Pendiente:

- **Búsqueda de proyecto por nombre.** `club(id)` solo acepta id. Se documenta como decisión, no se porta.

## 8. Cómo desplegar

1. En Render: **New → Blueprint**, seleccionar `Juancal1728/taller-graphql-nest` y autorizar GitHub si lo pide.
2. Completar `SUPERADMIN_EMAIL` y `SUPERADMIN_PASSWORD` cuando Render los pida. No se guardan en el repositorio.
3. Esperar el primer despliegue (`corepack enable && pnpm install --frozen-lockfile && pnpm run build`, luego `pnpm run start:prod`).
4. Abrir `https://<servicio>.onrender.com/graphql`, ejecutar `login` con el superadmin y luego `runSeed`.
5. Cambiar `baseUrl` de la colección de Postman a la URL del despliegue y ejecutar las carpetas en orden.

## 9. Pendientes

- Crear el despliegue y registrar la URL en el README.
- Probar el Sandbox y la colección de Postman contra la URL desplegada.
