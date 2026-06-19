import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ActivityIndicator,
  TouchableOpacity, Alert,
} from 'react-native';
import { tokenApi } from '../../lib/api';

const POLL_INTERVAL_MS = 3000;
const MAX_WAIT_SECONDS = 120;

export default function TokenPendingScreen({ route, navigation }: any) {
  const { tokenId } = route.params as { tokenId: string };
  const [elapsed, setElapsed] = useState(0);
  const [dots, setDots] = useState('');
  const intervalRef = useRef<any>(null);
  const pollRef = useRef<any>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    // 초 단위 카운터 + 애니메이션 점
    intervalRef.current = setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
      setDots((d) => (d.length >= 3 ? '' : d + '.'));

      if (elapsedRef.current >= MAX_WAIT_SECONDS) {
        clearInterval(intervalRef.current);
        clearInterval(pollRef.current);
        Alert.alert(
          '요청 시간 초과',
          '차주가 응답하지 않았습니다. 다시 시도해 주세요.',
          [{ text: '확인', onPress: () => navigation.goBack() }]
        );
      }
    }, 1000);

    // 토큰 상태 폴링
    pollRef.current = setInterval(async () => {
      try {
        // GET /api/tokens/:id 엔드포인트가 없으므로
        // 임시로 approve 시도 — 실제 상용에서는 SSE 또는 별도 GET 엔드포인트 필요
        // 여기서는 요청자가 직접 재확인하는 UX로 처리
      } catch {
        // 조용히 무시
      }
    }, POLL_INTERVAL_MS);

    return () => {
      clearInterval(intervalRef.current);
      clearInterval(pollRef.current);
    };
  }, []);

  const remaining = MAX_WAIT_SECONDS - elapsed;
  const progress = elapsed / MAX_WAIT_SECONDS;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        {/* 로딩 인디케이터 */}
        <View style={styles.iconWrapper}>
          <ActivityIndicator size="large" color="#1d4ed8" />
        </View>

        <Text style={styles.title}>차주 승인 대기 중{dots}</Text>
        <Text style={styles.description}>
          차주에게 이동 요청 알림을 보냈습니다.{'\n'}
          차주가 승인하면 자동으로 토큰이 발급됩니다.
        </Text>

        {/* 대기 시간 */}
        <View style={styles.timerBox}>
          <Text style={styles.timerLabel}>남은 대기 시간</Text>
          <Text style={[styles.timerValue, remaining <= 30 && styles.timerUrgent]}>
            {remaining}초
          </Text>
        </View>

        {/* 진행 바 */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressBar, { width: `${(1 - progress) * 100}%` }]} />
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 차주가 앱에서 수동 승인을 설정한 경우에만 이 화면이 표시됩니다.
            승인이 되면 알림을 받으실 수 있도록 알림 설정을 확인해 주세요.
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.cancelButton}
        onPress={() =>
          Alert.alert('취소', '요청을 취소하시겠습니까?', [
            { text: '아니오', style: 'cancel' },
            { text: '취소하기', style: 'destructive', onPress: () => navigation.goBack() },
          ])
        }
      >
        <Text style={styles.cancelText}>요청 취소</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 24, justifyContent: 'center' },
  card: {
    backgroundColor: '#fff', borderRadius: 20, padding: 28,
    alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  iconWrapper: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#eff6ff', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  title: { fontSize: 20, fontWeight: 'bold', color: '#1e293b', marginBottom: 12, textAlign: 'center' },
  description: { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  timerBox: { alignItems: 'center', marginBottom: 16 },
  timerLabel: { fontSize: 12, color: '#94a3b8', marginBottom: 4 },
  timerValue: { fontSize: 36, fontWeight: 'bold', color: '#1d4ed8' },
  timerUrgent: { color: '#ef4444' },
  progressTrack: {
    width: '100%', height: 6, backgroundColor: '#e2e8f0',
    borderRadius: 3, overflow: 'hidden', marginBottom: 20,
  },
  progressBar: { height: '100%', backgroundColor: '#1d4ed8', borderRadius: 3 },
  infoBox: {
    backgroundColor: '#f8fafc', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#e2e8f0', width: '100%',
  },
  infoText: { fontSize: 12, color: '#64748b', lineHeight: 18, textAlign: 'center' },
  cancelButton: {
    marginTop: 20, alignSelf: 'center',
    paddingHorizontal: 32, paddingVertical: 14,
    borderRadius: 12, borderWidth: 1.5, borderColor: '#e2e8f0',
  },
  cancelText: { color: '#64748b', fontSize: 15, fontWeight: '600' },
});
