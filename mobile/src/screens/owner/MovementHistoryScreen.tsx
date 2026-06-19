import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { vehicleApi } from '../../lib/api';

interface Movement {
  id: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  is_overtime: boolean;
  overtime_seconds: number | null;
  boundary_breach: boolean;
  requester_name: string;
  video_path: string | null;
}

const STATUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  completed:       { label: '완료',       color: '#16a34a', bg: '#dcfce7' },
  in_progress:     { label: '이동 중',    color: '#2563eb', bg: '#dbeafe' },
  boundary_breach: { label: '경계 이탈',  color: '#dc2626', bg: '#fee2e2' },
  timed_out:       { label: '시간 초과',  color: '#d97706', bg: '#fef3c7' },
};

export default function MovementHistoryScreen({ route }: any) {
  const { vehicleId } = route.params as { vehicleId: string };

  const [movements, setMovements] = useState<Movement[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchMovements = useCallback(async (nextPage: number, reset = false) => {
    try {
      const res = await vehicleApi.getMovements(vehicleId, nextPage);
      const data: Movement[] = res.data.movements ?? res.data;
      if (reset) {
        setMovements(data);
      } else {
        setMovements((prev) => [...prev, ...data]);
      }
      setHasMore(data.length === 20);
    } catch {
      // 오류 시 조용히 처리
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [vehicleId]);

  useEffect(() => { fetchMovements(1, true); }, [fetchMovements]);

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchMovements(1, true);
  };

  const onEndReached = () => {
    if (!hasMore || loading) return;
    const nextPage = page + 1;
    setPage(nextPage);
    fetchMovements(nextPage);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString('ko-KR', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const formatDuration = (start: string, end: string | null) => {
    if (!end) return '-';
    const secs = Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 1000);
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}분 ${s}초`;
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
      contentContainerStyle={movements.length === 0 ? styles.emptyContainer : styles.listContent}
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
        const statusInfo = STATUS_LABELS[item.status] || { label: item.status, color: '#64748b', bg: '#f1f5f9' };
        return (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.requesterName}>{item.requester_name}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
              </View>
            </View>

            <View style={styles.cardBody}>
              <InfoRow label="시작" value={formatDate(item.started_at)} />
              <InfoRow label="소요 시간" value={formatDuration(item.started_at, item.completed_at)} />
              {item.is_overtime && item.overtime_seconds && (
                <InfoRow
                  label="초과"
                  value={`${Math.floor(item.overtime_seconds / 60)}분 ${item.overtime_seconds % 60}초`}
                  valueStyle={{ color: '#d97706' }}
                />
              )}
              {item.boundary_breach && (
                <View style={styles.breachWarning}>
                  <Text style={styles.breachWarningText}>⚠️ 경계 이탈 발생</Text>
                </View>
              )}
            </View>

            {item.video_path && (
              <View style={styles.cardFooter}>
                <Text style={styles.videoText}>📹 영상 기록 있음</Text>
              </View>
            )}
          </View>
        );
      }}
    />
  );
}

function InfoRow({
  label, value, valueStyle,
}: {
  label: string; value: string; valueStyle?: object;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, valueStyle]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  listContent: { padding: 16 },
  emptyContainer: { flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: '#94a3b8', fontSize: 16 },
  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  requesterName: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  statusText: { fontSize: 12, fontWeight: '600' },
  cardBody: { gap: 6 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  infoLabel: { fontSize: 13, color: '#64748b' },
  infoValue: { fontSize: 13, color: '#1e293b', fontWeight: '500' },
  breachWarning: {
    backgroundColor: '#fee2e2', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, marginTop: 4,
  },
  breachWarningText: { color: '#dc2626', fontSize: 12, fontWeight: '600' },
  cardFooter: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: '#f1f5f9' },
  videoText: { fontSize: 12, color: '#64748b' },
  footer: { paddingVertical: 20, alignItems: 'center' },
});
