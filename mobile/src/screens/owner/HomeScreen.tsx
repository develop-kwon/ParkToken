import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { vehicleApi } from '../../lib/api';
import { VehicleCard } from '../../components/VehicleCard';
import { PermissionModal } from '../../components/PermissionModal';
import type { Vehicle } from '../../components/VehicleCard';

export default function HomeScreen({ navigation }: any) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [user, setUser] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal] = useState<{ visible: boolean; vehicle: Vehicle | null }>({
    visible: false,
    vehicle: null,
  });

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

  const handleToggleQr = async (vehicle: Vehicle) => {
    try {
      await vehicleApi.setQrActive(vehicle.id, !vehicle.qr_active);
      fetchData();
    } catch {
      Alert.alert('오류', 'QR 상태 변경에 실패했습니다.');
    }
  };

  const handleIssueQr = async (vehicleId: string) => {
    try {
      await vehicleApi.issueQr(vehicleId);
      Alert.alert('QR 발급 완료', 'QR 스티커가 발급되었습니다. 등록 주소로 배송될 예정입니다.');
      fetchData();
    } catch (e: any) {
      Alert.alert('오류', e.response?.data?.error || 'QR 발급에 실패했습니다.');
    }
  };

  const handleSavePermission = async (
    permission: string,
    start: string | null,
    end: string | null,
  ) => {
    if (!modal.vehicle) return;
    try {
      await vehicleApi.setPermission(modal.vehicle.id, permission, start, end);
      fetchData();
    } catch {
      Alert.alert('오류', '저장에 실패했습니다.');
    }
    setModal({ visible: false, vehicle: null });
  };

  return (
    <>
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
          <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
            <Text style={styles.settingsText}>설정</Text>
          </TouchableOpacity>
        </View>

        {/* QR 스캔 버튼 */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.scanBtn} onPress={() => navigation.navigate('QrScan')}>
            <Text style={styles.scanBtnText}>📱 QR 스캔</Text>
            <Text style={styles.scanBtnSub}>이중주차 차량 이동 요청</Text>
          </TouchableOpacity>
        </View>

        {/* 차량 목록 */}
        <Text style={styles.sectionTitle}>등록 차량</Text>

        {vehicles.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>등록된 차량이 없습니다.</Text>
            <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddVehicle')}>
              <Text style={styles.addBtnText}>+ 차량 등록</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.section}>
            {vehicles.map((v) => (
              <VehicleCard
                key={v.id}
                vehicle={v}
                onToggleQr={() => handleToggleQr(v)}
                onIssueQr={() => handleIssueQr(v.id)}
                onChangePermission={() => setModal({ visible: true, vehicle: v })}
                onViewHistory={() =>
                  navigation.navigate('MovementHistory', { vehicleId: v.id })
                }
              />
            ))}

            <TouchableOpacity
              style={styles.addVehicleLink}
              onPress={() => navigation.navigate('AddVehicle')}
            >
              <Text style={styles.addVehicleLinkText}>+ 차량 추가</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <PermissionModal
        visible={modal.visible}
        vehicle={modal.vehicle}
        onClose={() => setModal({ visible: false, vehicle: null })}
        onSave={handleSavePermission}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 24,
    paddingTop: 56,
    backgroundColor: '#1d4ed8',
  },
  greeting:     { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  subtitle:     { color: '#bfdbfe', marginTop: 4, fontSize: 14 },
  settingsText: { color: '#bfdbfe', fontSize: 14, marginTop: 4 },
  section:       { paddingHorizontal: 16, gap: 10 },
  scanBtn: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginTop: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  scanBtnText: { fontSize: 18, fontWeight: '600', color: '#1d4ed8' },
  scanBtnSub:  { fontSize: 13, color: '#64748b', marginTop: 2 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 8,
  },
  emptyCard: {
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  emptyText:          { color: '#94a3b8', fontSize: 15 },
  addBtn:             { marginTop: 16, backgroundColor: '#1d4ed8', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  addBtnText:         { color: '#fff', fontWeight: '600' },
  addVehicleLink:     { alignItems: 'center', paddingVertical: 12 },
  addVehicleLinkText: { color: '#1d4ed8', fontSize: 15, fontWeight: '600' },
});
