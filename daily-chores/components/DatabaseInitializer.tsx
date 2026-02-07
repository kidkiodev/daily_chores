import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { getDatabase, deleteDatabaseFile, resetDatabase } from '../database/db';

interface DatabaseInitializerProps {
  children: React.ReactNode;
}

export default function DatabaseInitializer({ children }: DatabaseInitializerProps) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // Delay initialization slightly to ensure React Native has finished initial render
    const timer = setTimeout(() => {
      initializeDatabase();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const initializeDatabase = async (autoReset: boolean = false) => {
    try {
      setInitializing(true);
      setError(null);
      
      // If auto-reset is requested, delete the database file first
      if (autoReset) {
        try {
          await deleteDatabaseFile();
        } catch (e) {
          console.warn('Could not delete database file:', e);
        }
      }
      
      // Try to initialize the database
      try {
        const testDb = await getDatabase();
        // Test the database by trying a simple query
        // Use a simple query that won't cause type issues
        await testDb.getAllAsync('SELECT 1 as test');
        setIsReady(true);
        return;
      } catch (initError: any) {
        const errorMessage = initError?.message || String(initError);
        console.log('Database initialization error:', errorMessage);
        
        // Automatically reset on ANY error during initialization
        // This catches corruption before it causes view creation errors
        console.log('Database error detected, automatically resetting...');
        
        try {
          await deleteDatabaseFile();
          await resetDatabase();
          // Test again after reset
          const testDb = await getDatabase();
          await testDb.getAllAsync('SELECT 1 as test');
          setIsReady(true);
          return;
        } catch (resetError) {
          console.error('Failed to reset database:', resetError);
          setError('Database appears to be corrupted. Please reset it manually.');
          throw resetError;
        }
      }
    } catch (err: any) {
      console.error('Database initialization error:', err);
      const errorMessage = err?.message || String(err);
      setError('Failed to initialize database. Please try resetting it.');
    } finally {
      setInitializing(false);
    }
  };

  const handleReset = async () => {
    try {
      setInitializing(true);
      await deleteDatabaseFile();
      await resetDatabase();
      await initializeDatabase(true);
    } catch (err) {
      console.error('Error resetting database:', err);
      Alert.alert('Error', 'Failed to reset database. Please try again.');
      setInitializing(false);
    }
  };

  // Always render children, but prevent database access until ready
  // This prevents view creation errors
  if (!isReady && !initializing && error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
          <Text style={styles.resetButtonText}>Reset Database</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.retryButton} onPress={() => initializeDatabase()}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Show loading overlay if initializing
  return (
    <>
      {initializing && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.text}>Initializing database...</Text>
        </View>
      )}
      {children}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  text: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 16,
    color: '#ff4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  resetButton: {
    backgroundColor: '#ff4444',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    minWidth: 200,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  retryButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 8,
    minWidth: 200,
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
