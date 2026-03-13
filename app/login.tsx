import { router } from 'expo-router';
import React from 'react';
import { SafeAreaView, Text, View } from 'react-native';

import Header from '@/components/Header';
import PrimaryButton from '@/components/PrimaryButton';
import TextField from '@/components/TextField';
import { useAuthStore } from '@/store/authStore';

export default function LoginScreen() {
  const employeeName = useAuthStore((s) => s.employeeName);
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);

  const [name, setName] = React.useState('');

  return (
    <SafeAreaView className="flex-1 bg-[#F3F4F6]">
      <Header title="Staff" />
      <View className="flex-1 px-4 py-6">
        {employeeName ? (
          <View className="w-full rounded-2xl border border-gray-100 bg-white p-4">
            <Text className="text-base font-semibold text-gray-900">Logged in as</Text>
            <Text className="mt-2 text-2xl font-bold text-gray-900">{employeeName}</Text>
            <View className="mt-4">
              <PrimaryButton
                label="Logout"
                variant="secondary"
                onPress={() => {
                  logout();
                  router.replace('/');
                }}
              />
            </View>
          </View>
        ) : (
          <View className="w-full rounded-2xl border border-gray-100 bg-white p-4">
            <TextField
              label="Employee Name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Amina"
              autoCapitalize="words"
            />
            <View className="mt-4">
              <PrimaryButton
                label="Login"
                onPress={() => {
                  login(name);
                  router.replace('/');
                }}
                disabled={!name.trim()}
              />
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
