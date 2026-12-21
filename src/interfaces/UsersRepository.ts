export type User = {
  nome: string;
  email: string;
  senha: string;
  telefone: string;
};

export type NewUser = User & {
  role: 'USER' | 'ADMIN';
  emailVerified: boolean;
};

export type PublicProfile = {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'USER' | 'ADMIN';
  emailVerified: boolean;
  createdAt: Date;
};

export interface UsersRepositoryInterface {
  createUser(user: NewUser): Promise<{ id: number; nome: string; email: string }>;
}
