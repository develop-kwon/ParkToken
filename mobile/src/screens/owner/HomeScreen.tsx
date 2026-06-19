import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { vehicleApi } from '../../lib/api';

interface Vehicle {
  id: string;
  plate_number: string;
  vehicle_model: string;
  manufacturer: string;
  qr_active: boolean;
  token_permission: string;
  qr_id: string | null;
}

const PERMISSION_LABELS: Record<string, string> = {
  same_complex: '같은 단지 입주자만',
  members_only: '회원만',
  manual: '수동 승인',
};

export default function HomeScreen({ navigation }: any) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [user, setUser] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [vehiclesRes, userStr] = await Promise.all([
        vehicleApi.getVehicles(),
        AsyncStorage.getItem('user'),
      ]);
      setVehicles(vehiclesRes.data);
      if (userStr) setUser(JSON.parse(userStr));
    } catch {
      // 인증 오류는 interceptor가 처리
    }
  }, []);

  useEffect(() => { fetchData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const toggleQr = async (vehicle: Vehicle) => {
    try {
      await vehicleApi.setQrActive(vehicle.id, !vehicle.qr_active);
      fetchData();
    } catch {
      Alert.alert('오류', 'QR 상태 변경에 실패했습니다.');
    }
  };

  const issueQr = async (vehicleId: string) => {
    try {
      const res = await vehicleApi.issueQr(vehicleId);
      Alert.alert('QR 발급 완료', 'QR 스티커가 발급되었습니다. 등록 주소로 배송될 예정입니다.');
      fetchData();
    } catch (e: any) {
      Alert.alert('오류', e.response?.data?.error || 'QR 발급에 실패했습니다.');
    }
  };

  const changePermission = (vehicle: Vehicle) => {
    const options = [
      { label: '같은 단지 입주자만', value: 'same_complex' },
      { label: '회원만', value: 'members_only' },
      { label: '수동 승인', value: 'manual' },
    ];
    Alert.alert(
      '토큰 허용 수준',
      '차량 이동 요청을 허용할 대상을 선택하세요.',
      options
        .map((opt) => ({
          text: opt.label + (vehicle.token_permission === opt.value ? ' ✓' : ''),
          onPress: async () => {
            await vehicleApi.setPermission(vehicle.id, opt.value);
            fetchData();
          },
        }))
        .concat([{ text: '취소', onPress: () => {} }])
    );
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(['auth_token', 'user']);
    navigation.replace('Auth');
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* 헤더 */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>안녕하세요, {user?.name}님</Text>
          <Text style={styles.subtitle}>내 차량 현황</Text>
        </View>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.logoutText}>로그아웃</Text>
        </TouchableOpacity>
      </View>

      {/* 빠른 액션 */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => navigation.navigate('QrScan')}
        >
          <Text style={styles.scanButtonText}>📱 QR 스캔</Text>
          <Text style={styles.scanButtonSub}>이중주차 차량 이동 요청</Text>
        </TouchableOpacity>
      </View>

      {/* 차량 목록 */}
      <Text style={styles.sectionTitle}>등록 차량</Text>

      {vehicles.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>등록된 차량이 없습니다.</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddVehicle')}
          >
            <Text style={styles.addButtonText}>+ 차량 등록</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {vehicles.map((vehicle) => (
            <View key={vehicle.id} style={styles.vehicleCard}>
              <View style={styles.vehicleHeader}>
                <View>
                  <Text style={styles.plateNumber}>{vehicle.plate_number}</Text>
                  <Text style={styles.vehicleModel}>{vehicle.vehicle_model}</Text>
                </View>
                <View style={[styles.qrBadge, vehicle.qr_active ? styles.qrActive : styles.qrInactive]}>
                  <Text style={[styles.qrBadgeText, vehicle.qr_active ? styles.qrActiveText : styles.qrInactiveText]}>
                    QR {vehicle.qr_active ? 'ON' : 'OFF'}
                  </Text>
                </View>
              </View>

              <View style={styles.permissionRow}>
                <Text style={styles.permissionLabel}>허용 수준</Text>
                <TouchableOpacity onPress={() => changePermission(vehicle)}>
                  <Text style={styles.permissionValue}>
                    {PERMISSION_LABELS[vehicle.token_permission]} ▾
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.vehicleActions}>
                {!vehicle.qr_id ? (
                  <TouchableOpacity style={styles.actionBtn} onPress={() => issueQr(vehicle.id)}>
                    <Text style={styles.actionBtnText}>QR 발급 신청</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.actionBtn} onPress={() => toggleQr(vehicle)}>
                    <Text style={styles.actionBtnText}>QR {vehicle.qr_active ? '비활성화' : '활성화'}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.actionBtn, styles.historyBtn]}
                  onPress={() => navigation.navigate('MovementHistory', { vehicleId: vehicle.id })}
                >
                  <Text style={styles.historyBtnText}>이동 이력</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <TouchableOpacity
            style={styles.addVehicleLink}
            onPress={() => navigation.navigate('AddVehicle')}
          >
            <Text style={styles.addVehicleLinkText}>+ 차량 추가</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 24, paddingTop: 56, backgroundColor: '#1d4ed8' },
  greeting: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  subtitle: { color: '#bfdbfe', marginTop: 4, fontSize: 14 },
  logoutText: { color: '#bfdbfe', fontSize: 14, marginTop: 4 },
  quickActions: { padding: 16 },
  scanButton: { backgroundColor: '#fff', borderRadius: 16, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  scanButtonText: { fontSize: 18, fontWeight: '600', color: '#1d4ed8' },
  scanButtonSub: { fontSize: 13, color: '#64748b', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b', paddingHorizontal: 16, marginBottom: 8 },
  emptyCard: { margin: 16, backgroundColor: '#fff', borderRadius: 16, padding: 32, alignItems: 'center' },
  emptyText: { color: '#94a3b8', fontSize: 15 },
  addButton: { marginTop: 16, backgroundColor: '#1d4ed8', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  addButtonText: { color: '#fff', fontWeight: '600' },
  vehicleCard: { margin: 16, marginTop: 8, backgroundColor: '#fff', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  vehicleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  plateNumber: { fontSize: 20, fontWeight: 'bold', color: '#1e293b' },
  vehicleModel: { color: '#64748b', fontSize: 13, marginTop: 2 },
  qrBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  qrActive: { backgroundColor: '#dcfce7' },
  qrInactive: { backgroundColor: '#f1f5f9' },
  qrBadgeText: { fontSize: 12, fontWeight: '600' },
  qrActiveText: { color: '#16a34a' },
  qrInactiveText: { color: '#94a3b8' },
  permissionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderColor: '#f1f5f9' },
  permissionLabel: { color: '#64748b', fontSize: 13 },
  permissionValue: { color: '#1d4ed8', fontSize: 13, fontWeight: '600' },
  vehicleActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtn: { flex: 1, backgroundColor: '#eff6ff', paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  actionBtnText: { color: '#1d4ed8', fontSize: 13, fontWeight: '600' },
  historyBtn: { backgroundColor: '#f1f5f9' },
  historyBtnText: { color: '#475569', fontSize: 13, fontWeight: '600' },
  addVehicleLink: { alignItems: 'center', padding: 16 },
  addVehicleLinkText: { color: '#1d4ed8', fontSize: 15, fontWeight: '600' },
});
