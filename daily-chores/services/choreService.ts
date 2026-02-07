import { getDatabase, resetDatabase } from '../database/db';
import { Chore, ChoreWithStatus } from '../types/Chore';
import { differenceInDays, parseISO, formatISO } from 'date-fns';

// Calculate derived values for a chore
export const calculateChoreStatus = (chore: Chore): ChoreWithStatus => {
  const now = new Date();
  const lastCompleted = chore.lastCompletedDate ? parseISO(chore.lastCompletedDate) : null;
  
  // If never completed, treat as must-do with very high overdue count
  if (!lastCompleted) {
    return {
      ...chore,
      daysSinceLastDone: 0,
      daysOverdueShould: 999999, // Very high number to ensure it's at the top
      daysOverdueMust: 999999,
      status: 'must-do',
    };
  }

  const daysSinceLastDone = differenceInDays(now, lastCompleted);
  const daysOverdueShould = Math.max(0, daysSinceLastDone - chore.shouldRepeatAfterDays);
  const daysOverdueMust = Math.max(0, daysSinceLastDone - chore.mustRepeatAfterDays);

  let status: 'must-do' | 'should-do' | 'optional';
  if (daysOverdueMust > 0) {
    status = 'must-do';
  } else if (daysOverdueShould > 0) {
    status = 'should-do';
  } else {
    status = 'optional';
  }

  return {
    ...chore,
    daysSinceLastDone,
    daysOverdueShould,
    daysOverdueMust,
    status,
  };
};

// Sort chores according to the requirements:
// 1. Must-do chores (most overdue at top)
// 2. Should-do chores (most overdue at top)
// 3. Optional chores (most days since last done at top)
export const sortChores = (chores: Chore[]): ChoreWithStatus[] => {
  const choresWithStatus = chores.map(calculateChoreStatus);
  
  return choresWithStatus.sort((a, b) => {
    // First priority: must-do chores
    if (a.status === 'must-do' && b.status !== 'must-do') return -1;
    if (a.status !== 'must-do' && b.status === 'must-do') return 1;
    if (a.status === 'must-do' && b.status === 'must-do') {
      return b.daysOverdueMust - a.daysOverdueMust; // Most overdue first
    }

    // Second priority: should-do chores
    if (a.status === 'should-do' && b.status !== 'should-do') return -1;
    if (a.status !== 'should-do' && b.status === 'should-do') return 1;
    if (a.status === 'should-do' && b.status === 'should-do') {
      return b.daysOverdueShould - a.daysOverdueShould; // Most overdue first
    }

    // Third priority: optional chores
    return b.daysSinceLastDone - a.daysSinceLastDone; // Most days since last done first
  });
};

// Helper to map database row to Chore type
const mapRowToChore = (row: any): Chore | null => {
  try {
    // Safely extract and convert each field
    const id = row?.id != null ? String(row.id) : null;
    const name = row?.name != null ? String(row.name) : null;
    const estimatedMinutes = row?.estimatedMinutes != null 
      ? (typeof row.estimatedMinutes === 'number' ? row.estimatedMinutes : parseInt(String(row.estimatedMinutes), 10))
      : null;
    const shouldRepeatAfterDays = row?.shouldRepeatAfterDays != null
      ? (typeof row.shouldRepeatAfterDays === 'number' ? row.shouldRepeatAfterDays : parseInt(String(row.shouldRepeatAfterDays), 10))
      : null;
    const mustRepeatAfterDays = row?.mustRepeatAfterDays != null
      ? (typeof row.mustRepeatAfterDays === 'number' ? row.mustRepeatAfterDays : parseInt(String(row.mustRepeatAfterDays), 10))
      : null;
    const lastCompletedDate = row?.lastCompletedDate != null && row.lastCompletedDate !== '' 
      ? String(row.lastCompletedDate) 
      : null;
    const createdAt = row?.createdAt != null ? String(row.createdAt) : null;

    // Validate all required fields
    if (!id || !name || estimatedMinutes == null || shouldRepeatAfterDays == null || mustRepeatAfterDays == null || !createdAt) {
      console.warn('Invalid chore row:', row);
      return null;
    }

    return {
      id,
      name,
      estimatedMinutes,
      shouldRepeatAfterDays,
      mustRepeatAfterDays,
      lastCompletedDate,
      createdAt,
    };
  } catch (error) {
    console.error('Error mapping row to chore:', error, row);
    return null;
  }
};

// Database operations
export const getAllChores = async (): Promise<Chore[]> => {
  try {
    const db = await getDatabase();
    // Explicitly select columns to avoid any type issues
    const result = await db.getAllAsync<any>(
      'SELECT id, name, estimatedMinutes, shouldRepeatAfterDays, mustRepeatAfterDays, lastCompletedDate, createdAt FROM chores ORDER BY createdAt DESC'
    );
    
    // Filter out any null results from invalid rows
    const chores = result.map(mapRowToChore).filter((chore): chore is Chore => chore !== null);
    return chores;
  } catch (error) {
    console.error('Error getting all chores:', error);
    // If there's a database error, it might be corrupted - return empty array
    // The UI can handle this and offer to reset
    throw error;
  }
};

export const getChoreById = async (id: string): Promise<Chore | null> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<any>('SELECT * FROM chores WHERE id = ?', [String(id)]);
  return result ? mapRowToChore(result) : null;
};

export const createChore = async (chore: Omit<Chore, 'id' | 'createdAt'>): Promise<Chore> => {
  const db = await getDatabase();
  const id = `chore_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const createdAt = formatISO(new Date());
  
  const newChore: Chore = {
    ...chore,
    id,
    createdAt,
  };

  await db.runAsync(
    'INSERT INTO chores (id, name, estimatedMinutes, shouldRepeatAfterDays, mustRepeatAfterDays, lastCompletedDate, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      String(newChore.id),
      String(newChore.name),
      Number(newChore.estimatedMinutes),
      Number(newChore.shouldRepeatAfterDays),
      Number(newChore.mustRepeatAfterDays),
      newChore.lastCompletedDate ? String(newChore.lastCompletedDate) : null,
      String(newChore.createdAt),
    ]
  );

  return newChore;
};

export const updateChore = async (id: string, updates: Partial<Omit<Chore, 'id' | 'createdAt'>>): Promise<void> => {
  const db = await getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.name !== undefined) {
    fields.push('name = ?');
    values.push(String(updates.name));
  }
  if (updates.estimatedMinutes !== undefined) {
    fields.push('estimatedMinutes = ?');
    values.push(Number(updates.estimatedMinutes));
  }
  if (updates.shouldRepeatAfterDays !== undefined) {
    fields.push('shouldRepeatAfterDays = ?');
    values.push(Number(updates.shouldRepeatAfterDays));
  }
  if (updates.mustRepeatAfterDays !== undefined) {
    fields.push('mustRepeatAfterDays = ?');
    values.push(Number(updates.mustRepeatAfterDays));
  }
  if (updates.lastCompletedDate !== undefined) {
    fields.push('lastCompletedDate = ?');
    values.push(updates.lastCompletedDate ? String(updates.lastCompletedDate) : null);
  }

  if (fields.length === 0) return;

  values.push(String(id));
  await db.runAsync(
    `UPDATE chores SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
};

export const markChoreAsDone = async (id: string): Promise<void> => {
  const now = formatISO(new Date());
  await updateChore(id, { lastCompletedDate: now });
};

export const deleteChore = async (id: string): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM chores WHERE id = ?', [String(id)]);
};

/**
 * Resets the entire database by dropping and recreating the chores table.
 * WARNING: This will delete all existing chores!
 */
export const resetChoresDatabase = async (): Promise<void> => {
  await resetDatabase();
};

/**
 * Exports all chores as JSON string
 */
export const exportChores = async (): Promise<string> => {
  const chores = await getAllChores();
  return JSON.stringify(chores, null, 2);
};

/**
 * Imports chores from JSON string
 * @param jsonString - JSON string containing array of Chore objects
 * @param merge - If true, merge with existing chores. If false, replace all.
 */
export const importChores = async (jsonString: string, merge: boolean = false): Promise<number> => {
  try {
    const importedChores: Chore[] = JSON.parse(jsonString);
    
    if (!Array.isArray(importedChores)) {
      throw new Error('Invalid format: expected an array of chores');
    }

    // Validate each chore
    for (const chore of importedChores) {
      if (!chore.id || !chore.name || typeof chore.estimatedMinutes !== 'number' ||
          typeof chore.shouldRepeatAfterDays !== 'number' || typeof chore.mustRepeatAfterDays !== 'number' ||
          !chore.createdAt) {
        throw new Error('Invalid chore format in import data');
      }
    }

    // If not merging, reset the database first
    if (!merge) {
      await resetDatabase();
    }

    // Import each chore
    const db = await getDatabase();
    let importedCount = 0;

    for (const chore of importedChores) {
      try {
        // Check if chore already exists (if merging)
        if (merge) {
          const existing = await getChoreById(chore.id);
          if (existing) {
            // Update existing chore
            await updateChore(chore.id, {
              name: chore.name,
              estimatedMinutes: chore.estimatedMinutes,
              shouldRepeatAfterDays: chore.shouldRepeatAfterDays,
              mustRepeatAfterDays: chore.mustRepeatAfterDays,
              lastCompletedDate: chore.lastCompletedDate,
            });
            importedCount++;
            continue;
          }
        }

        // Insert new chore (preserving original id and createdAt)
        await db.runAsync(
          'INSERT INTO chores (id, name, estimatedMinutes, shouldRepeatAfterDays, mustRepeatAfterDays, lastCompletedDate, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            String(chore.id),
            String(chore.name),
            Number(chore.estimatedMinutes),
            Number(chore.shouldRepeatAfterDays),
            Number(chore.mustRepeatAfterDays),
            chore.lastCompletedDate ? String(chore.lastCompletedDate) : null,
            String(chore.createdAt),
          ]
        );
        importedCount++;
      } catch (error) {
        console.error('Error importing chore:', error, chore);
        // Continue with next chore
      }
    }

    return importedCount;
  } catch (error) {
    console.error('Error importing chores:', error);
    throw error;
  }
};
