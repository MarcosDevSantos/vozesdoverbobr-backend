import { Logger } from '@nestjs/common';

/**
 * O segredo do JWT vem da variável de ambiente JWT_SECRET (lida em tempo
 * de execução, depois que o ConfigModule carregou o .env).
 * Em produção ele é obrigatório: com um segredo fraco, qualquer pessoa
 * conseguiria forjar um token (inclusive de administrador).
 */
export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'JWT_SECRET ausente ou curto demais (mínimo 32 caracteres). Defina-o no .env.',
    );
  }

  new Logger('JWT').warn(
    'JWT_SECRET não definido (ou com menos de 32 caracteres). Usando um segredo de desenvolvimento — NÃO use assim em produção.',
  );
  return secret || 'dev-only-insecure-secret-change-me-in-env-file';
};

export const JWT_EXPIRES_IN = '7d';
