import {
  BadRequestException,
  Injectable,
  Logger,
  PayloadTooLargeException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

/** Arquivo recebido pelo FileInterceptor (armazenamento em memória). */
export type UploadedImage = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

export const MAX_IMAGE_SIZE = 8 * 1024 * 1024; // 8 MB

/** Pasta onde as imagens ficam salvas (servida em /uploads). */
export const getUploadDir = () => resolve(process.env.UPLOAD_DIR ?? 'uploads');

/** Detecta o formato real pelo conteúdo (não confia na extensão). */
function detectImageType(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  /** Salva a imagem e devolve o caminho relativo (ex.: "uploads/abc.jpg"). */
  async saveImage(
    file: UploadedImage | undefined,
    folder: 'publicacoes' | 'galeria',
  ): Promise<string> {
    if (!file?.buffer) {
      throw new BadRequestException('Envie uma imagem no campo "file".');
    }
    if (file.size > MAX_IMAGE_SIZE) {
      throw new PayloadTooLargeException('A imagem deve ter no máximo 8 MB.');
    }
    const ext = detectImageType(file.buffer);
    if (!ext) {
      throw new BadRequestException('Formato não suportado. Use JPG, PNG ou WebP.');
    }

    const dir = join(getUploadDir(), folder);
    await mkdir(dir, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    await writeFile(join(dir, filename), file.buffer);
    return `uploads/${folder}/${filename}`;
  }

  /** Remove um arquivo salvo por este serviço (ignora caminhos externos). */
  async remove(path: string | null | undefined) {
    if (!path || !path.startsWith('uploads/')) return;
    const root = getUploadDir();
    const absolute = resolve(root, path.slice('uploads/'.length));
    if (!absolute.startsWith(root)) return;
    try {
      await unlink(absolute);
    } catch (e: any) {
      if (e?.code !== 'ENOENT') this.logger.warn(`Não removeu ${path}: ${e}`);
    }
  }

  /** Caminho relativo -> URL pública absoluta. */
  publicUrl(path: string | null | undefined): string | null {
    if (!path) return null;
    if (/^https?:\/\//.test(path)) return path;
    const base = (
      process.env.PUBLIC_URL ?? `http://localhost:${process.env.PORT ?? 3000}`
    ).replace(/\/+$/, '');
    return `${base}/${path}`;
  }
}
