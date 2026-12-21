import { BadRequestException } from '@nestjs/common';

/**
 * Validações simples dos corpos das requisições, com mensagens em
 * português prontas para exibir no frontend.
 */

type Body = Record<string, unknown> | null | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const normalizeEmail = (value: unknown) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

export function requireEmail(body: Body, field = 'email'): string {
  const email = normalizeEmail(body?.[field]);
  if (!EMAIL_RE.test(email) || email.length > 191) {
    throw new BadRequestException('Informe um e-mail válido.');
  }
  return email;
}

export function requireString(
  body: Body,
  field: string,
  label: string,
  { min = 1, max = 191 }: { min?: number; max?: number } = {},
): string {
  const raw = body?.[field];
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (value.length < min) {
    throw new BadRequestException(
      min > 1
        ? `${label} deve ter no mínimo ${min} caracteres.`
        : `${label} é obrigatório.`,
    );
  }
  if (value.length > max) {
    throw new BadRequestException(
      `${label} deve ter no máximo ${max} caracteres.`,
    );
  }
  return value;
}

export function optionalString(
  body: Body,
  field: string,
  label: string,
  max = 191,
): string | undefined {
  const raw = body?.[field];
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw !== 'string') {
    throw new BadRequestException(`${label} inválido.`);
  }
  const value = raw.trim();
  if (value.length > max) {
    throw new BadRequestException(
      `${label} deve ter no máximo ${max} caracteres.`,
    );
  }
  return value;
}

export function requirePassword(body: Body, field = 'password'): string {
  const raw = body?.[field];
  const value = typeof raw === 'string' ? raw : '';
  if (value.length < 8) {
    throw new BadRequestException('A senha deve ter no mínimo 8 caracteres.');
  }
  if (value.length > 128) {
    throw new BadRequestException('A senha deve ter no máximo 128 caracteres.');
  }
  return value;
}

export function requireCode(body: Body, field = 'code'): string {
  const raw = body?.[field];
  const value = typeof raw === 'string' ? raw.replace(/\D/g, '') : '';
  if (value.length !== 6) {
    throw new BadRequestException('Informe o código de 6 dígitos.');
  }
  return value;
}

/** Aceita true/false, "true"/"false", "1"/"0" (útil em multipart/form-data). */
export function optionalBoolean(body: Body, field: string): boolean | undefined {
  const raw = body?.[field];
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw === 'boolean') return raw;
  if (raw === 'true' || raw === '1') return true;
  if (raw === 'false' || raw === '0') return false;
  throw new BadRequestException(`Valor inválido para ${field}.`);
}

export function optionalInt(body: Body, field: string): number | undefined {
  const raw = body?.[field];
  if (raw === undefined || raw === null || raw === '') return undefined;
  const n = Number(raw);
  if (!Number.isInteger(n)) {
    throw new BadRequestException(`Valor inválido para ${field}.`);
  }
  return n;
}

export function requireOneOf<T extends string>(
  body: Body,
  field: string,
  label: string,
  options: readonly T[],
): T {
  const raw = body?.[field];
  if (typeof raw === 'string' && (options as readonly string[]).includes(raw)) {
    return raw as T;
  }
  throw new BadRequestException(
    `${label} inválido. Use: ${options.join(', ')}.`,
  );
}

export function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestException('Identificador inválido.');
  }
  return id;
}

export function parsePage(value: unknown, fallback: number, max = 100) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) return fallback;
  return Math.min(n, max);
}
