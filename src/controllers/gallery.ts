import { Controller, Get, Query } from '@nestjs/common';
import { GALLERY_CATEGORIES, GalleryService } from '../services/galleryService';

/** Rota pública da galeria. */
@Controller('/gallery')
export class GalleryController {
  constructor(private readonly gallery: GalleryService) {}

  /** GET /gallery?category=Liturgia */
  @Get()
  list(@Query('category') category?: string) {
    return this.gallery.list(
      category && (GALLERY_CATEGORIES as readonly string[]).includes(category)
        ? category
        : undefined,
    );
  }

  @Get('/categories')
  categories() {
    return GALLERY_CATEGORIES;
  }
}
