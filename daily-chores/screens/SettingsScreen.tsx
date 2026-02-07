import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  Share,
  Modal,
  TextInput,
} from 'react-native';
import { resetChoresDatabase, exportChores, importChores } from '../services/choreService';

interface SettingsScreenProps {
  navigation: any;
}

export default function SettingsScreen({ navigation }: SettingsScreenProps) {
  const [resetting, setResetting] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [importing, setImporting] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importText, setImportText] = useState<string>('');

  const handleResetDatabase = () => {
    Alert.alert(
      'Reset Database',
      'This will delete ALL chores. This action cannot be undone.\n\nAre you sure you want to continue?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              setResetting(true);
              await resetChoresDatabase();
              Alert.alert('Success', 'Database has been reset. All chores have been deleted.');
              navigation.navigate('ChoreList');
            } catch (error) {
              console.error('Error resetting database:', error);
              Alert.alert('Error', 'Failed to reset database. Please try again.');
            } finally {
              setResetting(false);
            }
          },
        },
      ]
    );
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const jsonData = await exportChores();
      
      // Use Share API to share the JSON data
      const result = await Share.share({
        message: jsonData,
        title: 'Export Chores Data',
      });

      if (result.action === Share.sharedAction) {
        Alert.alert('Success', 'Chores data exported! You can now copy and save this data.');
      }
    } catch (error) {
      console.error('Error exporting chores:', error);
      Alert.alert('Error', 'Failed to export chores. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleImport = () => {
    setShowImportModal(true);
    setImportText('');
  };

  const handleImportConfirm = async (merge: boolean) => {
    if (!importText.trim()) {
      Alert.alert('Error', 'Please paste the exported JSON data.');
      return;
    }

    try {
      setImporting(true);
      const count = await importChores(importText.trim(), merge);
      setShowImportModal(false);
      setImportText('');
      Alert.alert(
        'Success',
        `Successfully imported ${count} chore${count !== 1 ? 's' : ''}.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('ChoreList'),
          },
        ]
      );
    } catch (error: any) {
      console.error('Error importing chores:', error);
      Alert.alert('Error', error.message || 'Failed to import chores. Please check the data format and try again.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Management</Text>
          <View style={styles.sectionContent}>
            <Text style={styles.description}>
              Export your chores data to transfer it to another device or app, or import previously exported data.
            </Text>
            
            <TouchableOpacity
              style={[styles.exportButton, exporting && styles.buttonDisabled]}
              onPress={handleExport}
              disabled={!!exporting}
            >
              {exporting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.exportButtonText}>Export Chores Data</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.importButton, importing && styles.buttonDisabled]}
              onPress={handleImport}
              disabled={!!importing}
            >
              {importing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.importButtonText}>Import Chores Data</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Database</Text>
          <View style={styles.sectionContent}>
            <Text style={styles.description}>
              Reset the database to delete all chores and start fresh.
            </Text>
            <TouchableOpacity
              style={[styles.resetButton, resetting && styles.resetButtonDisabled]}
              onPress={handleResetDatabase}
              disabled={!!resetting}
            >
              {resetting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.resetButtonText}>Reset Database</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.sectionContent}>
            <Text style={styles.description}>
              Daily Chores helps you track and manage your recurring tasks.
            </Text>
            <Text style={styles.version}>Version 1.0.0</Text>
          </View>
        </View>
      </View>

      <Modal
        visible={showImportModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowImportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Import Chores Data</Text>
            <Text style={styles.modalDescription}>
              Paste the exported JSON data below. This will replace all existing chores.
            </Text>
            <TextInput
              style={styles.importInput}
              value={importText}
              onChangeText={setImportText}
              placeholder="Paste JSON data here..."
              multiline
              textAlignVertical="top"
              editable={!importing}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => {
                  setShowImportModal(false);
                  setImportText('');
                }}
                disabled={importing}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonImport]}
                onPress={() => handleImportConfirm(false)}
                disabled={importing || !importText.trim()}
              >
                {importing ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalButtonImportText}>Import & Replace</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
  },
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginBottom: 16,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    padding: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionContent: {
    padding: 16,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  resetButton: {
    backgroundColor: '#ff4444',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  resetButtonDisabled: {
    opacity: 0.6,
  },
  resetButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  version: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
  },
  exportButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  exportButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  importButton: {
    backgroundColor: '#34C759',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  importButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  importInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#fff',
    minHeight: 200,
    fontFamily: 'monospace',
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#f0f0f0',
  },
  modalButtonCancelText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonImport: {
    backgroundColor: '#34C759',
  },
  modalButtonImportText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
