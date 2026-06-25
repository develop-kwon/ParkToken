import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { vehicleApi } from '../../lib/api';

interface Movement {
  id: string;
  status: string;
  token_issued_at: string;
  started_at: string;
  completed_at: string | null;
  is_overtime: boolean;
  boundary_breach: boolean;
  requester_name: string;
  incident_video_url: string | null;
}

const STATUS_INFO: Record<string, { label: string; color: string; bg: string }> = {
  completed:       { label: '완료',      color: '#16a34a', bg: '#dcfce7' },
  in_progress:     { label: '이동 중',   color: '#2563eb', bg: '#dbeafe' },
  boundary_breach: { label: '경계 이탈', color: '#dc2626', bg: '#fee2e2' },
  timed_out:       { label: '시간 초과', color: '#d97706', bg: '#fef3c7' },
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString('ko-KR', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function duration(start: string, end: string | null) {
  if (!end) return null;
  const secs = Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}분 ${s}초`;
}

export default function MovementHistoryScreen({ route }: any) {
  const { vehicleId } = route.params as { vehicleId: string };

  const [movements, setMovements] = useState<Movement[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null); // movementId

  const fetchMovements = useCallback(
    async (nextPage: number, reset = false) => {
      try {
        const res = await vehicleApi.getMovements(vehicleId, nextPage);
        const data: Movement[] = res.data.movements ?? res.data;
        setMovements((prev) => (reset ? data : [...prev, ...data]));
        setHasMore(data.length === 20);
      } catch {
        // 인터셉터가 처리
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [vehicleId],
  );

  useEffect(() => { fetchMovements(1, true); }, [fetchMovements]);

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchMovements(1, true);
  };

  const onEndReached = () => {
    if (!hasMore || loading) return;
    const next = page + 1;
    setPage(next);
    fetchMovements(next);
  };

  const handleVideoUpload = async (movement: Movement) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('권한 필요', '사진/영상 라이브러리 접근 권한이 필요합니다.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'videos',
      quality: 1,
    });

    if (result.canceled || !result.assets?.length) return;

    const uri = result.assets[0].uri;
    setUploading(movement.id);
    try {
      await vehicleApi.uploadIncidentVideo(movement.id, uri);
      setMovements((prev) =>
        prev.map((m) => m.id === movement.id ? { ...m, incident_video_url: uri } : m)
      );
      Alert.alert('업로드 완료', '블랙박스 영상이 사고 접수에 첨부되었습니다.');
    } catch {
      Alert.alert('오류', '영상 업로드에 실패했습니다. 다시 시도해주세요.');
    } finally {
      setUploading(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1d4ed8" />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={movements.length === 0 ? styles.emptyWrap : styles.listWrap}
      data={movements}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.3}
      ListEmptyComponent={
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>🚗</Text>
          <Text style={styles.emptyText}>이동 이력이 없습니다.</Text>
        </View>
      }
      ListFooterComponent={
        hasMore ? (
          <View style={styles.footer}>
            <ActivityIndicator size="small" color="#94a3b8" />
          </View>
        ) : null
      }
      renderItem={({ item }) => {
        const s = STATUS_INFO[item.status] ?? { label: item.status, color: '#64748b', bg: '#f1f5f9' };
        const elapsed = duration(item.started_at, item.completed_at);
        const isUploading = uploading === item.id;

        return (
          <View style={styles.card}>
            {/* 헤더 */}
            <View style={styles.cardHeader}>
              <Text style={styles.requester}>{item.requester_name}</Text>
              <View style={[styles.badge, { backgroundColor: s.bg }]}>
                <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
              </View>
            </View>

            {/* 타임라인 */}
            <View style={styles.timeline}>
              <TimelineRow
                dot="issued"
                label="토큰 발급"
                value={fmt(item.token_issued_at)}
              />
              <TimelineConnector />
              <TimelineRow
                dot="start"
                label="이동 시작"
                value={fmt(item.started_at)}
              />
              <TimelineConnector />
              <TimelineRow
                dot={item.completed_at ? 'done' : 'pending'}
                label="주차 완료"
                value={item.completed_at ? fmt(item.completed_at) : '미완료'}
                valueColor={item.completed_at ? undefined : '#94a3b8'}
              />
              {elapsed && (
                <View style={styles.elapsed}>
                  <Text style={styles.elapsedText}>총 소요 {elapsed}</Text>
                  {item.is_overtime && (
                    <Text style={styles.overtimeText}> · 시간 초과</Text>
                  )}
                </View>
              )}
            </View>

            {/* 경계 이탈 경고 */}
            {item.boundary_breach && (
              <View style={styles.breachRow}>
                <Text style={styles.breachText}>⚠️ 경계 이탈 발생</Text>
              </View>
            )}

            {/* 사고 접수 / 블랙박스 영상 */}
            <View style={styles.incidentSection}>
              {item.incident_video_url ? (
                <View style={styles.videoAttached}>
                  <Text style={styles.videoAttachedIcon}>📹</Text>
                  <Text style={styles.videoAttachedText}>블랙박스 영상 첨부됨</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={[styles.uploadBtn, isUploading && styles.uploadBtnDisabled]}
                  onPress={() => handleVideoUpload(item)}
                  disabled={isUploading}
                  activeOpacity={0.75}
                >
                  {isUploading ? (
                    <ActivityIndicator size="small" color="#64748b" />
                  ) : (
                    <Text style={styles.uploadBtnIcon}>📹</Text>
                  )}
                  <Text style={styles.uploadBtnText}>
                    {isUploading ? '업로드 중...' : '블랙박스 영상 업로드'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        );
      }}
    />
  );
}

function TimelineRow({
  dot, label, value, valueColor,
}: {
  dot: 'issued' | 'start' | 'done' | 'pending';
  label: string;
  value: string;
  valueColor?: string;
}) {
  const dotColors: Record<string, string> = {
    issued:  '#6366f1',
    start:   '#1d4ed8',
    done:    '#16a34a',
    pending: '#cbd5e1',
  };

  return (
    <View style={styles.tlRow}>
      <View style={[styles.tlDot, { backgroundColor: dotColors[dot] }]} />
      <Text style={styles.tlLabel}>{label}</Text>
      <Text style={[styles.tlValue, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </View>
  );
}

function TimelineConnector() {
  return <View style={styles.tlLine} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  listWrap:  { padding: 16, paddingBottom: 32 },
  emptyWrap: { flexGrow: 1 },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyBox:  { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: '#94a3b8', fontSize: 16 },
  footer:    { paddingVertical: 20, alignItems: 'center' },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },

  // 헤더
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  requester: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '600' },

  // 타임라인
  timeline: { marginBottom: 4 },
  tlRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tlDot: { width: 8, height: 8, borderRadius: 4 },
  tlLabel: { fontSize: 12, color: '#64748b', width: 56 },
  tlValue: { fontSize: 13, fontWeight: '600', color: '#1e293b', flex: 1 },
  tlLine: {
    width: 1,
    height: 14,
    backgroundColor: '#e2e8f0',
    marginLeft: 3.5,
    marginVertical: 2,
  },
  elapsed: { flexDirection: 'row', marginTop: 10, marginLeft: 18 },
  elapsedText: { fontSize: 12, color: '#64748b' },
  overtimeText: { fontSize: 12, color: '#d97706', fontWeight: '600' },

  // 경계 이탈
  breachRow: {
    backgroundColor: '#fee2e2',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 10,
  },
  breachText: { color: '#dc2626', fontSize: 12, fontWeight: '600' },

  // 사고 접수
  incidentSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: '#f1f5f9',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  uploadBtnDisabled: { opacity: 0.6 },
  uploadBtnIcon: { fontSize: 15 },
  uploadBtnText: { fontSize: 13, color: '#475569', fontWeight: '500' },
  videoAttached: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  videoAttachedIcon: { fontSize: 15 },
  videoAttachedText: { fontSize: 13, color: '#16a34a', fontWeight: '600' },
});
