import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, Vibration,
} from 'react-native';
import * as Location from 'expo-location';
import { tokenApi, movementApi } from '../../lib/api';

export default function TokenDisplayScreen({ route, navigation }: any) {
  const { token: tokenData } = route.params;
  const [countdown, setCountdown] = useState(30);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [boundaryBreach, setBoundaryBreach] = useState(false);
  const gpsIntervalRef = useRef<any>(null);
  const timerRef = useRef<any>(null);

  // 30초 카운트다운
  useEffect(() => {
    if (!sessionId) {
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            Alert.alert('토큰 만료', '토큰이 만료되었습니다. 다시 스캔해 주세요.', [
              { text: '확인', onPress: () => navigation.goBack() },
            ]);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [sessionId]);

  // 이동 중 경과 시간
  useEffect(() => {
    if (!isMoving) return;
    const interval = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [isMoving]);

  // 이동 중 GPS 전송 (5초 간격)
  useEffect(() => {
    if (!isMoving || !sessionId) return;
    gpsIntervalRef.current = setInterval(async () => {
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        const res = await movementApi.sendGps(sessionId, loc.coords.latitude, loc.coords.longitude);
        if (res.data.status === 'boundary_breach') {
          setBoundaryBreach(true);
          clearInterval(gpsIntervalRef.current);
          Vibration.vibrate([0, 500, 200, 500]);
          Alert.alert(
            '⚠️ 경계 이탈',
            '허용 구역을 벗어났습니다. 원격 시동이 차단되었으며 차주에게 알림이 전송되었습니다.',
            [{ text: '확인' }]
          );
        }
      } catch {
        // GPS 전송 실패 시 무시 (다음 인터벌에 재시도)
      }
    }, 5000);
    return () => clearInterval(gpsIntervalRef.current);
  }, [isMoving, sessionId]);

  const handleUseToken = async () => {
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const res = await tokenApi.useToken(
        tokenData.token_id,
        loc.coords.latitude,
        loc.coords.longitude
      );
      clearInterval(timerRef.current);
      setSessionId(res.data.session_id);
      setIsMoving(true);
      Alert.alert('잠금 해제 완료', '차량 잠금이 해제되었습니다. 5분 이내에 이동을 완료하세요.');
    } catch (e: any) {
      Alert.alert('오류', e.response?.data?.error || '잠금 해제에 실패했습니다.');
    }
  };

  const handleComplete = async () => {
    if (!sessionId) return;
    Alert.alert('이동 완료', '차량 이동을 완료하셨나요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '완료 보고',
        onPress: async () => {
          clearInterval(gpsIntervalRef.current);
          try {
            const res = await movementApi.complete(sessionId);
            const { is_overtime, overtime_seconds, penalty } = res.data;
            if (is_overtime) {
              Alert.alert(
                '이동 시간 초과',
                `${Math.floor(overtime_seconds / 60)}분 ${overtime_seconds % 60}초 초과하였습니다.\n${penalty?.note || ''}`,
                [{ text: '확인', onPress: () => navigation.navigate('Home') }]
              );
            } else {
              Alert.alert('완료', '이동 완료가 보고되었습니다. 감사합니다!', [
                { text: '확인', onPress: () => navigation.navigate('Home') },
              ]);
            }
          } catch {
            Alert.alert('오류', '완료 보고에 실패했습니다.');
          }
        },
      },
    ]);
  };

  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;
  const isOvertime = elapsedSeconds > 300;

  if (isMoving) {
    return (
      <View style={styles.container}>
        <View style={[styles.card, boundaryBreach && styles.cardBreached]}>
          <Text style={styles.statusLabel}>이동 중</Text>
          <Text style={[styles.timer, isOvertime && styles.timerOvertime]}>
            {formatTime(elapsedSeconds)}
          </Text>
          {isOvertime && (
            <View style={styles.overtimeBadge}>
              <Text style={styles.overtimeText}>⚠️ 5분 초과 중</Text>
            </View>
          )}
          {boundaryBreach && (
            <View style={styles.breachBadge}>
              <Text style={styles.breachText}>⛔ 경계 이탈 감지됨</Text>
            </View>
          )}
          <Text style={styles.hint}>차량을 이동한 후 완료 버튼을 눌러주세요.</Text>
        </View>

        <TouchableOpacity style={styles.completeButton} onPress={handleComplete}>
          <Text style={styles.completeButtonText}>이동 완료 보고</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.vehicleInfo}>{tokenData.vehicle?.plate_number}</Text>
        <Text style={styles.tokenLabel}>이동 토큰</Text>

        {/* 카운트다운 */}
        <View style={[styles.countdownCircle, countdown <= 10 && styles.countdownUrgent]}>
          <Text style={styles.countdownNumber}>{countdown}</Text>
          <Text style={styles.countdownUnit}>초</Text>
        </View>

        <Text style={styles.hint}>
          차량 앞에서 토큰을 사용하세요.{'\n'}발급 위치로부터 20m 이내에서만 사용 가능합니다.
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.useButton, countdown === 0 && styles.useButtonDisabled]}
        onPress={handleUseToken}
        disabled={countdown === 0}
      >
        <Text style={styles.useButtonText}>차량 잠금 해제</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.cancelLink} onPress={() => navigation.goBack()}>
        <Text style={styles.cancelText}>취소</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 24, justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 32, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 },
  cardBreached: { borderWidth: 2, borderColor: '#ef4444' },
  vehicleInfo: { fontSize: 20, fontWeight: 'bold', color: '#1e293b', marginBottom: 8 },
  tokenLabel: { color: '#64748b', fontSize: 14, marginBottom: 24 },
  countdownCircle: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#eff6ff', borderWidth: 3, borderColor: '#1d4ed8', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  countdownUrgent: { backgroundColor: '#fef2f2', borderColor: '#ef4444' },
  countdownNumber: { fontSize: 44, fontWeight: 'bold', color: '#1d4ed8', lineHeight: 48 },
  countdownUnit: { fontSize: 14, color: '#64748b' },
  hint: { color: '#64748b', fontSize: 13, textAlign: 'center', lineHeight: 20 },
  statusLabel: { fontSize: 14, color: '#64748b', marginBottom: 8 },
  timer: { fontSize: 56, fontWeight: 'bold', color: '#1d4ed8', fontVariant: ['tabular-nums'] },
  timerOvertime: { color: '#ef4444' },
  overtimeBadge: { backgroundColor: '#fef3c7', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginTop: 8 },
  overtimeText: { color: '#92400e', fontSize: 13, fontWeight: '600' },
  breachBadge: { backgroundColor: '#fee2e2', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginTop: 8 },
  breachText: { color: '#991b1b', fontSize: 13, fontWeight: '600' },
  useButton: { backgroundColor: '#1d4ed8', borderRadius: 16, paddingVertical: 18, alignItems: 'center', marginTop: 24 },
  useButtonDisabled: { opacity: 0.4 },
  useButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  completeButton: { backgroundColor: '#16a34a', borderRadius: 16, paddingVertical: 18, alignItems: 'center', marginTop: 24 },
  completeButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  cancelLink: { alignItems: 'center', marginTop: 16 },
  cancelText: { color: '#94a3b8', fontSize: 14 },
});
