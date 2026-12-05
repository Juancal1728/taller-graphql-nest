# REST → GraphQL mapping

The original REST API (`2026-2-parcial-final-api`) is migrated operation by operation. This document lists every REST route, the GraphQL operation that replaces it, the role guard before and after, and every deliberate difference. Operations with no REST counterpart are listed at the end.

Role names are the values stored in `users.roles`: `super-user`, `admin`, `teacher`. Every new account is created with `teacher`.

## REST routes

| REST route | GraphQL operation | Roles (REST → GraphQL) | Notes |
| --- | --- | --- | --- |
| `POST /user/signup` | `mutation signup` | public → public | Always creates a `teacher`. |
| `POST /user/auth` | `mutation login` | public → public | Returns `{ user, token }`. |
| `POST /user/private` | `query me` | any authenticated → any authenticated | Replaces the test route with a useful one: returns the current user. |
| `POST /program` | `mutation createProgram` | admin → admin | |
| `POST /program/bulk` | `mutation bulkCreatePrograms` | admin → admin | All or nothing, in one transaction. |
| `GET /program` | `query programs(paginationInput)` | public → any authenticated | Paginated, ordered by name. |
| `GET /program/:id` | `query program(id)` | public → any authenticated | Includes the enrolled students. |
| `PATCH /program/:id/students` | `mutation assignStudents(id, assignStudentsInput)` | admin → admin | Keeps the students the program already has. |
| `GET /seed` | `mutation runSeed` | public → superadmin | Changed from `GET` to a mutation because it deletes and inserts data. |
| `POST /student` | `mutation createStudent` | teacher → teacher | |
| `GET /student` | `query students(paginationInput)` | public → any authenticated | |
| `GET /student/:term` | `query student(term)` | public → any authenticated | `term` is a UUID, a name, or a nickname. |
| `PATCH /student/:id` | `mutation updateStudent(id, updateStudentInput)` | public → any authenticated | Now requires a token. |
| `DELETE /student/:id` | `mutation removeStudent(id)` | admin → admin | |
| `POST /club` | `mutation createClub` | admin, teacher → any authenticated | Every account is a `teacher` by default, so the difference only matters for accounts without a role. The creator becomes the owner. |
| `GET /club` | `query clubs(paginationInput)` | public → any authenticated, **own projects only** (admins see all) | Deliberate change: a teacher no longer sees other teachers' projects. |
| `GET /club/:term` | `query club(id)` | public → any authenticated, **owner or admin only**, **by id only** | Deliberate change: lookup by name is not ported. The query takes a UUID only. |
| `POST /club/:id/members` | `mutation addClubMembers(id, addMembersInput)` | admin, teacher → admin, teacher, **plus owner or admin** | Ported late: it was missing from the first migration. Same rules: existing students only, no duplicates, `maxMembers` respected, all or nothing. |
| `DELETE /club/:id` | `mutation deleteClub(id)` | admin → **owner or admin** | Deliberate change: the owner can delete their own project. |

## Operations with no REST counterpart

These come from the MealMap port (phase 3) or from the module 2 link between projects and comments.

| GraphQL operation | Roles | Purpose |
| --- | --- | --- |
| `query users` | any authenticated | List users. |
| `mutation createUser` | superadmin | Create a user with any role. |
| `mutation updateUser` | superadmin | Update a user. Only the fields sent change. |
| `mutation deleteUser` | superadmin | Delete a user. A superadmin cannot delete their own account. |
| `mutation addComment` | any authenticated | Comment on a project. |
| `query commentsByClub(clubId)` | any authenticated | Comments of a project, newest first. |
| `mutation updateComment` | author or admin | Edit a comment. |
| `mutation deleteComment` | author or admin | Delete a comment. |
| `mutation reactToComment(commentId, type)` | any authenticated | One reaction per user and comment; reacting again changes the type. |
| `mutation removeReaction(commentId)` | any authenticated | Remove your reaction. |
| `mutation updateMacroGoals` | any authenticated | Set your daily calorie and macro goals. Required before generating a plan. |
| `query categories` | any authenticated | Recipe categories. |
| `query ingredients(paginationInput)` | any authenticated | Read-only catalog. |
| `query recipes(paginationInput)` | any authenticated | Read-only catalog. |
| `query recipe(id)` | any authenticated | A recipe with its ingredients. |
| `query fridgeItems` | any authenticated | The current user's fridge. |
| `mutation addFridgeIngredient(ingredientId)` | any authenticated | Add an ingredient to your fridge. |
| `mutation removeFridgeIngredient(ingredientId)` | any authenticated | Remove an ingredient from your fridge. |
| `query fridgeSuggestions(maxMissing)` | any authenticated | Recipes you can cook with your fridge, allowing up to `maxMissing` missing ingredients (0 to 10). |
| `mutation generateMealPlan` | any authenticated | Build this week's plan from your macro goals. Replaces the current week's plan. |
| `query currentMealPlan` | any authenticated | This week's plan. |
| `query shoppingList` | any authenticated | Shopping list for this week's plan. |

## Differences to know about

- **Public reads.** In REST, anyone could list and read programs, students, and projects, and run the seed (`GET /seed`). In GraphQL every read needs a JWT, and the seed needs the superadmin role.
- **Visibility of projects.** REST listed every project to every user. GraphQL lists your own projects unless you are an admin, and `club(id)` returns `Forbidden` for other people's projects. This is a deliberate rule, not a bug.
- **Lookup by name.** REST `GET /club/:term` accepted a name. The GraphQL `club` query takes an id. Students still support `term` (id, name, or nickname).
- **Delete authority.** REST `DELETE /club/:id` was admin only. The owner can now delete their own project.
- **Errors.** REST returned an HTTP status. GraphQL returns HTTP 200 with an `errors` array; each error has a `message` and `extensions.code` (see the README, "Errors").
- **Verb for the seed.** `GET /seed` is a mutation now (`runSeed`), since it deletes data.
