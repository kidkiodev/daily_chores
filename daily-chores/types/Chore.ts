export interface Chore {
  id: string;
  name: string;
  estimatedMinutes: number;
  shouldRepeatAfterDays: number;
  mustRepeatAfterDays: number;
  lastCompletedDate: string | null; // ISO date string or null
  createdAt: string; // ISO date string
}

// Derived values (calculated, not stored)
export interface ChoreWithStatus extends Chore {
  daysSinceLastDone: number;
  daysOverdueShould: number;
  daysOverdueMust: number;
  status: 'must-do' | 'should-do' | 'optional';
}
