import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { AppModule } from '../src/app.module';

type GqlError = { message: string; extensions?: { code?: string } };
type GqlBody = { data?: any; errors?: GqlError[] };

// Se ejecuta con el runner de Node (ver package.json). Jest no carga los paquetes ESM de Nest.
// Los correos llevan un sufijo único para que las corridas no choquen entre sí.
describe('GraphQL API (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  const suffix = Date.now().toString(36);
  const emailOf = (name: string) => `${name}.${suffix}@test.co`;

  const gql = (
    query: string,
    variables: Record<string, unknown> = {},
    token?: string,
  ): Promise<GqlBody> => {
    const req = request(app.getHttpServer())
      .post('/graphql')
      .send({ query, variables });
    const authed = token ? req.set('Authorization', `Bearer ${token}`) : req;
    return authed.then((res) => res.body as GqlBody);
  };

  const signup = async (name: string) => {
    const body = await gql(
      `mutation($signupInput: Register!) { signup(signupInput: $signupInput) { token user { id roles } } }`,
      {
        signupInput: {
          email: emailOf(name),
          password: 'secret123',
          fullName: `${name} Test`,
        },
      },
    );
    return {
      token: body.data.signup.token as string,
      id: body.data.signup.user.id as string,
    };
  };

  // No hay forma pública de crear un superadmin: se sube el rol por SQL, como en el README.
  // Se crea una sola vez por corrida: el correo es único, así que no puede registrarse dos veces.
  let rootAccount: Promise<{ token: string; id: string }> | undefined;
  const superadmin = () => {
    rootAccount ??= signup('root').then(async ({ token, id }) => {
      await dataSource.query(
        `UPDATE "user" SET roles = ARRAY['superadmin']::text[] WHERE id = $1`,
        [id],
      );
      return { token, id };
    });
    return rootAccount;
  };

  before(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();
    dataSource = app.get(DataSource);
  });

  after(async () => {
    await app.close();
  });

  describe('autenticación', () => {
    it('rechaza una operación protegida sin token', async () => {
      const body = await gql('{ me { email } }');
      assert.equal(body.errors?.[0].extensions?.code, 'UNAUTHENTICATED');
    });

    it('valida los datos de registro', async () => {
      const body = await gql(
        `mutation($signupInput: Register!) { signup(signupInput: $signupInput) { token } }`,
        {
          signupInput: {
            email: 'no-es-correo',
            password: 'secret123',
            fullName: 'X',
          },
        },
      );
      assert.match(body.errors?.[0].message ?? '', /email must be an email/);
      assert.equal(body.errors?.[0].extensions?.code, 'BAD_REQUEST');
    });

    it('login con contraseña incorrecta falla', async () => {
      await signup('wrongpass');
      const body = await gql(
        `mutation($loginInput: Login!) { login(loginInput: $loginInput) { token } }`,
        { loginInput: { email: emailOf('wrongpass'), password: 'otra-clave' } },
      );
      assert.equal(body.errors?.[0].message, 'Email or password incorrect');
    });

    it('me devuelve el usuario del token', async () => {
      const { token } = await signup('me');
      const body = await gql('{ me { email roles } }', {}, token);
      assert.deepEqual(body.data.me, {
        email: emailOf('me'),
        roles: ['user'],
      });
    });
  });

  describe('roles y usuarios', () => {
    it('un usuario regular no puede crear usuarios', async () => {
      const { token } = await signup('usuario');
      const body = await gql(
        `mutation($createUserInput: CreateUserInput!) { createUser(createUserInput: $createUserInput) { id } }`,
        {
          createUserInput: {
            email: emailOf('nuevo'),
            password: 'secret123',
            fullName: 'Nuevo',
          },
        },
        token,
      );
      assert.match(body.errors?.[0].message ?? '', /needs a valid role/);
    });

    it('el superadmin crea un usuario con rol superadmin y lo lista', async () => {
      const root = await superadmin();
      const created = await gql(
        `mutation($createUserInput: CreateUserInput!) { createUser(createUserInput: $createUserInput) { email roles } }`,
        {
          createUserInput: {
            email: emailOf('admin'),
            password: 'secret123',
            fullName: 'Admin Test',
            roles: ['superadmin'],
          },
        },
        root.token,
      );
      assert.deepEqual(created.data.createUser.roles, ['superadmin']);

      const list = await gql('{ users { email } }', {}, root.token);
      const emails = list.data.users.map((u: { email: string }) => u.email);
      assert.ok(emails.includes(emailOf('admin')));
    });

    it('el superadmin no puede eliminarse a sí mismo', async () => {
      const root = await superadmin();
      const body = await gql(
        `mutation($id: ID!) { deleteUser(id: $id) }`,
        { id: root.id },
        root.token,
      );
      assert.equal(
        body.errors?.[0].message,
        'No puedes eliminar tu propia cuenta',
      );
    });
  });

  describe('proyectos (clubs)', () => {
    it('solo el dueño o un superadmin puede editar un proyecto', async () => {
      const owner = await signup('owner');
      const other = await signup('other');

      const created = await gql(
        `mutation($createClubInput: CreateClubInput!) { createClub(createClubInput: $createClubInput) { id name } }`,
        { createClubInput: { name: `Proyecto ${suffix}`, maxMembers: 5 } },
        owner.token,
      );
      const clubId = created.data.createClub.id;

      const denied = await gql(
        `mutation($id: ID!, $updateClubInput: UpdateClubInput!) { updateClub(id: $id, updateClubInput: $updateClubInput) { name } }`,
        { id: clubId, updateClubInput: { name: 'Robado' } },
        other.token,
      );
      assert.match(denied.errors?.[0].message ?? '', /Solo el creador/);

      const root = await superadmin();
      const edited = await gql(
        `mutation($id: ID!, $updateClubInput: UpdateClubInput!) { updateClub(id: $id, updateClubInput: $updateClubInput) { description } }`,
        { id: clubId, updateClubInput: { description: 'editado por root' } },
        root.token,
      );
      assert.equal(edited.data.updateClub.description, 'editado por root');
    });

    it('lista proyectos con paginación y un fragment reutilizado', async () => {
      const { token } = await signup('lister');
      const body = await gql(
        `query($paginationInput: PaginationInput!) {
           clubs(paginationInput: $paginationInput) { ...ProyectoCampos }
         }
         fragment ProyectoCampos on Club { id name maxMembers }`,
        { paginationInput: { limit: 2, skip: 0 } },
        token,
      );
      assert.ok(Array.isArray(body.data.clubs));
      assert.ok(body.data.clubs.length <= 2);
    });

    it('suma estudiantes por correo: solo dueño, sin repetir y con el tope maxMembers', async () => {
      const owner = await signup('miembros-owner');
      const other = await signup('miembros-other');
      const createStudent = (name: string, email: string) =>
        gql(
          `mutation($createStudentInput: CreateStudentInput!) { createStudent(createStudentInput: $createStudentInput) { id email } }`,
          {
            createStudentInput: {
              name,
              age: 20,
              email,
              isActive: true,
              gender: 'Female',
              favoriteSubjects: ['Physics'],
              grades: [{ subject: 'Physics', grade: 4 }],
            },
          },
          owner.token,
        );

      const clubId = (
        await gql(
          `mutation($createClubInput: CreateClubInput!) { createClub(createClubInput: $createClubInput) { id } }`,
          { createClubInput: { name: `Cupo ${suffix}`, maxMembers: 1 } },
          owner.token,
        )
      ).data.createClub.id;
      const addMembers = (emails: string[], token: string) =>
        gql(
          `mutation($id: ID!, $addMembersInput: AddMembersInput!) { addClubMembers(id: $id, addMembersInput: $addMembersInput) { id members { email } } }`,
          { id: clubId, addMembersInput: { emails } },
          token,
        );

      const first = `miembro-a-${suffix}@test.co`;
      const second = `miembro-b-${suffix}@test.co`;
      await createStudent(`Miembro A ${suffix}`, first);
      await createStudent(`Miembro B ${suffix}`, second);

      const denied = await addMembers([first], other.token);
      assert.match(denied.errors?.[0].message ?? '', /Solo el creador/);

      const missing = await addMembers(['nadie@test.co'], owner.token);
      assert.match(
        missing.errors?.[0].message ?? '',
        /No existe un estudiante/,
      );

      const added = await addMembers([first], owner.token);
      assert.deepEqual(
        added.data.addClubMembers.members.map(
          (m: { email: string }) => m.email,
        ),
        [first],
      );

      const repeated = await addMembers([first], owner.token);
      assert.equal(repeated.errors, undefined);
      assert.equal(repeated.data.addClubMembers.members.length, 1);

      const overflow = await addMembers([second], owner.token);
      assert.match(overflow.errors?.[0].message ?? '', /admite 1 miembros/);

      // Todo o nada: el lote que falló no deja a nadie a medio sumar
      const current = await gql(
        `query($id: ID!) { club(id: $id) { members { email } } }`,
        { id: clubId },
        owner.token,
      );
      assert.deepEqual(
        current.data.club.members.map((m: { email: string }) => m.email),
        [first],
      );
    });
  });

  describe('estudiantes y programas', () => {
    const randomCode = () =>
      Array.from({ length: 5 }, () =>
        String.fromCharCode(65 + Math.floor(Math.random() * 26)),
      ).join('');

    it('un usuario regular crea un estudiante, calcula su apodo y lo busca por nombre', async () => {
      const { token } = await signup('docente');
      const name = `Estudiante ${suffix}`;

      const created = await gql(
        `mutation($createStudentInput: CreateStudentInput!) { createStudent(createStudentInput: $createStudentInput) { id nickname } }`,
        {
          createStudentInput: {
            name,
            age: 20,
            email: emailOf('estudiante'),
            isActive: true,
            gender: 'Male',
            favoriteSubjects: ['Physics'],
            grades: [{ subject: 'Physics', grade: 4 }],
          },
        },
        token,
      );
      assert.equal(
        created.data.createStudent.nickname,
        `estudiante_${suffix}20`,
      );

      const found = await gql(
        `query($term: String!) { student(term: $term) { id grades { subject grade } } }`,
        { term: name },
        token,
      );
      assert.equal(found.data.student.id, created.data.createStudent.id);
      assert.deepEqual(found.data.student.grades, [
        { subject: 'Physics', grade: 4 },
      ]);
    });

    it('un usuario regular no puede eliminar un estudiante', async () => {
      const { token } = await signup('docente-borra');
      const body = await gql(
        `mutation($id: ID!) { removeStudent(id: $id) }`,
        { id: '00000000-0000-4000-8000-000000000000' },
        token,
      );
      assert.match(body.errors?.[0].message ?? '', /needs a valid role/);
    });

    it('el superadmin crea un programa, asigna estudiantes y conserva los que ya tenía', async () => {
      const root = await superadmin();
      await gql(
        `mutation($createUserInput: CreateUserInput!) { createUser(createUserInput: $createUserInput) { id } }`,
        {
          createUserInput: {
            email: emailOf('programas'),
            password: 'secret123',
            fullName: 'Programas Test',
            roles: ['superadmin'],
          },
        },
        root.token,
      );
      const login = await gql(
        `mutation($loginInput: Login!) { login(loginInput: $loginInput) { token } }`,
        { loginInput: { email: emailOf('programas'), password: 'secret123' } },
      );
      const adminToken = login.data.login.token as string;

      const { token: teacherToken } = await signup('docente-programa');
      const student = await gql(
        `mutation($createStudentInput: CreateStudentInput!) { createStudent(createStudentInput: $createStudentInput) { id } }`,
        {
          createStudentInput: {
            name: `Alumna ${suffix}`,
            age: 22,
            email: emailOf('alumna'),
            isActive: true,
            gender: 'Female',
          },
        },
        teacherToken,
      );
      const studentId = student.data.createStudent.id as string;

      const program = await gql(
        `mutation($createProgramInput: CreateProgramInput!) { createProgram(createProgramInput: $createProgramInput) { id } }`,
        {
          createProgramInput: {
            name: `Programa ${suffix}`,
            code: randomCode(),
            credits: 150,
          },
        },
        adminToken,
      );
      const programId = program.data.createProgram.id as string;

      const assigned = await gql(
        `mutation($id: ID!, $assignStudentsInput: AssignStudentsInput!) {
           assignStudents(id: $id, assignStudentsInput: $assignStudentsInput) { students { id } }
         }`,
        { id: programId, assignStudentsInput: { studentIds: [studentId] } },
        adminToken,
      );
      assert.deepEqual(assigned.data.assignStudents.students, [
        { id: studentId },
      ]);

      const again = await gql(
        `mutation($id: ID!, $assignStudentsInput: AssignStudentsInput!) {
           assignStudents(id: $id, assignStudentsInput: $assignStudentsInput) { students { id } }
         }`,
        { id: programId, assignStudentsInput: { studentIds: [studentId] } },
        adminToken,
      );
      assert.equal(again.data.assignStudents.students.length, 1);
    });
  });

  describe('comentarios', () => {
    it('solo el autor o un superadmin puede borrar un comentario', async () => {
      const author = await signup('author');
      const reader = await signup('reader');

      const club = await gql(
        `mutation($createClubInput: CreateClubInput!) { createClub(createClubInput: $createClubInput) { id } }`,
        {
          createClubInput: {
            name: `Club comentarios ${suffix}`,
            maxMembers: 3,
          },
        },
        author.token,
      );
      const clubId = club.data.createClub.id;

      const comment = await gql(
        `mutation($createCommentInput: CreateCommentInput!) { addComment(createCommentInput: $createCommentInput) { id content author { fullName } } }`,
        { createCommentInput: { clubId, content: 'Primer comentario' } },
        reader.token,
      );
      const commentId = comment.data.addComment.id;

      const denied = await gql(
        `mutation($id: ID!) { deleteComment(id: $id) }`,
        { id: commentId },
        author.token,
      );
      assert.match(denied.errors?.[0].message ?? '', /Solo el autor/);

      const deleted = await gql(
        `mutation($id: ID!) { deleteComment(id: $id) }`,
        { id: commentId },
        reader.token,
      );
      assert.equal(deleted.data.deleteComment, true);
    });

    it('rechaza un comentario vacío', async () => {
      const { token } = await signup('empty');
      const body = await gql(
        `mutation($createCommentInput: CreateCommentInput!) { addComment(createCommentInput: $createCommentInput) { id } }`,
        {
          createCommentInput: {
            clubId: '00000000-0000-4000-8000-000000000000',
            content: '',
          },
        },
        token,
      );
      assert.match(
        body.errors?.[0].message ?? '',
        /content must be longer than or equal to 1 characters/,
      );
    });
  });

  describe('reacciones', () => {
    it('un usuario reacciona, cambia su reacción, la ve en el comentario y la quita', async () => {
      const author = await signup('reac-autor');
      const reader = await signup('reac-lector');

      const club = await gql(
        `mutation($createClubInput: CreateClubInput!) { createClub(createClubInput: $createClubInput) { id } }`,
        {
          createClubInput: { name: `Club reacciones ${suffix}`, maxMembers: 3 },
        },
        author.token,
      );
      const clubId = club.data.createClub.id as string;

      const comment = await gql(
        `mutation($createCommentInput: CreateCommentInput!) { addComment(createCommentInput: $createCommentInput) { id } }`,
        { createCommentInput: { clubId, content: 'Me gusta el proyecto' } },
        reader.token,
      );
      const commentId = comment.data.addComment.id as string;

      const reactMutation = `mutation($commentId: ID!, $type: ReactionType!) {
        reactToComment(commentId: $commentId, type: $type) { id type user { id } }
      }`;

      const first = await gql(
        reactMutation,
        { commentId, type: 'LIKE' },
        reader.token,
      );
      assert.equal(first.data.reactToComment.type, 'LIKE');

      const changed = await gql(
        reactMutation,
        { commentId, type: 'LOVE' },
        reader.token,
      );
      assert.equal(
        changed.data.reactToComment.id,
        first.data.reactToComment.id,
      );
      assert.equal(changed.data.reactToComment.type, 'LOVE');

      const list = await gql(
        `query($clubId: ID!) { commentsByClub(clubId: $clubId) { id reactions { type user { id } } } }`,
        { clubId },
        author.token,
      );
      const target = list.data.commentsByClub.find(
        (c: { id: string }) => c.id === commentId,
      );
      assert.deepEqual(target.reactions, [
        { type: 'LOVE', user: { id: reader.id } },
      ]);

      const removed = await gql(
        `mutation($commentId: ID!) { removeReaction(commentId: $commentId) }`,
        { commentId },
        reader.token,
      );
      assert.equal(removed.data.removeReaction, true);

      const again = await gql(
        `mutation($commentId: ID!) { removeReaction(commentId: $commentId) }`,
        { commentId },
        reader.token,
      );
      assert.match(again.errors?.[0].message ?? '', /No tienes una reacción/);
    });

    it('no reacciona a un comentario que no existe', async () => {
      const { token } = await signup('reac-vacio');
      const body = await gql(
        `mutation($commentId: ID!, $type: ReactionType!) { reactToComment(commentId: $commentId, type: $type) { id } }`,
        { commentId: '00000000-0000-4000-8000-000000000000', type: 'LIKE' },
        token,
      );
      assert.match(body.errors?.[0].message ?? '', /Comment .* not found/);
    });
  });

  describe('catálogo, nevera y plan semanal', () => {
    // El catálogo sale del seed: se carga antes de probar nevera y plan (es idempotente)
    before(async () => {
      const root = await superadmin();
      const body = await gql(`mutation { runSeed }`, {}, root.token);
      assert.equal(body.data.runSeed, 'SEED EXECUTED');
    });

    const idByName = async (token: string, name: string): Promise<string> => {
      const body = await gql(
        `query($paginationInput: PaginationInput!) { ingredients(paginationInput: $paginationInput) { id name } }`,
        { paginationInput: { limit: 100, skip: 0 } },
        token,
      );
      return body.data.ingredients.find(
        (i: { name: string }) => i.name === name,
      ).id as string;
    };

    it('el catálogo trae recetas con macros, categoría e ingredientes', async () => {
      const { token } = await signup('catalogo');
      const body = await gql(
        `query($paginationInput: PaginationInput!) {
           recipes(paginationInput: $paginationInput) { id name calories servingSize category { name } ingredients { quantity unit ingredient { name } } }
         }`,
        { paginationInput: { limit: 3, skip: 0 } },
        token,
      );
      assert.equal(body.data.recipes.length, 3);
      for (const recipe of body.data.recipes) {
        assert.equal(typeof recipe.calories, 'number');
        assert.ok(recipe.ingredients.length > 0);
      }
    });

    it('no se puede armar un plan sin metas de macros', async () => {
      const { token } = await signup('sin-metas');
      const body = await gql(`mutation { generateMealPlan { id } }`, {}, token);
      assert.match(body.errors?.[0].message ?? '', /Configura tus metas/);
    });

    it('nevera, sugerencias, plan semanal y lista de compras', async () => {
      const { token } = await signup('nevera');

      const goals = await gql(
        `mutation($macroGoalsInput: MacroGoalsInput!) { updateMacroGoals(macroGoalsInput: $macroGoalsInput) { dailyCalories dailyProtein } }`,
        {
          macroGoalsInput: {
            dailyCalories: 2000,
            dailyProtein: 150,
            dailyCarbs: 200,
            dailyFat: 67,
          },
        },
        token,
      );
      assert.equal(goals.data.updateMacroGoals.dailyCalories, 2000);

      const pollo = await idByName(token, 'Pechuga de pollo');
      const arroz = await idByName(token, 'Arroz blanco');
      const addMutation = `mutation($ingredientId: ID!) { addFridgeIngredient(ingredientId: $ingredientId) { ingredient { name } } }`;
      await gql(addMutation, { ingredientId: pollo }, token);
      await gql(addMutation, { ingredientId: arroz }, token);

      const fridge = await gql(
        `query { fridgeItems { ingredient { name } } }`,
        {},
        token,
      );
      assert.equal(fridge.data.fridgeItems.length, 2);

      const suggestions = await gql(
        `query($maxMissing: Int) { fridgeSuggestions(maxMissing: $maxMissing) { matchedIngredients canPrepare recipe { name } } }`,
        // Con solo dos ingredientes, ninguna receta tiene 2 o menos faltantes: se pide el máximo permitido
        { maxMissing: 10 },
        token,
      );
      assert.ok(suggestions.data.fridgeSuggestions.length > 0);
      for (const suggestion of suggestions.data.fridgeSuggestions) {
        assert.ok(suggestion.matchedIngredients > 0);
      }

      const plan = await gql(
        `mutation { generateMealPlan { weekStartDate entries { dayOfWeek mealType recipe { name } } } }`,
        {},
        token,
      );
      assert.equal(plan.data.generateMealPlan.entries.length, 28);

      const current = await gql(
        `query { currentMealPlan { entries { dayOfWeek } } }`,
        {},
        token,
      );
      assert.equal(current.data.currentMealPlan.entries.length, 28);

      const shopping = await gql(
        `query { shoppingList { name quantity unit label } }`,
        {},
        token,
      );
      assert.ok(shopping.data.shoppingList.length > 0);
      for (const item of shopping.data.shoppingList) {
        assert.match(item.label, / de /);
      }
    });

    it('la nevera no repite ingredientes y permite quitarlos', async () => {
      const { token } = await signup('nevera-repite');
      const huevo = await idByName(token, 'Huevo');
      const mutation = `mutation($ingredientId: ID!) { addFridgeIngredient(ingredientId: $ingredientId) { id } }`;

      await gql(mutation, { ingredientId: huevo }, token);
      const again = await gql(mutation, { ingredientId: huevo }, token);
      assert.match(again.errors?.[0].message ?? '', /ya está en tu nevera/);

      const removed = await gql(
        `mutation($ingredientId: ID!) { removeFridgeIngredient(ingredientId: $ingredientId) }`,
        { ingredientId: huevo },
        token,
      );
      assert.equal(removed.data.removeFridgeIngredient, true);
    });

    it('no hay plan propio antes de generarlo', async () => {
      const { token } = await signup('sin-plan');
      const body = await gql(`query { currentMealPlan { id } }`, {}, token);
      assert.match(body.errors?.[0].message ?? '', /No tienes un plan/);
    });
  });

  describe('códigos de error', () => {
    const MISSING_ID = '00000000-0000-4000-8000-000000000000';

    it('un usuario regular recibe FORBIDDEN al usar una operación de superadmin', async () => {
      const { token } = await signup('sinpermiso');
      const body = await gql(
        `mutation($createUserInput: CreateUserInput!) { createUser(createUserInput: $createUserInput) { id } }`,
        {
          createUserInput: {
            email: emailOf('intruso'),
            password: 'secret123',
            fullName: 'Intruso',
          },
        },
        token,
      );
      assert.equal(body.errors?.[0].extensions?.code, 'FORBIDDEN');
    });

    it('un recurso que no existe responde NOT_FOUND', async () => {
      const root = await superadmin();
      const body = await gql(
        `mutation($id: ID!) { deleteComment(id: $id) }`,
        { id: MISSING_ID },
        root.token,
      );
      assert.equal(body.errors?.[0].extensions?.code, 'NOT_FOUND');
      assert.match(body.errors?.[0].message ?? '', /not found/);
    });

    it('la paginación rechaza más de 100 registros por página', async () => {
      const { token } = await signup('pagina');
      const body = await gql(
        `query($clubId: ID!, $paginationInput: PaginationInput) { commentsByClub(clubId: $clubId, paginationInput: $paginationInput) { id } }`,
        { clubId: MISSING_ID, paginationInput: { limit: 101 } },
        token,
      );
      assert.equal(body.errors?.[0].extensions?.code, 'BAD_REQUEST');
      assert.match(
        body.errors?.[0].message ?? '',
        /limit must not be greater than 100/,
      );
    });

    it('un error no previsto no revela detalles internos', async () => {
      const { token } = await signup('interno');
      const body = await gql('{ noExisteEsteCampo }', {}, token);
      assert.equal(
        body.errors?.[0].extensions?.code,
        'GRAPHQL_VALIDATION_FAILED',
      );
    });

    it('la introspección está activa para que el Sandbox muestre el esquema', async () => {
      const body = await gql('{ __schema { queryType { name } } }');
      assert.equal(body.errors, undefined);
      assert.equal(body.data.__schema.queryType.name, 'Query');
    });
  });

  describe('seed', () => {
    it('solo el superadmin ejecuta el seed', async () => {
      const { token } = await signup('seed-docente');
      const denied = await gql(`mutation { runSeed }`, {}, token);
      assert.match(denied.errors?.[0].message ?? '', /needs a valid role/);

      const root = await superadmin();
      const body = await gql(`mutation { runSeed }`, {}, root.token);
      assert.equal(body.data.runSeed, 'SEED EXECUTED');
    });
  });
});
