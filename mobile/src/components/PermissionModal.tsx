import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { TimeRangePicker } from './TimeRangePicker';
import type { Vehicle } from './VehicleCard';

const OPTIONS = [
  { value: 'manual',        label: '수동 승인',       desc: '이동 요청마다 직접 확인합니다.' },
  { value: 'member_auto',   label: '회원 자동 승인',  desc: '앱 가입 회원의 요청을 자동 승인합니다.' },
  { value: 'resident_auto', label: '입주자 자동 승인', desc: '같은 단지 입주자의 요청을 자동 승인합니다.' },
];

const DEFAULT_START = '07:00';
const DEFAULT_END   = '22:00';

interface Props {
  visible: boolean;
  vehicle: Vehicle | null;
  onClose: () => void;
  onSave: (permission: string, start: string | null, end: string | null) => void;
}

export function PermissionModal({ visible, vehicle, onClose, onSave }: Props) {
  const [permission, setPermission] = useState('manual');
  const [start, setStart] = useState(DEFAULT_START);
  const [end, setEnd]     = useState(DEFAULT_END);

  // 모달 열릴 때 차량 현재 값으로 초기화
  useEffect(() => {
    if (vehicle) {
      setPermission(vehicle.token_permission || 'manual');
      setStart(vehicle.auto_approve_start || DEFAULT_START);
      setEnd(vehicle.auto_approve_end || DEFAULT_END);
    }
  }, [vehicle]);

  const isAuto = permission !== 'manual';

  const handleSave = () => {
    onSave(permission, isAuto ? start : null, isAuto ? end : null);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* 제목 */}
          <Text style={styles.title}>이동 승인 방식</Text>
          <Text style={styles.desc}>이중주차 이동 요청을 처리할 방식을 선택하세요.</Text>

          {/* 옵션 목록 */}
          <View style={styles.optionList}>
            {OPTIONS.map((opt) => {
              const active = permission === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.optionRow, active && styles.optionRowActive]}
                  onPress={() => setPermission(opt.value)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active && <View style={styles.radioDot} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                      {opt.label}
                    </Text>
                    <Text style={styles.optionHint}>{opt.desc}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 자동 승인 시간대 (자동 옵션 선택 시) */}
          {isAuto && (
            <View style={styles.timeSection}>
              <Text style={styles.timeSectionTitle}>자동 승인 시간대</Text>
              <Text style={styles.timeSectionDesc}>이 시간 사이의 요청을 자동 승인합니다.</Text>
              <View style={styles.pickerWrap}>
                <TimeRangePicker
                  start={start}
                  end={end}
                  onChange={(s, e) => { setStart(s); setEnd(e); }}
                />
              </View>
            </View>
          )}

          {/* 버튼 */}
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.cancelBtnText}>취소</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
              <Text style={styles.saveBtnText}>저장</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  desc:  { fontSize: 13, color: '#94a3b8', marginBottom: 20 },
  optionList: { gap: 8, marginBottom: 20 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    backgroundColor: '#fafafa',
  },
  optionRowActive: { borderColor: '#1d4ed8', backgroundColor: '#eff6ff' },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioActive: { borderColor: '#1d4ed8' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#1d4ed8' },
  optionLabel:       { fontSize: 14, fontWeight: '600', color: '#475569' },
  optionLabelActive: { color: '#1d4ed8' },
  optionHint: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  timeSection: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  timeSectionTitle: { fontSize: 13, fontWeight: '700', color: '#1e293b', marginBottom: 2 },
  timeSectionDesc:  { fontSize: 12, color: '#94a3b8', marginBottom: 14 },
  pickerWrap: { alignItems: 'center' },
  btnRow: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  cancelBtnText: { color: '#64748b', fontSize: 15, fontWeight: '600' },
  saveBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
