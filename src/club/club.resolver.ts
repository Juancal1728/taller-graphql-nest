import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../user/decorators/auth.decorator';
import { GetUser } from '../user/decorators/get-user.decorator';
import { User } from '../user/entities/user.entity';
import { PaginationInput } from '../common/dto/pagination.input';
import { CreateClubInput } from './dto/create-club.input';
import { UpdateClubInput } from './dto/update-club.input';
import { AddMembersInput } from './dto/add-members.input';
import { Club } from './entities/club.entity';
import { ClubService } from './club.service';

@Resolver('Club')
export class ClubResolver {
  constructor(private readonly clubService: ClubService) {}

  @Query(() => [Club], {
    name: 'clubs',
    description: 'Tus proyectos paginados, por nombre. Un superadmin ve todos.',
  })
  @Auth()
  clubs(
    @Args('paginationInput') paginationInput: PaginationInput,
    @GetUser() user: User,
  ) {
    return this.clubService.findAll(paginationInput, user);
  }

  @Query(() => Club, {
    name: 'club',
    description: 'Un proyecto por id. Dueño o superadmin.',
  })
  @Auth()
  club(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @GetUser() user: User,
  ) {
    return this.clubService.findVisible(id, user);
  }

  @Mutation(() => Club, {
    name: 'createClub',
    description: 'El autenticado queda como dueño.',
  })
  @Auth()
  createClub(
    @Args('createClubInput') createClubInput: CreateClubInput,
    @GetUser() user: User,
  ) {
    return this.clubService.create(createClubInput, user);
  }

  @Mutation(() => Club, {
    name: 'updateClub',
    description: 'Dueño o superadmin.',
  })
  @Auth()
  updateClub(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @Args('updateClubInput') updateClubInput: UpdateClubInput,
    @GetUser() user: User,
  ) {
    return this.clubService.update(id, updateClubInput, user);
  }

  @Mutation(() => Boolean, {
    name: 'deleteClub',
    description: 'Dueño o superadmin.',
  })
  @Auth()
  deleteClub(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @GetUser() user: User,
  ) {
    return this.clubService.remove(id, user);
  }

  @Mutation(() => Club, {
    name: 'addClubMembers',
    description:
      'Suma estudiantes ya registrados por correo. Dueño o superadmin; respeta maxMembers.',
  })
  @Auth()
  addClubMembers(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @Args('addMembersInput') addMembersInput: AddMembersInput,
    @GetUser() user: User,
  ) {
    return this.clubService.addMembers(id, addMembersInput, user);
  }
}
