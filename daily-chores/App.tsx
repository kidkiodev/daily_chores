import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TouchableOpacity, Text } from 'react-native';
import ChoreListScreen from './screens/ChoreListScreen';
import AddChoreScreen from './screens/AddChoreScreen';
import SettingsScreen from './screens/SettingsScreen';
import { ErrorBoundary } from './components/ErrorBoundary';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <ErrorBoundary>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Stack.Navigator
          initialRouteName="ChoreList"
          screenOptions={{
            headerStyle: {
              backgroundColor: '#007AFF',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: '600',
            },
          }}
        >
          <Stack.Screen
            name="ChoreList"
            component={ChoreListScreen}
            options={({ navigation }) => ({
              title: 'Daily Chores',
              headerRight: () => (
                <TouchableOpacity
                  onPress={() => navigation.navigate('Settings')}
                  style={{ marginRight: 16 }}
                  activeOpacity={0.7}
                >
                  <Text style={{ color: '#fff', fontSize: 16 }}>⚙️</Text>
                </TouchableOpacity>
              ),
            })}
          />
          <Stack.Screen
            name="AddChore"
            component={AddChoreScreen}
            options={({ route }) => ({
              title: (route.params as any)?.choreId ? 'Edit Chore' : 'Add Chore',
            })}
          />
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ title: 'Settings' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </ErrorBoundary>
  );
}
