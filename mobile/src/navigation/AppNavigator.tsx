import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator, View } from 'react-native';

import { IS_MOCK, mockUser$ } from '../lib/mockData';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import HomeScreen from '../screens/owner/HomeScreen';
import AddVehicleScreen from '../screens/owner/AddVehicleScreen';
import MovementHistoryScreen from '../screens/owner/MovementHistoryScreen';
import SettingsScreen from '../screens/owner/SettingsScreen';
import QrScanScreen from '../screens/requester/QrScanScreen';
import TokenDisplayScreen from '../screens/requester/TokenDisplayScreen';
import TokenPendingScreen from '../screens/requester/TokenPendingScreen';

const Stack = createStackNavigator();

const HEADER_STYLE = {
  headerStyle: { backgroundColor: '#1d4ed8' },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: 'bold' as const },
};

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

function MainStack() {
  return (
    <Stack.Navigator screenOptions={HEADER_STYLE}>
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddVehicle"
        component={AddVehicleScreen}
        options={{ title: '차량 등록' }}
      />
      <Stack.Screen
        name="MovementHistory"
        component={MovementHistoryScreen}
        options={{ title: '이동 이력' }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: '설정' }}
      />
      <Stack.Screen
        name="QrScan"
        component={QrScanScreen}
        options={{ title: 'QR 스캔', headerTransparent: true, headerTintColor: '#fff' }}
      />
      <Stack.Screen
        name="TokenDisplay"
        component={TokenDisplayScreen}
        options={{ title: '이동 토큰', headerBackTitle: '돌아가기' }}
      />
      <Stack.Screen
        name="TokenPending"
        component={TokenPendingScreen}
        options={{ title: '승인 대기 중', headerBackTitle: '돌아가기' }}
      />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    if (IS_MOCK) {
      AsyncStorage.setItem('auth_token', 'mock-token');
      AsyncStorage.setItem('user', JSON.stringify(mockUser$));
      setIsLoggedIn(true);
      return;
    }
    AsyncStorage.getItem('auth_token').then((token) => {
      setIsLoggedIn(!!token);
    });
  }, []);

  if (isLoggedIn === null) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#1d4ed8" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isLoggedIn ? (
          <Stack.Screen name="Main" component={MainStack} />
        ) : (
          <Stack.Screen name="Auth" component={AuthStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
