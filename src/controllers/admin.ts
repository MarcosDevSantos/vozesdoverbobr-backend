import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { AdminGuard } from '../auth/adminGuard';
import { AuthGuard, type JwtPayload } from '../auth/authGuard';
import { CurrentUser } from '../auth/currentUser';
import {
  GALLERY_CATEGORIES,
  GalleryService,
} from '../services/galleryService';
import { PrismaService } from '../services/prismaService';
import {
  PUBLICATION_CATEGORIES,
  PublicationsService,
  type PublicationInput,
} from '../services/publicationsService';
import {
  MAX_IMAGE_SIZE,
  StorageService,
  type UploadedImage,
} from '../services/storageService';
import { JornadaDeMissasService } from '../services/JornadaDeMIssasService';
import { parseDay, todayInBrazil } from '../utils/dates';
import {
  optionalBoolean,
  optionalInt,
  optionalString,
  parseId,
  requireOneOf,
  requireString,
} from '../utils/validation';

type Body = Record<string, unknown>;

const imageUpload = { limits: { fileSize: MAX_IMAGE_SIZE } };

/** Todas as rotas exigem login de administrador. */
@Controller('/admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly publications: PublicationsService,
    private readonly gallery: GalleryService,
    private readonly storage: StorageService,
    private readonly jornada: JornadaDeMissasService,
  ) {}

  /* ------------------------------- Resumo ------------------------------- */

  @Get('/overview')
  async overview() {
    const [users, verifiedUsers, publications, published, galleryImages, upcoming] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { emailVerified: true } }),
        this.prisma.publication.count(),
        this.prisma.publication.count({ where: { published: true } }),
        this.prisma.galleryImage.count(),
        this.jornada.countFrom(parseDay(todayInBrazil())),
      ]);
    return {
      users,
      verifiedUsers,
      publications,
      publishedPublications: published,
      galleryImages,
      upcomingCommitments: upcoming,
    };
  }

  /* -------------------------------- Upload ------------------------------ */

  /** Upload avulso de imagem (ex.: capa de publicação). Campo: "file". */
  @Post('/uploads')
  @UseInterceptors(FileInterceptor('file', imageUpload))
  async upload(@UploadedFile() file: UploadedImage | undefined) {
    const path = await this.storage.saveImage(file, 'publicacoes');
    return { path, url: this.storage.publicUrl(path) };
  }

  /* ----------------------------- Publicações ---------------------------- */

  private publicationInput(body: Body, partial: false): PublicationInput;
  private publicationInput(body: Body, partial: true): Partial<PublicationInput>;
  private publicationInput(body: Body, partial: boolean) {
    const has = (k: string) => !partial || body?.[k] !== undefined;
    const input: Partial<PublicationInput> = {};

    if (has('title')) {
      input.title = requireString(body, 'title', 'O título', { min: 3, max: 191 });
    }
    if (has('excerpt')) {
      input.excerpt = requireString(body, 'excerpt', 'O resumo', { min: 10, max: 500 });
    }
    if (has('category')) {
      input.category = requireOneOf(body, 'category', 'Categoria', PUBLICATION_CATEGORIES);
    }
    if (has('content')) {
      input.content = requireString(body, 'content', 'O texto', {
        min: 20,
        max: 200_000,
      });
    }
    const cover = this.publications.assertCoverPath(body?.coverImage);
    if (cover !== undefined) input.coverImage = cover;
    const published = optionalBoolean(body, 'published');
    if (published !== undefined) input.published = published;
    if (body?.slug !== undefined) input.slug = optionalString(body, 'slug', 'Slug', 120) ?? '';

    return input;
  }

  @Get('/publications')
  listPublications() {
    return this.publications.listAll();
  }

  @Get('/publications/:id')
  getPublication(@Param('id') id: string) {
    return this.publications.getById(parseId(id));
  }

  @Post('/publications')
  createPublication(@Body() body: Body, @CurrentUser() user: JwtPayload) {
    return this.publications.create(this.publicationInput(body, false), user.sub);
  }

  @Patch('/publications/:id')
  updatePublication(@Param('id') id: string, @Body() body: Body) {
    return this.publications.update(parseId(id), this.publicationInput(body, true));
  }

  @Delete('/publications/:id')
  @HttpCode(HttpStatus.OK)
  deletePublication(@Param('id') id: string) {
    return this.publications.remove(parseId(id));
  }

  /* -------------------------------- Galeria ----------------------------- */

  /**
   * Envia uma ou mais fotos (campo "files", até 20) com os mesmos dados:
   * caption, alt, category, featured.
   */
  @Post('/gallery')
  @UseInterceptors(FilesInterceptor('files', 20, imageUpload))
  async uploadGallery(
    @UploadedFiles() files: UploadedImage[] | undefined,
    @Body() body: Body,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Envie ao menos uma foto no campo "files".');
    }
    const category = requireOneOf(body, 'category', 'Categoria', GALLERY_CATEGORIES);
    const caption = optionalString(body, 'caption', 'A legenda', 191) ?? category;
    const alt = optionalString(body, 'alt', 'O texto alternativo', 191);
    const featured = optionalBoolean(body, 'featured');

    const created = [];
    for (const file of files) {
      created.push(
        await this.gallery.create(file, { caption, alt, category, featured }),
      );
    }
    return created;
  }

  @Patch('/gallery/:id')
  updateGallery(@Param('id') id: string, @Body() body: Body) {
    return this.gallery.update(parseId(id), {
      caption:
        body?.caption !== undefined
          ? requireString(body, 'caption', 'A legenda', { max: 191 })
          : undefined,
      alt: body?.alt !== undefined ? (optionalString(body, 'alt', 'O texto alternativo') ?? '') : undefined,
      category:
        body?.category !== undefined
          ? requireOneOf(body, 'category', 'Categoria', GALLERY_CATEGORIES)
          : undefined,
      featured: optionalBoolean(body, 'featured'),
      sortOrder: optionalInt(body, 'sortOrder'),
    });
  }

  @Delete('/gallery/:id')
  @HttpCode(HttpStatus.OK)
  deleteGallery(@Param('id') id: string) {
    return this.gallery.remove(parseId(id));
  }

  /* ------------------------------- Usuários ----------------------------- */

  @Get('/users')
  async listUsers() {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        nome: true,
        email: true,
        telefone: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });
    return users.map((u: any) => ({
      id: u.id,
      name: u.nome,
      email: u.email,
      phone: u.telefone,
      role: u.role,
      emailVerified: u.emailVerified,
      createdAt: u.createdAt,
    }));
  }

  @Patch('/users/:id/role')
  async setRole(
    @Param('id') id: string,
    @Body() body: Body,
    @CurrentUser() me: JwtPayload,
  ) {
    const userId = parseId(id);
    const role = requireOneOf(body, 'role', 'Papel', ['USER', 'ADMIN'] as const);
    if (userId === me.sub && role !== 'ADMIN') {
      throw new BadRequestException('Você não pode remover seu próprio acesso de admin.');
    }
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, role: true },
    });
    return user;
  }
}
