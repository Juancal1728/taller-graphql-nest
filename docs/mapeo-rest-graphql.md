# Mapeo REST → GraphQL

Cada ruta del API REST original (`2026-2-parcial-final-api`) tiene su operación GraphQL equivalente. La tabla sigue el formato que pide la guía: **Endpoint REST | Método | Rol requerido | Operación GraphQL | Tipo**. Al final van las operaciones nuevas que no tienen equivalente REST y las diferencias que hay que conocer.

## Roles en el mapeo

Los roles cambiaron a los que pide la guía: `superadmin` y `user`.

| Rol REST original | Rol GraphQL | Nota |
| --- | --- | --- |
| `super-user` | `superadmin` | Administra usuarios, el seed y cualquier proyecto o comentario. |
| `admin` | `superadmin` | El superadmin cumple este papel: crea programas y elimina estudiantes. No hay un tercer rol. |
| `teacher` | `user` | Cuenta nueva por defecto. Crea estudiantes y gestiona sus propios proyectos. |

## Tabla de mapeo

"Autenticado" significa cualquier usuario con JWT válido. "Dueño" es quien creó el proyecto.

| Endpoint REST | Método | Rol requerido | Operación GraphQL | Tipo |
| --- | --- | --- | --- | --- |
| `/user/signup` | POST | Público | `signup(signupInput)` | Mutación |
| `/user/auth` | POST | Público | `login(loginInput)` | Mutación |
| `/user/private` | POST | Autenticado | `me` | Consulta |
| `/program` | POST | superadmin (antes `admin`) | `createProgram(createProgramInput)` | Mutación |
| `/program/bulk` | POST | superadmin (antes `admin`) | `bulkCreatePrograms(bulkCreateProgramInput)` | Mutación |
| `/program` | GET | Autenticado (antes público) | `programs(paginationInput)` | Consulta |
| `/program/:id` | GET | Autenticado (antes público) | `program(id)` | Consulta |
| `/program/:id/students` | PATCH | superadmin (antes `admin`) | `assignStudents(id, assignStudentsInput)` | Mutación |
| `/seed` | GET | superadmin (antes público) | `runSeed` | Mutación |
| `/student` | POST | Autenticado (antes `teacher`) | `createStudent(createStudentInput)` | Mutación |
| `/student` | GET | Autenticado (antes público) | `students(paginationInput)` | Consulta |
| `/student/:term` | GET | Autenticado (antes público) | `student(term)` | Consulta |
| `/student/:id` | PATCH | Autenticado (antes público) | `updateStudent(id, updateStudentInput)` | Mutación |
| `/student/:id` | DELETE | superadmin (antes `admin`) | `removeStudent(id)` | Mutación |
| `/club` | POST | Autenticado | `createClub(createClubInput)` | Mutación |
| `/club` | GET | Autenticado; el superadmin ve todos | `clubs(paginationInput)` | Consulta |
| `/club/:term` | GET | Dueño o superadmin | `club(id)` | Consulta |
| `/club/:id/members` | POST | Dueño o superadmin | `addClubMembers(id, addMembersInput)` | Mutación |
| `/club/:id` | DELETE | Dueño o superadmin | `deleteClub(id)` | Mutación |

## Operaciones sin equivalente REST

Vienen del port de MealMap (fase 3) y de la relación entre proyectos y comentarios (módulo 2).

| Operación GraphQL | Rol requerido | Tipo |
| --- | --- | --- |
| `users(paginationInput)` | Autenticado | Consulta |
| `createUser(createUserInput)` | superadmin | Mutación |
| `updateUser(id, updateUserInput)` | superadmin | Mutación |
| `deleteUser(id)` | superadmin; no puede borrarse a sí mismo | Mutación |
| `addComment(createCommentInput)` | Autenticado | Mutación |
| `commentsByClub(clubId, paginationInput)` | Autenticado | Consulta |
| `updateComment(id, updateCommentInput)` | Autor o superadmin | Mutación |
| `deleteComment(id)` | Autor o superadmin | Mutación |
| `reactToComment(commentId, type)` | Autenticado | Mutación |
| `removeReaction(commentId)` | Autenticado | Mutación |
| `updateMacroGoals(...)` | Autenticado | Mutación |
| `categories` | Autenticado | Consulta |
| `ingredients(paginationInput)` | Autenticado | Consulta |
| `recipes(paginationInput)` | Autenticado | Consulta |
| `recipe(id)` | Autenticado | Consulta |
| `fridgeItems` | Autenticado | Consulta |
| `addFridgeIngredient(ingredientId)` | Autenticado | Mutación |
| `removeFridgeIngredient(ingredientId)` | Autenticado | Mutación |
| `fridgeSuggestions(maxMissing)` | Autenticado | Consulta |
| `generateMealPlan` | Autenticado | Mutación |
| `currentMealPlan` | Autenticado | Consulta |
| `shoppingList` | Autenticado | Consulta |

## Diferencias que hay que conocer

- **Lecturas públicas.** En REST cualquiera leía programas, estudiantes y proyectos, y cualquiera ejecutaba el seed. En GraphQL cada lectura exige JWT y el seed exige `superadmin`.
- **Visibilidad de proyectos.** REST mostraba todos los proyectos a todos. GraphQL muestra solo los propios, salvo al superadmin, y `club(id)` responde `FORBIDDEN` para proyectos ajenos. Es una regla deliberada.
- **Búsqueda de proyectos por nombre.** `GET /club/:term` aceptaba un nombre. La consulta `club` recibe solo un UUID. Los estudiantes sí aceptan `term` (id, nombre o apodo).
- **Quién borra un proyecto.** REST lo permitía solo a `admin`. Ahora también lo puede borrar su dueño.
- **Agregar estudiantes a un proyecto.** Se portó tarde, en una segunda pasada: estaba faltando en la migración inicial. Mismas reglas: solo estudiantes existentes, sin repetir, respeta `maxMembers`, todo o nada.
- **Errores.** REST devolvía un estado HTTP. GraphQL responde HTTP 200 con un arreglo `errors`; cada error trae `message` y `extensions.code`. La tabla completa está en el README, sección «Errores».
- **Seed.** `GET /seed` pasó a ser una mutación (`runSeed`), porque borra datos.
