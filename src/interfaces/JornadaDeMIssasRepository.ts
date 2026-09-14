export interface JornadaDeMissasRepositoryInterface {
  impawn(userEmail: string, date: Date[]): Promise<{ success: boolean }>;
  findDays(email: string): Promise<Date[]>;
  clearDays(email: string): Promise<{ success: boolean }>;
  quantityPersonsByDay(
    dates: Date[],
  ): Promise<{ date: Date; quantity: number }[]>;
}
