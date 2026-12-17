import React, { useCallback, useMemo, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator, BottomTabBar } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FinanceProvider, useFinance } from './src/store';
import { useTheme } from './src/theme';
import Dashboard from './src/screens/Dashboard';
import Transactions from './src/screens/Transactions';
import Wallet from './src/screens/Wallet';
import Plan from './src/screens/Plan';
import Reports from './src/screens/Reports';
import TransactionForm from './src/components/TransactionForm';

const Tab = createBottomTabNavigator();
const ICONS = { Resumo: 'home-outline', Lançamentos: 'list-outline', Contas: 'card-outline', Planejar: 'flag-outline', Relatórios: 'bar-chart-outline' };

function Shell() {
  const C = useTheme();
  const { state, openForm } = useFinance();
  const [barH, setBarH] = useState(64);

  // Mede a barra de abas real (inclui os insets do aparelho) para posicionar o botão +
  const renderTabBar = useCallback(
    (props) => (
      <View onLayout={(e) => setBarH(Math.round(e.nativeEvent.layout.height))}>
        <BottomTabBar {...props} />
      </View>
    ),
    []
  );

  const navTheme = useMemo(() => {
    const base = C.dark ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: C.paper, card: C.card, text: C.ink, border: C.line, primary: C.primary } };
  }, [C]);

  if (!state.loaded) {
    return <View style={[s.center, { backgroundColor: C.paper }]}><ActivityIndicator color={C.primary} size="large" /></View>;
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <NavigationContainer theme={navTheme}>
        <Tab.Navigator
          tabBar={renderTabBar}
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: C.primary,
            tabBarInactiveTintColor: C.muted,
            tabBarIcon: ({ color, size }) => <Ionicons name={ICONS[route.name]} size={size} color={color} />,
          })}
        >
          <Tab.Screen name="Resumo" component={Dashboard} />
          <Tab.Screen name="Lançamentos" component={Transactions} />
          <Tab.Screen name="Contas" component={Wallet} />
          <Tab.Screen name="Planejar" component={Plan} />
          <Tab.Screen name="Relatórios" component={Reports} />
        </Tab.Navigator>
      </NavigationContainer>
      <TouchableOpacity
        style={[s.fab, { bottom: barH + 16, backgroundColor: C.primary }]}
        onPress={() => openForm()}
        accessibilityRole="button"
        accessibilityLabel="Novo lançamento"
      >
        <Ionicons name="add" size={30} color={C.onColor} />
      </TouchableOpacity>
      <TransactionForm />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <FinanceProvider><Shell /></FinanceProvider>
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', right: 20, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', elevation: 6 },
});
