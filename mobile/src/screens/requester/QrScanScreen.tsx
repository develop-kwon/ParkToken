import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator,
} from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import * as Location from 'expo-location';
import { tokenApi } from '../../lib/api';

export default function QrScanScreen({ navigation }: any) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const { status: camStatus } = await Camera.requestCameraPermissionsAsync();
      const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
      setHasPermission(camStatus === 'granted' && locStatus === 'granted');
    })();
  }, []);

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || loading) return;
    setScanned(true);
    setLoading(true);

    try {
      // parktoken://scan?v={vehicleId}&q={qrId}&h={hash}
      const url = new URL(data);
      const vehicleId = url.searchParams.get('v');
      const qrId = url.searchParams.get('q');
      const codeHash = url.searchParams.get('h');

      if (!vehicleId || !qrId || !codeHash) {
        Alert.alert('오류', '유효하지 않은 QR 코드입니다.', [
          { text: '다시 시도', onPress: () => setScanned(false) },
        ]);
        return;
      }

      // 현재 위치 조회
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude: lat, longitude: lng } = location.coords;

      const res = await tokenApi.requestToken({ vehicle_id: vehicleId, qr_id: qrId, code_hash: codeHash, lat, lng });

      if (res.data.status === 'active') {
        navigation.navigate('TokenDisplay', {
          token: res.data,
          vehicleId,
        });
      } else if (res.data.status === 'pending') {
        navigation.navigate('TokenPending', { tokenId: res.data.token_id });
      }
    } catch (e: any) {
      const errorMsg = e.response?.data?.error || '오류가 발생했습니다.';
      const code = e.response?.data?.code;

      if (code === 'LOCATION_CONSENT_REQUIRED') {
        Alert.alert(
          '위치정보 동의 필요',
          '차량 이동 서비스를 이용하려면 위치정보 수집에 동의해야 합니다.',
          [
            { text: '취소', onPress: () => navigation.goBack() },
            { text: '동의하기', onPress: () => navigation.navigate('Settings') },
          ]
        );
      } else {
        Alert.alert('토큰 요청 실패', errorMsg, [
          { text: '다시 시도', onPress: () => setScanned(false) },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  if (hasPermission === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1d4ed8" />
        <Text style={styles.text}>카메라 권한 요청 중...</Text>
      </View>
    );
  }

  if (!hasPermission) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>카메라 및 위치 권한이 필요합니다.</Text>
        <Text style={styles.subText}>설정 앱에서 권한을 허용해 주세요.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      >
        {/* 스캔 영역 가이드 */}
        <View style={styles.overlay}>
          <View style={styles.scanArea}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
          <Text style={styles.guideText}>이중주차 차량의 QR 코드를 스캔하세요</Text>
        </View>

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.loadingText}>토큰 발급 중...</Text>
          </View>
        )}
      </CameraView>

      <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
        <Text style={styles.cancelText}>취소</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { marginTop: 12, color: '#64748b' },
  errorText: { fontSize: 16, fontWeight: '600', color: '#ef4444', textAlign: 'center' },
  subText: { color: '#64748b', marginTop: 8, textAlign: 'center' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scanArea: { width: 260, height: 260, position: 'relative' },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: '#fff', borderWidth: 3 },
  topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  guideText: { color: '#fff', marginTop: 24, fontSize: 14, textAlign: 'center' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center', justifyContent: 'center',
  },
  loadingText: { color: '#fff', marginTop: 12, fontSize: 16 },
  cancelButton: {
    position: 'absolute', bottom: 48, alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 32, paddingVertical: 12, borderRadius: 24,
  },
  cancelText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
