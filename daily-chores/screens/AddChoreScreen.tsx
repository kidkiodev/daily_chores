import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRoute, useFocusEffect } from '@react-navigation/native';
import { createChore, updateChore, getChoreById } from '../services/choreService';
import { format, parseISO, isValid, formatISO } from 'date-fns';

interface AddChoreScreenProps {
  navigation: any;
}

export default function AddChoreScreen({ navigation }: AddChoreScreenProps) {
  const route = useRoute();
  const choreId = (route.params as any)?.choreId;
  const isEditing = !!choreId;

  const [name, setName] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [shouldRepeatAfterDays, setShouldRepeatAfterDays] = useState('');
  const [mustRepeatAfterDays, setMustRepeatAfterDays] = useState('');
  const [lastCompletedDate, setLastCompletedDate] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  // Load chore data if editing
  useFocusEffect(
    React.useCallback(() => {
      if (isEditing && choreId) {
        loadChore();
      }
    }, [choreId, isEditing])
  );

  const loadChore = async () => {
    if (!choreId) return;
    
    try {
      setLoading(true);
      const chore = await getChoreById(choreId);
      if (chore) {
        setName(chore.name);
        setEstimatedMinutes(chore.estimatedMinutes.toString());
        setShouldRepeatAfterDays(chore.shouldRepeatAfterDays.toString());
        setMustRepeatAfterDays(chore.mustRepeatAfterDays.toString());
        if (chore.lastCompletedDate) {
          try {
            const date = parseISO(chore.lastCompletedDate);
            setLastCompletedDate(format(date, 'yyyy-MM-dd'));
          } catch (e) {
            setLastCompletedDate('');
          }
        } else {
          setLastCompletedDate('');
        }
      }
    } catch (error) {
      console.error('Error loading chore:', error);
      Alert.alert('Error', 'Failed to load chore');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    // Validation
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a chore name');
      return;
    }

    const minutes = parseInt(estimatedMinutes, 10);
    const shouldDays = parseInt(shouldRepeatAfterDays, 10);
    const mustDays = parseInt(mustRepeatAfterDays, 10);

    if (isNaN(minutes) || minutes <= 0) {
      Alert.alert('Error', 'Please enter a valid estimated time (minutes)');
      return;
    }

    if (isNaN(shouldDays) || shouldDays <= 0) {
      Alert.alert('Error', 'Please enter a valid "should repeat after" days');
      return;
    }

    if (isNaN(mustDays) || mustDays <= 0) {
      Alert.alert('Error', 'Please enter a valid "must repeat after" days');
      return;
    }

    if (mustDays < shouldDays) {
      Alert.alert(
        'Error',
        '"Must repeat after" days should be greater than or equal to "should repeat after" days'
      );
      return;
    }

    // Parse and validate date
    let parsedDate: string | null = null;
    if (lastCompletedDate.trim()) {
      try {
        // Parse YYYY-MM-DD format
        const dateStr = lastCompletedDate.trim();
        const dateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (dateMatch) {
          const year = parseInt(dateMatch[1], 10);
          const month = parseInt(dateMatch[2], 10) - 1; // JS months are 0-indexed
          const day = parseInt(dateMatch[3], 10);
          const date = new Date(year, month, day);
          if (isValid(date) && date.getFullYear() === year && date.getMonth() === month && date.getDate() === day) {
            parsedDate = formatISO(date);
          } else {
            Alert.alert('Error', 'Please enter a valid date (YYYY-MM-DD format)');
            return;
          }
        } else {
          Alert.alert('Error', 'Please enter a date in YYYY-MM-DD format (e.g., 2025-01-25)');
          return;
        }
      } catch (e) {
        Alert.alert('Error', 'Please enter a valid date (YYYY-MM-DD format)');
        return;
      }
    }

    try {
      setSaving(true);
      if (isEditing && choreId) {
        await updateChore(choreId, {
          name: name.trim(),
          estimatedMinutes: minutes,
          shouldRepeatAfterDays: shouldDays,
          mustRepeatAfterDays: mustDays,
          lastCompletedDate: parsedDate,
        });
      } else {
        await createChore({
          name: name.trim(),
          estimatedMinutes: minutes,
          shouldRepeatAfterDays: shouldDays,
          mustRepeatAfterDays: mustDays,
          lastCompletedDate: parsedDate,
        });
      }
      navigation.goBack();
    } catch (error) {
      console.error(`Error ${isEditing ? 'updating' : 'creating'} chore:`, error);
      Alert.alert('Error', `Failed to ${isEditing ? 'update' : 'create'} chore`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading chore...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Chore Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g., Vacuum living room"
              autoFocus={!isEditing}
              editable={!loading}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Estimated Time (minutes)</Text>
            <TextInput
              style={styles.input}
              value={estimatedMinutes}
              onChangeText={setEstimatedMinutes}
              placeholder="e.g., 15"
              keyboardType="numeric"
              editable={!loading}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Should Repeat After (days)</Text>
            <Text style={styles.hint}>
              How many days before the chore should be done again
            </Text>
            <TextInput
              style={styles.input}
              value={shouldRepeatAfterDays}
              onChangeText={setShouldRepeatAfterDays}
              placeholder="e.g., 7"
              keyboardType="numeric"
              editable={!loading}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Must Repeat After (days)</Text>
            <Text style={styles.hint}>
              How many days before the chore NEEDS to be done again
            </Text>
            <TextInput
              style={styles.input}
              value={mustRepeatAfterDays}
              onChangeText={setMustRepeatAfterDays}
              placeholder="e.g., 14"
              keyboardType="numeric"
              editable={!loading}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Last Completed Date</Text>
            <Text style={styles.hint}>
              When was this chore last completed? (YYYY-MM-DD format, leave empty if never completed)
            </Text>
            <View style={styles.dateInputContainer}>
              <TextInput
                style={[styles.input, styles.dateInput]}
                value={lastCompletedDate}
                onChangeText={setLastCompletedDate}
                placeholder="e.g., 2025-01-25"
                editable={!loading}
              />
              <TouchableOpacity
                style={styles.todayButton}
                onPress={() => {
                  setLastCompletedDate(format(new Date(), 'yyyy-MM-dd'));
                }}
                disabled={loading}
              >
                <Text style={styles.todayButtonText}>Today</Text>
              </TouchableOpacity>
              {lastCompletedDate && (
                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={() => setLastCompletedDate('')}
                  disabled={loading}
                >
                  <Text style={styles.clearButtonText}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={!!saving}
          >
            <Text style={styles.saveButtonText}>
              {saving ? 'Saving...' : isEditing ? 'Update Chore' : 'Save Chore'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    padding: 16,
  },
  form: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
  },
  field: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  hint: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  dateInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateInput: {
    flex: 1,
  },
  todayButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  todayButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  clearButton: {
    backgroundColor: '#ff4444',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
