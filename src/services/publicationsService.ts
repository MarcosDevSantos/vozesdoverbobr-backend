import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from './prismaService';
import { StorageService } from './storageService';

export const PUBLICATION_CATEGORIES = [
  'Formação',
  'Espiritualidade',
  'Missão',
  'Notícias',
] as const;
export type PublicationCategory = (typeof PUBLICATION_CATEGORIES)[number];

export type PublicationInput = {
  title: string;
  excerpt: string;
  category: PublicationCategory;
  content: string;
  coverImage?: string | null;
  published?: boolean;
  slug?: string;
};

type PublicationRow = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  content: string;
  coverImage: string | null;
  published: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  author?: { nome: string } | null;
};

export const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'publicacao';

const readingMinutes = (content: string) =>
  Math.max(1, Math.round(content.split(/\s+/).filter(Boolean).length / 200));

@Injectable()
export class PublicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /** Formato devolvido pela API. */
  serialize(p: PublicationRow, withContent = true) {
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      category: p.category,
      coverImage: p.coverImage,
      coverImageUrl: this.storage.publicUrl(p.coverImage),
      published: p.published,
      publishedAt: p.publishedAt,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      readingMinutes: readingMinutes(p.content),
      author: p.author?.nome ?? null,
      ...(withContent ? { content: p.content } : {}),
    };
  }

  private async uniqueSlug(base: string, ignoreId?: number) {
    const root = slugify(base);
    let slug = root;
    for (let i = 2; ; i++) {
      const found = await this.prisma.publication.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (!found || found.id === ignoreId) return slug;
      slug = `${root}-${i}`;
    }
  }

  /* ------------------------------- Público ------------------------------ */

  async listPublished(params: {
    category?: string;
    search?: string;
    page: number;
    pageSize: number;
  }) {
    const where = {
      published: true,
      ...(params.category ? { category: params.category } : {}),
      ...(params.search
        ? {
            OR: [
              { title: { contains: params.search } },
              { excerpt: { contains: params.search } },
            ],
          }
        : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.publication.count({ where }),
      this.prisma.publication.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: { author: { select: { nome: true } } },
      }),
    ]);

    return {
      items: rows.map((r: any) => this.serialize(r, false)),
      total,
      page: params.page,
      pageSize: params.pageSize,
    };
  }

  async getPublishedBySlug(slug: string) {
    const row = await this.prisma.publication.findFirst({
      where: { slug, published: true },
      include: { author: { select: { nome: true } } },
    });
    if (!row) throw new NotFoundException('Publicação não encontrada.');
    return this.serialize(row);
  }

  /* -------------------------------- Admin ------------------------------- */

  async listAll() {
    const rows = await this.prisma.publication.findMany({
      orderBy: [{ updatedAt: 'desc' }],
      include: { author: { select: { nome: true } } },
    });
    return rows.map((r: any) => this.serialize(r, false));
  }

  async getById(id: number) {
    const row = await this.prisma.publication.findUnique({
      where: { id },
      include: { author: { select: { nome: true } } },
    });
    if (!row) throw new NotFoundException('Publicação não encontrada.');
    return this.serialize(row);
  }

  async create(input: PublicationInput, authorId: number) {
    const slug = await this.uniqueSlug(input.slug || input.title);
    const row = await this.prisma.publication.create({
      data: {
        slug,
        title: input.title,
        excerpt: input.excerpt,
        category: input.category,
        content: input.content,
        coverImage: input.coverImage ?? null,
        published: input.published ?? false,
        publishedAt: input.published ? new Date() : null,
        authorId,
      },
      include: { author: { select: { nome: true } } },
    });
    return this.serialize(row);
  }

  async update(id: number, input: Partial<PublicationInput>) {
    const current = await this.prisma.publication.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Publicação não encontrada.');

    const slug =
      input.slug !== undefined
        ? await this.uniqueSlug(input.slug || input.title || current.title, id)
        : undefined;

    // Publicar pela primeira vez define a data de publicação.
    const publishedAt =
      input.published === true && !current.publishedAt
        ? new Date()
        : undefined;

    const row = await this.prisma.publication.update({
      where: { id },
      data: {
        slug,
        title: input.title,
        excerpt: input.excerpt,
        category: input.category,
        content: input.content,
        coverImage: input.coverImage,
        published: input.published,
        publishedAt,
      },
      include: { author: { select: { nome: true } } },
    });

    if (
      input.coverImage !== undefined &&
      current.coverImage &&
      current.coverImage !== input.coverImage
    ) {
      await this.storage.remove(current.coverImage);
    }

    return this.serialize(row);
  }

  async remove(id: number) {
    const current = await this.prisma.publication.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Publicação não encontrada.');
    await this.prisma.publication.delete({ where: { id } });
    await this.storage.remove(current.coverImage);
    return { success: true };
  }

  assertCoverPath(value: unknown): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    if (
      typeof value === 'string' &&
      (value.startsWith('uploads/') || /^https:\/\//.test(value)) &&
      value.length <= 191
    ) {
      return value;
    }
    throw new BadRequestException('Imagem de capa inválida.');
  }
}
