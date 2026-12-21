export interface JornadaDeMissasRepositoryInterface {
  /** Substitui todos os dias do usuário pelos informados. */
  setDays(userEmail: string, dates: Date[]): Promise<string[]>;
  findDays(userEmail: string): Promise<string[]>;
  clearDays(userEmail: string): Promise<{ success: boolean }>;
  quantityPersonsByDay(
    dates: Date[],
  ): Promise<{ date: string; quantity: number }[]>;
}
