import { env } from '../config/env';

type Manufacturer = 'hyundai' | 'kia' | 'other';

// 커넥티드카 API 연동 서비스
// 실제 API 키 계약 후 엔드포인트 활성화

export async function remoteUnlock(
  manufacturer: Manufacturer,
  connectedCarToken: string
): Promise<boolean> {
  if (manufacturer === 'hyundai') {
    // TODO: Hyundai Bluelink API 연동
    // POST /v2/spa/vehicles/{vehicleId}/control/door
    console.log(`[ConnectedCar] Hyundai unlock - token: ${connectedCarToken.slice(0, 8)}...`);
    return true;
  }
  if (manufacturer === 'kia') {
    // TODO: Kia UVO API 연동
    console.log(`[ConnectedCar] Kia unlock - token: ${connectedCarToken.slice(0, 8)}...`);
    return true;
  }
  return false;
}

export async function remoteEngineStart(
  manufacturer: Manufacturer,
  connectedCarToken: string
): Promise<boolean> {
  console.log(`[ConnectedCar] ${manufacturer} engine start`);
  // TODO: 제조사별 원격 시동 API 호출
  return true;
}

export async function remoteEngineStop(
  manufacturer: Manufacturer,
  connectedCarToken: string
): Promise<boolean> {
  console.log(`[ConnectedCar] ${manufacturer} engine STOP (boundary breach)`);
  // TODO: 제조사별 원격 시동 차단 API 호출
  return true;
}

export async function getVehicleLocation(
  manufacturer: Manufacturer,
  connectedCarToken: string
): Promise<{ lat: number; lng: number } | null> {
  console.log(`[ConnectedCar] ${manufacturer} location query`);
  // TODO: 제조사별 실시간 위치 조회 API 호출
  return null;
}
