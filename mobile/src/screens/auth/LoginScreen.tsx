import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '../../lib/api';
import { FormField } from '../../components/FormField';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';

const schema = z.object({
  email:    z.string().email('올바른 이메일을 입력하세요.'),
  password: z.string().min(1, '비밀번호를 입력하세요.'),
});
type FormData = z.infer<typeof schema>;

export default function LoginScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await authApi.login(data.email, data.password);
      await AsyncStorage.setItem('auth_token', res.data.token);
      await AsyncStorage.setItem('user', JSON.stringify(res.data.user));
      navigation.replace('Main');
    } catch (e: any) {
      Alert.alert('로그인 실패', e.response?.data?.error || '오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.logo}>ParkToken</Text>
          <Text style={styles.subtitle}>QR 기반 이중주차 차량 이동 서비스</Text>
        </View>

        <FormField label="이메일" error={errors.email?.message}>
          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <FormInput
                placeholder="이메일 입력"
                keyboardType="email-address"
                autoCapitalize="none"
                hasError={!!errors.email}
                value={field.value}
                onChangeText={field.onChange}
              />
            )}
          />
        </FormField>

        <FormField label="비밀번호" error={errors.password?.message}>
          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <FormInput
                placeholder="비밀번호 입력"
                secureTextEntry
                hasError={!!errors.password}
                value={field.value}
                onChangeText={field.onChange}
              />
            )}
          />
        </FormField>

        <PrimaryButton
          title={loading ? '로그인 중...' : '로그인'}
          onPress={handleSubmit(onSubmit)}
          loading={loading}
          style={styles.btn}
        />

        <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.link}>
          <Text style={styles.linkText}>계정이 없으신가요? 회원가입</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content:   { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header:    { alignItems: 'center', marginBottom: 40 },
  logo:      { fontSize: 32, fontWeight: 'bold', color: '#1d4ed8', letterSpacing: -1 },
  subtitle:  { color: '#64748b', marginTop: 8, textAlign: 'center' },
  btn:       { marginTop: 24 },
  link:      { alignItems: 'center', marginTop: 16 },
  linkText:  { color: '#1d4ed8', fontSize: 14 },
});
