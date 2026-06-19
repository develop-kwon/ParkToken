import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
  ScrollView, Switch,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '../../lib/api';

const schema = z.object({
  name: z.string().min(2, '이름을 2자 이상 입력하세요.'),
  email: z.string().email('올바른 이메일을 입력하세요.'),
  password: z.string().min(8, '비밀번호는 8자 이상이어야 합니다.'),
  phone: z.string().regex(/^01[0-9]{8,9}$/, '올바른 휴대폰 번호를 입력하세요. (예: 01012345678)'),
  unit_number: z.string().optional(),
  complex_id: z.string().uuid('올바른 단지 ID 형식이 아닙니다.').optional().or(z.literal('')),
});
type FormData = z.infer<typeof schema>;

export default function RegisterScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);
  const [isApartmentMode, setIsApartmentMode] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', phone: '', unit_number: '', complex_id: '' },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const payload: any = {
        name: data.name,
        email: data.email,
        password: data.password,
        phone: data.phone,
      };
      if (isApartmentMode && data.unit_number && data.complex_id) {
        payload.unit_number = data.unit_number;
        payload.complex_id = data.complex_id;
      }

      const res = await authApi.register(payload);
      await AsyncStorage.setItem('auth_token', res.data.token);
      await AsyncStorage.setItem('user', JSON.stringify(res.data.user));
      navigation.replace('Main');
    } catch (e: any) {
      Alert.alert('회원가입 실패', e.response?.data?.error || '오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.logo}>ParkToken</Text>
          <Text style={styles.subtitle}>회원가입</Text>
        </View>

        <View style={styles.form}>
          <Field label="이름" error={errors.name?.message}>
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <TextInput
                  style={[styles.input, errors.name && styles.inputError]}
                  placeholder="홍길동"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />
          </Field>

          <Field label="이메일" error={errors.email?.message}>
            <Controller
              control={control}
              name="email"
              render={({ field }) => (
                <TextInput
                  style={[styles.input, errors.email && styles.inputError]}
                  placeholder="example@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />
          </Field>

          <Field label="비밀번호" error={errors.password?.message}>
            <Controller
              control={control}
              name="password"
              render={({ field }) => (
                <TextInput
                  style={[styles.input, errors.password && styles.inputError]}
                  placeholder="8자 이상"
                  secureTextEntry
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />
          </Field>

          <Field label="휴대폰 번호" error={errors.phone?.message}>
            <Controller
              control={control}
              name="phone"
              render={({ field }) => (
                <TextInput
                  style={[styles.input, errors.phone && styles.inputError]}
                  placeholder="01012345678"
                  keyboardType="phone-pad"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />
          </Field>

          {/* 아파트 모드 입주자 인증 */}
          <View style={styles.apartmentToggle}>
            <View>
              <Text style={styles.apartmentToggleLabel}>입주자 인증 (아파트 모드)</Text>
              <Text style={styles.apartmentToggleSub}>관리사무소 등록 정보로 인증합니다.</Text>
            </View>
            <Switch
              value={isApartmentMode}
              onValueChange={setIsApartmentMode}
              trackColor={{ true: '#1d4ed8' }}
            />
          </View>

          {isApartmentMode && (
            <View style={styles.apartmentSection}>
              <Field label="단지 ID" error={errors.complex_id?.message}>
                <Controller
                  control={control}
                  name="complex_id"
                  render={({ field }) => (
                    <TextInput
                      style={[styles.input, errors.complex_id && styles.inputError]}
                      placeholder="관리사무소에서 안내받은 단지 ID"
                      autoCapitalize="none"
                      value={field.value}
                      onChangeText={field.onChange}
                    />
                  )}
                />
              </Field>

              <Field label="동·호수" error={errors.unit_number?.message}>
                <Controller
                  control={control}
                  name="unit_number"
                  render={({ field }) => (
                    <TextInput
                      style={[styles.input, errors.unit_number && styles.inputError]}
                      placeholder="예: 101동501호"
                      value={field.value}
                      onChangeText={field.onChange}
                    />
                  )}
                />
              </Field>
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? '가입 중...' : '회원가입'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.link}>
            <Text style={styles.linkText}>이미 계정이 있으신가요? 로그인</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 16 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 32 },
  logo: { fontSize: 32, fontWeight: 'bold', color: '#1d4ed8', letterSpacing: -1 },
  subtitle: { color: '#64748b', marginTop: 4, fontSize: 16 },
  form: {},
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: '#d1d5db', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, backgroundColor: '#fff',
  },
  inputError: { borderColor: '#ef4444' },
  error: { color: '#ef4444', fontSize: 12, marginTop: 4 },
  apartmentToggle: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#eff6ff', borderRadius: 12, padding: 16, marginTop: 20,
  },
  apartmentToggleLabel: { fontSize: 14, fontWeight: '600', color: '#1d4ed8' },
  apartmentToggleSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  apartmentSection: {
    backgroundColor: '#f8fafc', borderRadius: 12, padding: 16, marginTop: 8,
    borderWidth: 1, borderColor: '#e2e8f0',
  },
  button: {
    backgroundColor: '#1d4ed8', borderRadius: 12, paddingVertical: 16,
    alignItems: 'center', marginTop: 28,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  link: { alignItems: 'center', marginTop: 16 },
  linkText: { color: '#1d4ed8', fontSize: 14 },
});
