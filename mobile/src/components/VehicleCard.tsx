import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export const PERMISSION_LABELS: Record<string, string> = {
  manual:        '수동 승인',
  member_auto:   '회원 자동 승인',
  resident_auto: '입주자 자동 승인',
};

export interface Vehicle {
  id: string;
  plate_number: string;
  vehicle_model: string;
  manufacturer: string;
  qr_active: boolean;
  token_permission: string;
  auto_approve_start: string | null;
  auto_approve_end: string | null;
  qr_id: string | null;
}

function formatTimeRange(start: string | null, end: string | null): string | null {
  if (!start || !end) return null;
  const fmt = (t: string) => {
    const h = parseInt(t.split(':')[0], 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:00 ${ampm}`;
  };
  return `${fmt(start)} ~ ${fmt(end)}`;
}

interface Props {
  vehicle: Vehicle;
  onToggleQr: () => void;
  onIssueQr: () => void;
  onChangePermission: () => void;
  onViewHistory: () => void;
}

export function VehicleCard({
  vehicle,
  onToggleQr,
  onIssueQr,
  onChangePermission,
  onViewHistory,
}: Props) {
  const isAuto = vehicle.token_permission !== 'manual';
  const timeRange = isAuto ? formatTimeRange(vehicle.auto_approve_start, vehicle.auto_approve_end) : null;

  return (
    <View style={styles.card}>
      {/* 차량 정보 */}
      <View style={styles.header}>
        <View>
          <Text style={styles.plate}>{vehicle.plate_number}</Text>
          <Text style={styles.model}>{vehicle.vehicle_model}</Text>
        </View>
        <View style={[styles.badge, vehicle.qr_active ? styles.badgeOn : styles.badgeOff]}>
          <Text style={[styles.badgeText, vehicle.qr_active ? styles.badgeOnText : styles.badgeOffText]}>
            QR {vehicle.qr_active ? 'ON' : 'OFF'}
          </Text>
        </View>
      </View>

      {/* 승인 방식 */}
      <TouchableOpacity style={styles.permRow} onPress={onChangePermission} activeOpacity={0.7}>
        <View>
          <Text style={styles.permLabel}>이동 승인 방식</Text>
          {timeRange && <Text style={styles.permTime}>{timeRange}</Text>}
        </View>
        <Text style={styles.permValue}>
          {PERMISSION_LABELS[vehicle.token_permission] ?? '수동 승인'} ▾
        </Text>
      </TouchableOpacity>

      {/* 액션 버튼 */}
      <View style={styles.actions}>
        {!vehicle.qr_id ? (
          <TouchableOpacity style={styles.btn} onPress={onIssueQr} activeOpacity={0.7}>
            <Text style={styles.btnText}>QR 발급 신청</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.btn} onPress={onToggleQr} activeOpacity={0.7}>
            <Text style={styles.btnText}>QR {vehicle.qr_active ? '비활성화' : '활성화'}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.btn, styles.historyBtn]} onPress={onViewHistory} activeOpacity={0.7}>
          <Text style={styles.historyBtnText}>이동 이력</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  plate: { fontSize: 20, fontWeight: 'bold', color: '#1e293b' },
  model: { color: '#64748b', fontSize: 13, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeOn: { backgroundColor: '#dcfce7' },
  badgeOff: { backgroundColor: '#f1f5f9' },
  badgeText: { fontSize: 12, fontWeight: '600' },
  badgeOnText: { color: '#16a34a' },
  badgeOffText: { color: '#94a3b8' },
  permRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: '#f1f5f9',
  },
  permLabel: { color: '#64748b', fontSize: 13 },
  permTime: { color: '#1d4ed8', fontSize: 12, fontWeight: '600', marginTop: 2 },
  permValue: { color: '#1d4ed8', fontSize: 13, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  btn: {
    flex: 1,
    backgroundColor: '#eff6ff',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: { color: '#1d4ed8', fontSize: 13, fontWeight: '600' },
  historyBtn: { backgroundColor: '#f1f5f9' },
  historyBtnText: { color: '#475569', fontSize: 13, fontWeight: '600' },
});
