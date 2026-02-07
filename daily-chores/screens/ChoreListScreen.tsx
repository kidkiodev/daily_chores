import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { ChoreWithStatus } from '../types/Chore';
import { getAllChores, markChoreAsDone, sortChores } from '../services/choreService';
import { useFocusEffect } from '@react-navigation/native';

interface ChoreListScreenProps {
  navigation: any;
}

export default function ChoreListScreen({ navigation }: ChoreListScreenProps) {
  const [chores, setChores] = useState<ChoreWithStatus[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadChores = async () => {
    try {
      setLoading(true);
      const allChores = await getAllChores();
      const sorted = sortChores(allChores);
      setChores(sorted);
    } catch (error) {
      console.error('Error loading chores:', error);
      // Check if it's a database cast error
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (errorMessage.includes('cast') || errorMessage.includes('Boolean') || errorMessage.includes('String')) {
        Alert.alert(
          'Database Error',
          'The database appears to be corrupted. Would you like to reset it? This will delete all chores.',
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => {
                // Set empty chores so the app doesn't crash
                setChores([]);
              },
            },
            {
              text: 'Reset Database',
              style: 'destructive',
              onPress: async () => {
                try {
                  const { resetChoresDatabase } = await import('../services/choreService');
                  await resetChoresDatabase();
                  // Reload after reset
                  await loadChores();
                } catch (resetError) {
                  console.error('Error resetting database:', resetError);
                  Alert.alert('Error', 'Failed to reset database. Please try again.');
                }
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to load chores');
      }
    } finally {
      setLoading(false);
    }
  };

  // Initialize on mount - delay to ensure React Native has finished initial render
  useEffect(() => {
    // Delay to ensure React Native has finished initial render
    const timer = setTimeout(() => {
      loadChores();
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // Reload chores when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadChores();
    }, [])
  );

  const handleMarkAsDone = async (id: string) => {
    try {
      await markChoreAsDone(id);
      await loadChores(); // Reload to update the list
    } catch (error) {
      console.error('Error marking chore as done:', error);
      Alert.alert('Error', 'Failed to mark chore as done');
    }
  };

  const getStatusColor = (status: ChoreWithStatus['status']) => {
    switch (status) {
      case 'must-do':
        return '#ff4444'; // Red
      case 'should-do':
        return '#ffaa00'; // Orange
      case 'optional':
        return '#666666'; // Gray
      default:
        return '#666666';
    }
  };

  const getStatusLabel = (status: ChoreWithStatus['status']) => {
    switch (status) {
      case 'must-do':
        return 'MUST DO';
      case 'should-do':
        return 'SHOULD DO';
      case 'optional':
        return 'OPTIONAL';
      default:
        return '';
    }
  };

  const handleEditChore = (id: string) => {
    navigation.navigate('AddChore', { choreId: id });
  };

  const renderChoreItem = ({ item }: { item: ChoreWithStatus }) => {
    const statusColor = getStatusColor(item.status);
    const statusLabel = getStatusLabel(item.status);

    let daysText = '';
    if (item.status === 'must-do') {
      daysText = `${item.daysOverdueMust} day${item.daysOverdueMust !== 1 ? 's' : ''} overdue`;
    } else if (item.status === 'should-do') {
      daysText = `${item.daysOverdueShould} day${item.daysOverdueShould !== 1 ? 's' : ''} overdue`;
    } else {
      daysText = `${item.daysSinceLastDone} day${item.daysSinceLastDone !== 1 ? 's' : ''} ago`;
    }

    return (
      <View style={[styles.choreItem, { borderLeftColor: statusColor }]}>
        <TouchableOpacity
          style={styles.choreContent}
          onPress={() => handleEditChore(item.id)}
          activeOpacity={0.7}
        >
          <View style={styles.choreHeader}>
            <Text style={styles.choreName}>{item.name}</Text>
            <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
              <Text style={styles.statusText}>{statusLabel}</Text>
            </View>
          </View>
          <View style={styles.choreDetails}>
            <Text style={styles.choreDetail}>
              ⏱ {item.estimatedMinutes} min
            </Text>
            <Text style={[styles.choreDetail, { color: statusColor }]}>
              {daysText}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.checkbox}
          onPress={() => handleMarkAsDone(item.id)}
          activeOpacity={0.7}
        >
          <Text style={styles.checkboxText}>✓</Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={chores}
        renderItem={renderChoreItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No chores yet!</Text>
            <Text style={styles.emptySubtext}>
              Tap the + button to add your first chore
            </Text>
          </View>
        }
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddChore')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  listContent: {
    padding: 16,
    paddingBottom: 80, // Space for FAB
  },
  choreItem: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  choreContent: {
    flex: 1,
    paddingRight: 12,
  },
  choreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  choreName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  choreDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  choreDetail: {
    fontSize: 14,
    color: '#666',
  },
  checkbox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  checkboxText: {
    fontSize: 20,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  fabText: {
    fontSize: 32,
    color: '#ffffff',
    fontWeight: '300',
    lineHeight: 32,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});
