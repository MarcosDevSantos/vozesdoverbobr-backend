import { BadRequestException } from '@nestjs/common';

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Converte "AAAA-MM-DD" para Date (meia-noite UTC), que é como o
 * MySQL guarda colunas DATE. Também aceita ISO completo, por compatibilidade
 * (usa só a parte da data).
 */
export function parseDay(value: unknown): Date {
  if (typeof value !== 'string') {
    throw new BadRequestException('Data inválida.');
  }
  const day = value.slice(0, 10);
  if (!DAY_RE.test(day)) {
    throw new BadRequestException(`Data inválida: ${value}`);
  }
  const date = new Date(`${day}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== day) {
    throw new BadRequestException(`Data inválida: ${value}`);
  }
  return date;
}

export function parseDays(value: unknown, max = 400): Date[] {
  if (!Array.isArray(value)) {
    throw new BadRequestException('Envie uma lista de datas em "dates".');
  }
  if (value.length > max) {
    throw new BadRequestException(`Máximo de ${max} datas por requisição.`);
  }
  const unique = new Map<string, Date>();
  for (const item of value) {
    const date = parseDay(item);
    unique.set(formatDay(date), date);
  }
  return [...unique.values()];
}

/** Date (DATE do MySQL, meia-noite UTC) -> "AAAA-MM-DD" */
export const formatDay = (date: Date) => date.toISOString().slice(0, 10);

/** Hoje no fuso de Brasília, como "AAAA-MM-DD". */
export const todayInBrazil = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
    new Date(),
  );
