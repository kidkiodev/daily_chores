import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;
let dbName = 'chores.db';

// Use a versioned database name to force fresh start if needed
const getDbName = () => dbName;

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) {
    return db;
  }

  try {
    db = await SQLite.openDatabaseAsync(getDbName());
    
    // Create the chores table if it doesn't exist
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS chores (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        estimatedMinutes INTEGER NOT NULL,
        shouldRepeatAfterDays INTEGER NOT NULL,
        mustRepeatAfterDays INTEGER NOT NULL,
        lastCompletedDate TEXT,
        createdAt TEXT NOT NULL
      );
    `);

    return db;
  } catch (error) {
    console.error('Error initializing database:', error);
    // Reset db reference so we can try again
    db = null;
    throw error;
  }
};

/**
 * Deletes the database file completely by using a new database name.
 * This effectively creates a fresh database on next open.
 */
export const deleteDatabaseFile = async (): Promise<void> => {
  try {
    // Close existing connection if any
    if (db) {
      try {
        await db.closeAsync();
      } catch (e) {
        // Ignore close errors
      }
      db = null;
    }

    // Use a new database name to force a fresh start
    // This is more reliable than trying to delete the file
    dbName = `chores_${Date.now()}.db`;
    console.log('Switching to new database:', dbName);
  } catch (error) {
    console.error('Error deleting database file:', error);
    throw error;
  }
};

/**
 * Resets the database by dropping and recreating the chores table.
 * This will delete all existing chores.
 * If that fails, it will try to delete the database file completely.
 */
export const resetDatabase = async (): Promise<void> => {
  try {
    // Close existing connection if any
    if (db) {
      try {
        await db.closeAsync();
      } catch (e) {
        // Ignore close errors
      }
      db = null;
    }

    try {
      // Try to open and reset normally
      const database = await SQLite.openDatabaseAsync(getDbName());
      
      // Drop the table if it exists
      await database.execAsync('DROP TABLE IF EXISTS chores;');
      
      // Recreate the table
      await database.execAsync(`
        CREATE TABLE chores (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          estimatedMinutes INTEGER NOT NULL,
          shouldRepeatAfterDays INTEGER NOT NULL,
          mustRepeatAfterDays INTEGER NOT NULL,
          lastCompletedDate TEXT,
          createdAt TEXT NOT NULL
        );
      `);

      // Update the global db reference
      db = database;
    } catch (resetError) {
      console.warn('Normal reset failed, switching to new database:', resetError);
      // If normal reset fails, switch to a new database name
      await deleteDatabaseFile();
      // Now create a fresh database with the new name
      const database = await SQLite.openDatabaseAsync(getDbName());
      await database.execAsync(`
        CREATE TABLE chores (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          estimatedMinutes INTEGER NOT NULL,
          shouldRepeatAfterDays INTEGER NOT NULL,
          mustRepeatAfterDays INTEGER NOT NULL,
          lastCompletedDate TEXT,
          createdAt TEXT NOT NULL
        );
      `);
      db = database;
    }
  } catch (error) {
    console.error('Error resetting database:', error);
    // Reset db reference so next getDatabase call will try again
    db = null;
    throw error;
  }
};
