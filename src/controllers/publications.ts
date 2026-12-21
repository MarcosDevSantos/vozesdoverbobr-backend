import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  PUBLICATION_CATEGORIES,
  PublicationsService,
} from '../services/publicationsService';
import { parsePage } from '../utils/validation';

/** Rotas públicas: só publicações publicadas. */
@Controller('/publications')
export class PublicationsController {
  constructor(private readonly publications: PublicationsService) {}

  /** GET /publications?category=&search=&page=1&pageSize=12 */
  @Get()
  list(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.publications.listPublished({
      category:
        category && (PUBLICATION_CATEGORIES as readonly string[]).includes(category)
          ? category
          : undefined,
      search: search?.trim().slice(0, 100) || undefined,
      page: parsePage(page, 1, 1000),
      pageSize: parsePage(pageSize, 12, 50),
    });
  }

  @Get('/categories')
  categories() {
    return PUBLICATION_CATEGORIES;
  }

  @Get('/:slug')
  get(@Param('slug') slug: string) {
    return this.publications.getPublishedBySlug(slug);
  }
}
