import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './entities/comment.entity';
import { CreateCommentInput } from './dto/create-comment.input';
import { UpdateCommentInput } from './dto/update-comment.input';
import { PaginationInput } from '../common/dto/pagination.input';
import { ClubService } from '../club/club.service';
import { User } from '../user/entities/user.entity';
import { PRIVILEGED_ROLES } from '../user/enums/valid-roles.enum';

const DEFAULT_LIMIT = 10;

@Injectable()
export class CommentService {
  private readonly logger = new Logger('CommentService');

  constructor(
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
    private readonly clubService: ClubService,
  ) {}

  async create(input: CreateCommentInput, author: User): Promise<Comment> {
    const club = await this.clubService.findOne(input.clubId);
    const comment = this.commentRepository.create({
      content: input.content,
      author,
      club,
    });
    return this.save(comment);
  }

  /** Comentarios de un proyecto, del más nuevo al más viejo, paginados. */
  findByClub(
    clubId: string,
    pagination?: PaginationInput | null,
  ): Promise<Comment[]> {
    return this.commentRepository.find({
      where: { club: { id: clubId } },
      relations: { author: true, club: true },
      order: { createdAt: 'DESC' },
      take: pagination?.limit ?? DEFAULT_LIMIT,
      skip: pagination?.skip ?? 0,
    });
  }

  /** Autor o superadmin. */
  async update(
    id: string,
    input: UpdateCommentInput,
    actor: User,
  ): Promise<Comment> {
    const comment = await this.findOne(id);
    this.assertCanModify(comment, actor);
    return this.save(this.commentRepository.merge(comment, input));
  }

  /** Autor o superadmin. */
  async remove(id: string, actor: User): Promise<boolean> {
    const comment = await this.findOne(id);
    this.assertCanModify(comment, actor);
    await this.commentRepository.delete({ id: comment.id });
    return true;
  }

  private async findOne(id: string): Promise<Comment> {
    const comment = await this.commentRepository.findOne({
      where: { id },
      relations: { author: true, club: true },
    });
    if (!comment) throw new NotFoundException(`Comment ${id} not found`);
    return comment;
  }

  private assertCanModify(comment: Comment, actor: User): void {
    const isAuthor = comment.author.id === actor.id;
    const isPrivileged = actor.roles.some((role) =>
      PRIVILEGED_ROLES.includes(role),
    );
    if (!isAuthor && !isPrivileged) {
      throw new ForbiddenException(
        'Solo el autor o un superadmin puede modificar este comentario',
      );
    }
  }

  private async save(comment: Comment): Promise<Comment> {
    try {
      return await this.commentRepository.save(comment);
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException(
        'Unexpected error, check server logs',
      );
    }
  }
}
