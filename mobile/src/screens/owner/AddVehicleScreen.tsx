import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
  ScrollView, Switch,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { vehicleApi } from '../../lib/api';
import { FormField } from '../../components/FormField';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';

const schema = z.object({
  plate_number:  z.string().min(4, '차량번호를 입력하세요.').max(10),
  vehicle_model: z.string().min(1, '차종을 입력하세요.'),
  manufacturer:  z.enum(['hyundai', 'kia', 'other']),
  connected_car_account:  z.string().optional(),
  connected_car_password: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

const MANUFACTURERS = [
  { value: 'hyundai', label: '현대 (Bluelink)' },
  { value: 'kia',     label: '기아 (UVO)' },
  { value: 'other',   label: '기타' },
] as const;

export default function AddVehicleScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);
  const [showConnectedCar, setShowConnectedCar] = useState(false);

  const { control, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      plate_number: '', vehicle_model: '', manufacturer: 'hyundai',
      connected_car_account: '', connected_car_password: '',
    },
  });

  const selectedMfr = watch('manufacturer');

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const payload: any = {
        plate_number:  data.plate_number.replace(/\s/g, '').toUpperCase(),
        vehicle_model: data.vehicle_model,
        manufacturer:  data.manufacturer,
      };
      if (showConnectedCar && data.connected_car_account && data.connected_car_password) {
        payload.connected_car_account  = data.connected_car_account;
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

  const connectedCarLabel = selectedMfr === 'hyundai' ? 'Bluelink' : 'UVO';

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        <FormField label="차량번호" error={errors.plate_number?.message}>
          <Controller control={control} name="plate_number" render={({ field }) => (
            <FormInput placeholder="예: 12가 3456" autoCapitalize="characters"
              hasError={!!errors.plate_number} value={field.value} onChangeText={field.onChange} />
          )} />
        </FormField>

        <FormField label="차종" error={errors.vehicle_model?.message}>
          <Controller control={control} name="vehicle_model" render={({ field }) => (
            <FormInput placeholder="예: 아반떼, K5, 쏘나타"
              hasError={!!errors.vehicle_model} value={field.value} onChangeText={field.onChange} />
          )} />
        </FormField>

        {/* 제조사 선택 */}
        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>제조사</Text>
          <View style={styles.mfrGroup}>
            {MANUFACTURERS.map((m) => {
              const active = selectedMfr === m.value;
              return (
                <TouchableOpacity
                  key={m.value}
                  style={[styles.mfrBtn, active && styles.mfrBtnActive]}
                  onPress={() => setValue('manufacturer', m.value)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.mfrBtnText, active && styles.mfrBtnTextActive]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 커넥티드카 계정 */}
        {selectedMfr !== 'other' && (
          <View style={styles.connectedSection}>
            <View style={styles.connectedToggle}>
              <View style={{ flex: 1 }}>
                <Text style={styles.connectedLabel}>{connectedCarLabel} 계정 연동</Text>
                <Text style={styles.connectedSub}>원격 잠금 해제 및 시동 제어에 필요합니다.</Text>
              </View>
              <Switch value={showConnectedCar} onValueChange={setShowConnectedCar} trackColor={{ true: '#1d4ed8' }} />
            </View>

            {showConnectedCar && (
              <View style={styles.connectedFields}>
                <FormField label="계정 ID">
                  <Controller control={control} name="connected_car_account" render={({ field }) => (
                    <FormInput placeholder="커넥티드카 앱 아이디" autoCapitalize="none"
                      value={field.value} onChangeText={field.onChange} />
                  )} />
                </FormField>
                <FormField label="비밀번호">
                  <Controller control={control} name="connected_car_password" render={({ field }) => (
                    <FormInput placeholder="커넥티드카 앱 비밀번호" secureTextEntry
                      value={field.value} onChangeText={field.onChange} />
                  )} />
                </FormField>
              </View>
            )}
          </View>
        )}

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 차량 등록 후 QR 스티커를 발급받아 차량에 부착하면 서비스가 활성화됩니다.
          </Text>
        </View>

        <PrimaryButton
          title={loading ? '등록 중...' : '차량 등록'}
          onPress={handleSubmit(onSubmit)}
          loading={loading}
          style={styles.btn}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content:   { padding: 20, paddingBottom: 40 },
  fieldWrap: { marginBottom: 16 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  mfrGroup:  { flexDirection: 'row', gap: 8 },
  mfrBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center',
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#e2e8f0',
  },
  mfrBtnActive:     { backgroundColor: '#eff6ff', borderColor: '#1d4ed8' },
  mfrBtnText:       { fontSize: 13, color: '#64748b', fontWeight: '500' },
  mfrBtnTextActive: { color: '#1d4ed8', fontWeight: '700' },
  connectedSection: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16,
  },
  connectedToggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  connectedLabel:  { fontSize: 14, fontWeight: '600', color: '#1e293b' },
  connectedSub:    { fontSize: 12, color: '#64748b', marginTop: 2 },
  connectedFields: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: '#f1f5f9' },
  infoBox: {
    backgroundColor: '#f0fdf4', borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: '#bbf7d0', marginBottom: 8,
  },
  infoText: { fontSize: 13, color: '#15803d', lineHeight: 20 },
  btn: { marginTop: 8 },
});
