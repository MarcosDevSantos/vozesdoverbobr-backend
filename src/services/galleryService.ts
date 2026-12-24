import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from './prismaService';
import { StorageService, type UploadedImage } from './storageService';

export const GALLERY_CATEGORIES = ['Comunidade', 'Liturgia', 'Encontros', 'Missões'] as const;
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

type GalleryRow = {
  id: number;
  path: string;
  caption: string;
  alt: string | null;
  category: string;
  featured: boolean;
  sortOrder: number;
  createdAt: Date;
};

export type GalleryInput = {
  caption: string;
  alt?: string;
  category: GalleryCategory;
  featured?: boolean;
  sortOrder?: number;
};

@Injectable()
export class GalleryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  serialize(row: GalleryRow) {
    return {
      id: row.id,
      url: this.storage.publicUrl(row.path),
      path: row.path,
      caption: row.caption,
      alt: row.alt ?? row.caption,
      category: row.category,
      featured: row.featured,
      sortOrder: row.sortOrder,
      createdAt: row.createdAt,
    };
  }

  async list(category?: string) {
    const rows = await this.prisma.galleryImage.findMany({
      where: category ? { category } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return rows.map((r: any) => this.serialize(r));
  }

  async create(file: UploadedImage | undefined, input: GalleryInput) {
    const path = await this.storage.saveImage(file, 'galeria');
    try {
      const row = await this.prisma.galleryImage.create({
        data: {
          path,
          caption: input.caption,
          alt: input.alt ?? null,
          category: input.category,
          featured: input.featured ?? false,
          sortOrder: input.sortOrder ?? 0,
        },
      });
      return this.serialize(row);
    } catch (e) {
      await this.storage.remove(path);
      throw e;
    }
  }

  async update(id: number, input: Partial<GalleryInput>) {
    await this.ensure(id);
    const row = await this.prisma.galleryImage.update({
      where: { id },
      data: {
        caption: input.caption,
        alt: input.alt,
        category: input.category,
        featured: input.featured,
        sortOrder: input.sortOrder,
      },
    });
    return this.serialize(row);
  }

  async remove(id: number) {
    const row = await this.ensure(id);
    await this.prisma.galleryImage.delete({ where: { id } });
    await this.storage.remove(row.path);
    return { success: true };
  }

  private async ensure(id: number) {
    const row = await this.prisma.galleryImage.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Foto não encontrada.');
    return row;
  }
}
