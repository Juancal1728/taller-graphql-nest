import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from './decorators/auth.decorator';
import { GetUser } from './decorators/get-user.decorator';
import { AuthResponse } from './dto/auth-response.input';
import { CreateUserInput } from './dto/create-user.input';
import { MacroGoalsInput } from './dto/macro-goals.input';
import { Login } from './dto/login.input';
import { Register } from './dto/register.input';
import { UpdateUserInput } from './dto/update-user.input';
import { ValidRoles } from './enums/valid-roles.enum';
import { User } from './entities/user.entity';
import { UserService } from './user.service';

@Resolver('User')
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Mutation(() => AuthResponse, {
    name: 'signup',
    description: 'Registro público. La cuenta nace como usuario regular.',
  })
  signup(@Args('signupInput') signupInput: Register) {
    return this.userService.signup(signupInput);
  }

  @Mutation(() => AuthResponse, {
    name: 'login',
    description: 'Devuelve el usuario y un JWT.',
  })
  login(@Args('loginInput') loginInput: Login) {
    return this.userService.login(loginInput);
  }

  @Query(() => User, { name: 'me', description: 'Usuario autenticado actual.' })
  @Auth()
  me(@GetUser() user: User) {
    return user;
  }

  @Query(() => [User], {
    name: 'users',
    description: 'Cualquier usuario autenticado.',
  })
  @Auth()
  users() {
    return this.userService.findAll();
  }

  @Mutation(() => User, {
    name: 'updateMacroGoals',
    description: 'Metas diarias de calorías y macros del usuario autenticado.',
  })
  @Auth()
  updateMacroGoals(
    @Args('macroGoalsInput') macroGoalsInput: MacroGoalsInput,
    @GetUser() user: User,
  ) {
    return this.userService.updateMacroGoals(user.id, macroGoalsInput);
  }

  @Mutation(() => User, { name: 'createUser', description: 'Solo superadmin.' })
  @Auth(ValidRoles.superadmin)
  createUser(@Args('createUserInput') createUserInput: CreateUserInput) {
    return this.userService.createUser(createUserInput);
  }

  @Mutation(() => User, { name: 'updateUser', description: 'Solo superadmin.' })
  @Auth(ValidRoles.superadmin)
  updateUser(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @Args('updateUserInput') updateUserInput: UpdateUserInput,
  ) {
    return this.userService.update(id, updateUserInput);
  }

  @Mutation(() => Boolean, {
    name: 'deleteUser',
    description: 'Solo superadmin.',
  })
  @Auth(ValidRoles.superadmin)
  deleteUser(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @GetUser() actor: User,
  ) {
    return this.userService.remove(id, actor.id);
  }
}
