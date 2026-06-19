import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, Switch, TouchableOpacity,
  Alert, ScrollView, ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../../lib/api';

export default function SettingsScreen({ navigation }: any) {
  const [locationConsent, setLocationConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    AsyncStorage.getItem('user').then((str) => {
      if (str) setUser(JSON.parse(str));
      setLoading(false);
    });
  }, []);

  const handleLocationConsentChange = async (value: boolean) => {
    try {
      await authApi.updateLocationConsent(value);
      setLocationConsent(value);
      Alert.alert(
        '설정 변경',
        value
          ? '위치정보 수집에 동의하였습니다. 이제 차량 이동 서비스를 이용할 수 있습니다.'
          : '위치정보 수집 동의를 철회했습니다. 차량 이동 요청 시 위치정보 동의가 필요합니다.',
      );
    } catch {
      Alert.alert('오류', '설정 변경에 실패했습니다.');
    }
  };

  const handleLogout = async () => {
    Alert.alert('로그아웃', '로그아웃 하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '로그아웃',
        style: 'destructive',
        onPress: async () => {
          try {
            await authApi.logout();
          } catch {
            // 서버 오류와 상관없이 로컬 토큰은 삭제
          }
          await AsyncStorage.multiRemove(['auth_token', 'user']);
          navigation.replace('Auth');
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1d4ed8" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* 계정 정보 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>계정</Text>
        <View style={styles.card}>
          {user && (
            <>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>이름</Text>
                <Text style={styles.rowValue}>{user.name}</Text>
              </View>
              <View style={[styles.row, styles.rowBorder]}>
                <Text style={styles.rowLabel}>이메일</Text>
                <Text style={styles.rowValue}>{user.email}</Text>
              </View>
              <View style={[styles.row, styles.rowBorder]}>
                <Text style={styles.rowLabel}>역할</Text>
                <Text style={styles.rowValue}>
                  {user.role === 'owner' ? '차주' : user.role === 'requester' ? '요청자' : user.role}
                </Text>
              </View>
            </>
          )}
        </View>
      </View>

      {/* 개인정보 및 권한 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>개인정보 및 권한</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowLabel}>위치정보 수집 동의</Text>
              <Text style={styles.rowSub}>
                차량 이동 서비스 이용 시 위치정보 수집에 동의해야 합니다.
                토큰 활성화 시점부터 이동 완료까지만 수집됩니다.
              </Text>
            </View>
            <Switch
              value={locationConsent}
              onValueChange={handleLocationConsentChange}
              trackColor={{ true: '#1d4ed8' }}
            />
          </View>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            위치정보는 AES-256 암호화 후 저장되며, 이동 완료 후 1년 보관 뒤 자동 파기됩니다.
          </Text>
        </View>
      </View>

      {/* 서비스 정보 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>서비스 정보</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.row}>
            <Text style={styles.rowLabel}>개인정보 처리방침</Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.row, styles.rowBorder]}>
            <Text style={styles.rowLabel}>서비스 이용약관</Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <View style={[styles.row, styles.rowBorder]}>
            <Text style={styles.rowLabel}>앱 버전</Text>
            <Text style={styles.rowValue}>1.0.0</Text>
          </View>
        </View>
      </View>

      {/* 계정 관리 */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>로그아웃</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.withdrawButton}
          onPress={() =>
            Alert.alert(
              '서비스 탈퇴',
              '탈퇴 시 모든 차량 QR이 비활성화됩니다. 정말 탈퇴하시겠습니까?',
              [
                { text: '취소', style: 'cancel' },
                { text: '탈퇴', style: 'destructive', onPress: () => {} },
              ]
            )
          }
        >
          <Text style={styles.withdrawText}>서비스 탈퇴</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  section: { paddingHorizontal: 16, paddingTop: 24 },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#94a3b8', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  rowBorder: { borderTopWidth: 1, borderColor: '#f1f5f9' },
  rowTextGroup: { flex: 1, paddingRight: 12 },
  rowLabel: { fontSize: 15, color: '#1e293b' },
  rowSub: { fontSize: 12, color: '#94a3b8', marginTop: 2, lineHeight: 16 },
  rowValue: { fontSize: 15, color: '#64748b' },
  chevron: { fontSize: 20, color: '#94a3b8' },
  infoBox: {
    backgroundColor: '#f0f9ff', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#bae6fd', marginTop: 8,
  },
  infoText: { fontSize: 12, color: '#0369a1', lineHeight: 18 },
  logoutButton: {
    backgroundColor: '#fff', borderRadius: 12, paddingVertical: 16,
    alignItems: 'center', borderWidth: 1.5, borderColor: '#e2e8f0', marginBottom: 10,
  },
  logoutText: { color: '#374151', fontSize: 15, fontWeight: '600' },
  withdrawButton: {
    borderRadius: 12, paddingVertical: 14,
    alignItems: 'center',
  },
  withdrawText: { color: '#ef4444', fontSize: 14 },
});
