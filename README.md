# GraphQL API — Taller Backend NodeJS (ICESI)

GraphQL API built with NestJS 11, Apollo Server 5, TypeORM and PostgreSQL. It is the GraphQL migration of the REST workshop API, extended with the business logic of MealMap (catalog, macros, fridge suggestions, weekly meal plan and shopping list). Authentication uses JWT, and access is controlled by roles.

- **Deployed API:** `https://<your-service>.onrender.com/graphql` (see [Deploy on Render](#deploy-on-render))
- **REST → GraphQL mapping:** [`docs/mapeo-rest-graphql.md`](docs/mapeo-rest-graphql.md)
- **Reusable fragments:** [`docs/operations/fragments.graphql`](docs/operations/fragments.graphql)
- **Postman collection:** [`postman/taller-graphql-nest.postman_collection.json`](postman/taller-graphql-nest.postman_collection.json)

## Modules

| Module | What it does | Links to |
|---|---|---|
| Users | `signup`, `login`, `me`, and superadmin CRUD (`createUser`, `updateUser`, `deleteUser`). Also stores macro goals. | Projects, fridge, meal plan |
| Projects (`club`) | CRUD. The owner or an admin manages each project. Students can be added by email. | Users (owner), comments, students |
| Comments and reactions (module 2) | Comments on a project, editable by author or admin. One reaction per user and comment. | Projects, users |
| Students and programs | Students with grades, programs with enrolled students. | Projects (members), programs |
| Catalog | Categories, ingredients and recipes with macros per serving. Read-only, seeded by `runSeed`. | Fridge, meal plan |
| Fridge | Ingredients a user has at home, and recipe suggestions (with up to N missing ingredients). | Catalog, users |
| Meal plan | Weekly plan from the user's macro goals, plus the shopping list for that plan. | Catalog, users |
| Seed | `runSeed` (superadmin): resets students, programs and projects, and reloads the sample data. | All |

### Module 2: how the entities link

- A **comment** belongs to one project and one author.
- A **reaction** belongs to one comment and one user. Reacting again changes the type.
- A **student** can belong to one project and to one program. A project can have up to `maxMembers` students.
- A **fridge item** links a user to an ingredient.
- A **meal plan** has entries that link a day and a meal type to a recipe. The shopping list is computed from those entries.

## Quick start

Requirements: Node.js 24, npm and Docker (for PostgreSQL).

1. Start PostgreSQL on port 5433:

   ```bash
   docker compose up -d db
   ```

2. Install dependencies and create your `.env`:

   ```bash
   npm install
   cp .env.example .env
   ```

3. Start the server:

   ```bash
   npm run start:dev
   ```

4. Open <http://localhost:9000/graphql> (Apollo Sandbox).

The tables are created at startup because `DB_SYNC` defaults to `true`. The generated schema is written to [`src/schema.gql`](src/schema.gql).

## Configuration

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Render | Full connection string. If set, the `DB_*` variables are ignored. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | Local | Connection parts when `DATABASE_URL` is not set. |
| `DB_SSL` | Render: `true` | Enables SSL with `rejectUnauthorized: false`, which Render needs for external connections. |
| `DB_SYNC` | No (default `true`) | Creates or adjusts tables at startup. Set `false` once you use migrations. |
| `JWT_SECRET` | Yes | Signs the JWT. Use a long random value. |
| `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` | Recommended | Creates the superadmin at startup, or adds the `super-user` role to an existing account with that email. Idempotent. |
| `PORT` | No (default `9000`) | HTTP port. Render sets it automatically. |

## Authentication

1. Run `signup` or `login`, then copy the `token` from the response. It expires after one hour.
2. Send it in every protected operation:

   ```
   Authorization: Bearer <token>
   ```

New accounts get the `teacher` role. `admin` and `super-user` are assigned in the database, or by a superadmin with `createUser` or `updateUser`. The superadmin account is created from `SUPERADMIN_EMAIL` and `SUPERADMIN_PASSWORD` at startup.

## Roles

| Role | Value | Can |
|---|---|---|
| Superadmin | `super-user` | Manage users. Run the seed. Manage any project or comment. |
| Administrator | `admin` | Create and manage programs and students (remove). Manage any project or comment. |
| Teacher (default) | `teacher` | Create students, own projects, comments and reactions, the fridge and the meal plan. |

Every operation that needs a role or ownership is listed below.

## Operations

### Queries

| Operation | Allowed |
|---|---|
| `me` | Authenticated |
| `users` | Authenticated |
| `clubs(paginationInput)` | Authenticated. Your own projects; an admin sees all of them. |
| `club(id)` | Owner or admin |
| `commentsByClub(clubId)` | Authenticated. Newest first. |
| `students(paginationInput)` | Authenticated |
| `student(term)` | Authenticated. `term` is an id, a name or a nickname. |
| `programs(paginationInput)` | Authenticated |
| `program(id)` | Authenticated. Includes its students. |
| `categories` | Authenticated |
| `ingredients(paginationInput)` | Authenticated |
| `recipes(paginationInput)` | Authenticated |
| `recipe(id)` | Authenticated. Includes ingredients. |
| `fridgeItems` | Authenticated. Your own fridge. |
| `fridgeSuggestions(maxMissing)` | Authenticated. `maxMissing` from 0 to 10, default 0. |
| `currentMealPlan` | Authenticated. Your plan for this week. |
| `shoppingList` | Authenticated. Your shopping list for this week. |

### Mutations

| Operation | Allowed |
|---|---|
| `signup(signupInput)` | Public |
| `login(loginInput)` | Public |
| `updateMacroGoals(macroGoalsInput)` | Authenticated. Your own goals; required before generating a plan. |
| `createUser(createUserInput)` | `super-user` |
| `updateUser(id, updateUserInput)` | `super-user`. Only the fields you send change. |
| `deleteUser(id)` | `super-user`. You cannot delete your own account. |
| `createClub(createClubInput)` | Authenticated. You become the owner. |
| `updateClub(id, updateClubInput)` | Owner or admin |
| `deleteClub(id)` | Owner or admin |
| `addClubMembers(id, addMembersInput)` | `admin` or `teacher`, and owner or admin. Adds existing students by email, respecting `maxMembers`. All or nothing. |
| `addComment(createCommentInput)` | Authenticated |
| `updateComment(id, updateCommentInput)` | Author or admin |
| `deleteComment(id)` | Author or admin |
| `reactToComment(commentId, type)` | Authenticated |
| `removeReaction(commentId)` | Authenticated. Removes your own reaction. |
| `createStudent(createStudentInput)` | `teacher` |
| `updateStudent(id, updateStudentInput)` | Authenticated. Grades, if sent, replace the previous ones. |
| `removeStudent(id)` | `admin` |
| `createProgram(createProgramInput)` | `admin` |
| `bulkCreatePrograms(bulkCreateProgramInput)` | `admin`. All or nothing. |
| `assignStudents(id, assignStudentsInput)` | `admin`. Keeps the students the program already has. |
| `addFridgeIngredient(ingredientId)` | Authenticated |
| `removeFridgeIngredient(ingredientId)` | Authenticated |
| `generateMealPlan` | Authenticated. Builds this week's plan from your goals and replaces the current week's plan. |
| `runSeed` | `super-user`. **Deletes students, programs and projects**, then reloads the sample data. |

The full schema is in [`src/schema.gql`](src/schema.gql).

### How the plan and the shopping list work

- `generateMealPlan` fills 7 days with breakfast, lunch, dinner and snack. Each meal gets a share of the daily calories and macros (25%, 35%, 30% and 10%). The planner penalizes recipes already used in the week, so it spreads them out. It runs inside a transaction, so a failed run keeps the previous plan.
- `shoppingList` sums the ingredients of the plan's recipes and rounds each quantity up. Labels use Spanish units (`kg`, `L`, `unidad`).
- `fridgeSuggestions` returns recipes with at most `maxMissing` missing ingredients. `canPrepare` is true when nothing is missing.

## Input rules

| Field | Rule |
|---|---|
| `password` | 8 to 16 characters |
| `email` | Valid email. Stored in lowercase. |
| `roles` | Any of `admin`, `teacher`, `super-user` |
| `macroGoals` | `dailyCalories` 500 to 10000. `dailyProtein`, `dailyCarbs`, `dailyFat` 0 to 1000. All required. |
| `maxMembers` | Integer from 1 to 100 |
| `emails` (add members) | One or more valid emails of existing students |
| `content` (comment) | 1 to 1000 characters |
| `limit`, `skip` | `limit` positive. `skip` zero or positive; omit it to start from the first record. Default `limit` is 10. |
| `age` (student) | Integer from 1 to 120 |
| `gender` (student) | `Male`, `Female` or `Other` |
| `grade` (grades) | Integer from 0 to 5 |
| `code` (program) | 3 to 6 uppercase letters, unique |
| `type` (reaction) | `LIKE`, `LOVE` or `INSIGHTFUL` |
| `maxMissing` (fridge) | Integer from 0 to 10 |

## Fragments

The shared selections are in [`docs/operations/fragments.graphql`](docs/operations/fragments.graphql):

| Fragment | On | Used by |
|---|---|---|
| `UserBasic` | `User` | Login, signup, users, comment authors, reactions |
| `CommentFields` | `Comment` | Comments by project, add and update comment |
| `IngredientFields` | `Ingredient` | Catalog, recipe detail, fridge, suggestions |
| `RecipeCard` | `Recipe` | Recipe lists, suggestions, meal plan entries |
| `MealPlanFields` | `MealPlan` | Generate and read the plan |
| `ShoppingFields` | `ShoppingItem` | Shopping list |

Example, using two fragments in one query:

```graphql
query FridgeSuggestions($maxMissing: Int) {
  fridgeSuggestions(maxMissing: $maxMissing) {
    canPrepare
    matchedIngredients
    totalIngredients
    recipe { ...RecipeCard }
    missingIngredients { ...IngredientFields }
  }
}
```

The Postman collection includes only the fragments that each request uses, because GraphQL rejects fragments that nothing references.

## Errors

Every error has `message` and `extensions.code`.

| Code | When |
|---|---|
| `UNAUTHENTICATED` | Missing, invalid or expired token |
| `BAD_REQUEST` | Input validation failed. `message` lists each field problem, separated by `;`. |

Permission, ownership and not-found errors return a readable message in Spanish, for example "Solo el creador o un administrador puede modificar este proyecto". Password hashes are never exposed: the `User` type has no `password` field.

## Postman collection

Import [`postman/taller-graphql-nest.postman_collection.json`](postman/taller-graphql-nest.postman_collection.json). Run the folders in order:

1. **Autenticación**: run **Signup** (or **Login** if the user already exists). It stores `token` and `userId`.
2. **Usuarios**, **Macros**, **Catálogo**, **Nevera**, **Plan semanal**: run in order. They store `ingredientId` and `recipeId` from the catalog.
3. **Estudiantes** and **Programas**: create the student `memberEmail` used later in **Proyectos**.
4. **Proyectos**, **Comentarios**, **Reacciones**: run in order. They store `clubId` and `commentId`.
5. **Seed**: superadmin only, and it deletes students, programs and projects first.

The collection variables `baseUrl`, `email`, `password` and `memberEmail` can be changed. For superadmin requests, log in with a `super-user` account.

## Deploy on Render

The repository includes [`render.yaml`](render.yaml), a Render Blueprint with a PostgreSQL database and a web service.

1. In Render, choose **New > Blueprint** and connect this GitHub repository.
2. When Render asks for `SUPERADMIN_EMAIL` and `SUPERADMIN_PASSWORD`, enter them. They are not stored in the repository.
3. Wait for the first deploy. The build runs `npm ci && npm run build`; the service runs `npm run start:prod`.
4. Open `https://<your-service>.onrender.com/graphql` and run `login` with the superadmin credentials.
5. Run `runSeed` to load the catalog and the sample data.

`JWT_SECRET` is generated by Render. `DATABASE_URL` comes from the database, and `DB_SSL=true` enables SSL for it.

The free plan sleeps after 15 minutes without traffic, so the first request after a pause can take several seconds.

## Scripts

| Command | Purpose |
|---|---|
| `npm run start:dev` | Run in watch mode |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run the compiled build |
| `npm test` | Unit tests (Jest, 46 tests) |
| `npm run test:e2e` | End-to-end tests against the GraphQL endpoint (23 tests). Needs PostgreSQL running. |
| `npm run lint` | Lint and fix |
| `npm run format` | Format with Prettier |

To run the end-to-end tests from an empty database:

```bash
docker compose down -v && docker compose up -d db
npm run test:e2e
```

## Known limitations and unfinished work

- **Club lookup by name.** REST `GET /club/:term` accepted a name; GraphQL `club(id)` takes only an id. Students still accept a name or nickname.
- **Shopping list checks.** MealMap lets users check off items in the shopping list. That is not ported; the list is read-only.
- **Two-factor authentication.** MealMap has 2FA. It is not ported.
- **Catalog is read-only.** Recipes and ingredients come from the seed. There is no CRUD for them.
- **Seed is destructive.** `runSeed` deletes students, programs and projects. It exists for demos and the workshop, not for production data.
- **No migrations.** `DB_SYNC=true` creates and adjusts the tables. Migrations are the next step before real data.
- **Student update has no role check.** Any authenticated user can update a student. The REST version had no guard at all.
- **Meal plan history.** Generating a plan replaces the current week. Past weeks are not kept.
- **Fridge matching is by ingredient only.** Quantities and units are not considered; a recipe counts as covered if the ingredient is in the fridge.
- **Render free plan.** The web service sleeps when idle, and the free database has limits. It is fine for the workshop, not for real users.

## Difficulties

- **NestJS versions.** The latest `@nestjs/graphql` requires NestJS 12. This project uses NestJS 11, so it uses the 13.x line of `@nestjs/graphql`.
- **Express 5.** Apollo needs `@as-integrations/express5` to run on Express 5.
- **End-to-end runner.** Jest cannot load the ESM packages that `@nestjs/*` uses from CommonJS. The e2e suite runs with Node's built-in test runner (`node:test`); unit tests stay on Jest.
- **Stale database volume.** A previous run can leave a database with a different schema. Recreate it with `docker compose down -v` before the e2e suite.
- **Lint rules for test helpers.** The e2e helpers return untyped JSON, so the unsafe-`any` rules are turned off for `test/` only. Application code keeps them on.
- **Migration from REST.** Some REST routes were public. GraphQL requires a token for every read, which is intentional, and the mapping document lists each change.
