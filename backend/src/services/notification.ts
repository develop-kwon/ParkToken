import { query } from '../config/db';

// Firebase Admin SDK는 실제 키 설정 후 활성화
// import admin from 'firebase-admin';

interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export async function sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
  const result = await query<{ fcm_token: string }>(
    'SELECT fcm_token FROM users WHERE id = $1 AND fcm_token IS NOT NULL',
    [userId]
  );
  if (!result.rows[0]?.fcm_token) return;

  const fcmToken = result.rows[0].fcm_token;

  // TODO: Firebase Admin 초기화 후 실제 발송
  // await admin.messaging().send({
  //   token: fcmToken,
  //   notification: { title: payload.title, body: payload.body },
  //   data: payload.data,
  // });

  console.log(`[PUSH] → ${userId}: ${payload.title} - ${payload.body}`);
}

export async function notifyOwnerTokenRequest(
  ownerId: string,
  requesterName: string,
  vehiclePlate: string
): Promise<void> {
  await sendPushToUser(ownerId, {
    title: '차량 이동 요청',
    body: `${requesterName}님이 ${vehiclePlate} 차량 이동을 요청했습니다.`,
    data: { type: 'TOKEN_REQUEST' },
  });
}

export async function notifyOwnerMovementComplete(
  ownerId: string,
  vehiclePlate: string
): Promise<void> {
  await sendPushToUser(ownerId, {
    title: '차량 이동 완료',
    body: `${vehiclePlate} 차량 이동이 완료되었습니다.`,
    data: { type: 'MOVEMENT_COMPLETE' },
  });
}

export async function notifyOwnerBoundaryBreach(
  ownerId: string,
  vehiclePlate: string
): Promise<void> {
  await sendPushToUser(ownerId, {
    title: '⚠️ 경계 이탈 감지',
    body: `${vehiclePlate} 차량이 허용 구역을 벗어났습니다. 원격 시동이 차단되었습니다.`,
    data: { type: 'BOUNDARY_BREACH' },
  });
}
