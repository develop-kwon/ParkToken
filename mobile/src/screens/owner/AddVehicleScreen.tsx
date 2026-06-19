import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
  ScrollView, Switch,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { vehicleApi } from '../../lib/api';

const schema = z.object({
  plate_number: z.string().min(4, '차량번호를 입력하세요.').max(10),
  vehicle_model: z.string().min(1, '차종을 입력하세요.'),
  manufacturer: z.enum(['hyundai', 'kia', 'other']),
  connected_car_account: z.string().optional(),
  connected_car_password: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

const MANUFACTURERS = [
  { value: 'hyundai', label: '현대 (Bluelink)' },
  { value: 'kia', label: '기아 (UVO)' },
  { value: 'other', label: '기타' },
] as const;

export default function AddVehicleScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);
  const [showConnectedCar, setShowConnectedCar] = useState(false);

  const { control, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      plate_number: '',
      vehicle_model: '',
      manufacturer: 'hyundai',
      connected_car_account: '',
      connected_car_password: '',
    },
  });

  const selectedManufacturer = watch('manufacturer');

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const payload: any = {
        plate_number: data.plate_number.replace(/\s/g, '').toUpperCase(),
        vehicle_model: data.vehicle_model,
        manufacturer: data.manufacturer,
      };
      if (showConnectedCar && data.connected_car_account && data.connected_car_password) {
        payload.connected_car_account = data.connected_car_account;
        payload.connected_car_password = data.connected_car_password;
      }

      await vehicleApi.addVehicle(payload);
      Alert.alert('등록 완료', '차량이 등록되었습니다.', [
        { text: '확인', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      Alert.alert('등록 실패', e.response?.data?.error || '오류가 발생했습니다.');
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
        <View style={styles.form}>
          {/* 차량번호 */}
          <View style={styles.field}>
            <Text style={styles.label}>차량번호</Text>
            <Controller
              control={control}
              name="plate_number"
              render={({ field }) => (
                <TextInput
                  style={[styles.input, errors.plate_number && styles.inputError]}
                  placeholder="예: 12가 3456"
                  autoCapitalize="characters"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />
            {errors.plate_number && <Text style={styles.error}>{errors.plate_number.message}</Text>}
          </View>

          {/* 차종 */}
          <View style={styles.field}>
            <Text style={styles.label}>차종</Text>
            <Controller
              control={control}
              name="vehicle_model"
              render={({ field }) => (
                <TextInput
                  style={[styles.input, errors.vehicle_model && styles.inputError]}
                  placeholder="예: 아반떼, K5, 쏘나타"
                  value={field.value}
                  onChangeText={field.onChange}
                />
              )}
            />
            {errors.vehicle_model && <Text style={styles.error}>{errors.vehicle_model.message}</Text>}
          </View>

          {/* 제조사 선택 */}
          <View style={styles.field}>
            <Text style={styles.label}>제조사</Text>
            <View style={styles.manufacturerGroup}>
              {MANUFACTURERS.map((m) => (
                <TouchableOpacity
                  key={m.value}
                  style={[
                    styles.manufacturerBtn,
                    selectedManufacturer === m.value && styles.manufacturerBtnActive,
                  ]}
                  onPress={() => setValue('manufacturer', m.value)}
                >
                  <Text
                    style={[
                      styles.manufacturerBtnText,
                      selectedManufacturer === m.value && styles.manufacturerBtnTextActive,
                    ]}
                  >
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 커넥티드카 계정 */}
          {selectedManufacturer !== 'other' && (
            <View style={styles.connectedCarSection}>
              <View style={styles.connectedCarToggle}>
                <View>
                  <Text style={styles.connectedCarLabel}>
                    {selectedManufacturer === 'hyundai' ? 'Bluelink' : 'UVO'} 계정 연동
                  </Text>
                  <Text style={styles.connectedCarSub}>원격 잠금 해제 및 시동 제어에 필요합니다.</Text>
                </View>
                <Switch
                  value={showConnectedCar}
                  onValueChange={setShowConnectedCar}
                  trackColor={{ true: '#1d4ed8' }}
                />
              </View>

              {showConnectedCar && (
                <View style={styles.connectedCarFields}>
                  <View style={styles.field}>
                    <Text style={styles.label}>계정 ID</Text>
                    <Controller
                      control={control}
                      name="connected_car_account"
                      render={({ field }) => (
                        <TextInput
                          style={styles.input}
                          placeholder="커넥티드카 앱 아이디"
                          autoCapitalize="none"
                          value={field.value}
                          onChangeText={field.onChange}
                        />
                      )}
                    />
                  </View>
                  <View style={styles.field}>
                    <Text style={styles.label}>비밀번호</Text>
                    <Controller
                      control={control}
                      name="connected_car_password"
                      render={({ field }) => (
                        <TextInput
                          style={styles.input}
                          placeholder="커넥티드카 앱 비밀번호"
                          secureTextEntry
                          value={field.value}
                          onChangeText={field.onChange}
                        />
                      )}
                    />
                  </View>
                </View>
              )}
            </View>
          )}

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              💡 차량 등록 후 QR 스티커를 발급받아 차량에 부착하면 서비스가 활성화됩니다.
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? '등록 중...' : '차량 등록'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 20 },
  form: {},
  field: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: '#d1d5db', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, backgroundColor: '#fff',
  },
  inputError: { borderColor: '#ef4444' },
  error: { color: '#ef4444', fontSize: 12, marginTop: 4 },
  manufacturerGroup: { flexDirection: 'row', gap: 8 },
  manufacturerBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center',
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#e2e8f0',
  },
  manufacturerBtnActive: { backgroundColor: '#eff6ff', borderColor: '#1d4ed8' },
  manufacturerBtnText: { fontSize: 13, color: '#64748b', fontWeight: '500' },
  manufacturerBtnTextActive: { color: '#1d4ed8', fontWeight: '700' },
  connectedCarSection: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16,
  },
  connectedCarToggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  connectedCarLabel: { fontSize: 14, fontWeight: '600', color: '#1e293b' },
  connectedCarSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  connectedCarFields: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: '#f1f5f9' },
  infoBox: {
    backgroundColor: '#f0fdf4', borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: '#bbf7d0', marginBottom: 8,
  },
  infoText: { fontSize: 13, color: '#15803d', lineHeight: 20 },
  button: {
    backgroundColor: '#1d4ed8', borderRadius: 12, paddingVertical: 16,
    alignItems: 'center', marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
