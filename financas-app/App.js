import React from 'react';
import { View, TouchableOpacity, StyleSheet, StatusBar, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FinanceProvider, useFinance } from './src/store';
import { C } from './src/theme';
import Dashboard from './src/screens/Dashboard';
import Transactions from './src/screens/Transactions';
import Budgets from './src/screens/Budgets';
import Reports from './src/screens/Reports';
import TransactionForm from './src/components/TransactionForm';

const Tab = createBottomTabNavigator();
const ICONS = { Resumo: 'wallet-outline', Lançamentos: 'list-outline', Orçamentos: 'pie-chart-outline', Relatórios: 'bar-chart-outline' };

function Shell() {
  const { state, openForm } = useFinance();
  if (!state.loaded) return <View style={s.center}><ActivityIndicator color={C.primary} size="large" /></View>;
  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: C.primary,
            tabBarInactiveTintColor: C.muted,
            tabBarIcon: ({ color, size }) => <Ionicons name={ICONS[route.name]} size={size} color={color} />,
          })}
        >
          <Tab.Screen name="Resumo" component={Dashboard} />
          <Tab.Screen name="Lançamentos" component={Transactions} />
          <Tab.Screen name="Orçamentos" component={Budgets} />
          <Tab.Screen name="Relatórios" component={Reports} />
        </Tab.Navigator>
      </NavigationContainer>
      <TouchableOpacity style={s.fab} onPress={() => openForm()} accessibilityLabel="Novo lançamento">
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>
      <TransactionForm />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <FinanceProvider><Shell /></FinanceProvider>
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },
  fab: { position: 'absolute', right: 20, bottom: 120, width: 58, height: 58, borderRadius: 29, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', elevation: 6 },
});
