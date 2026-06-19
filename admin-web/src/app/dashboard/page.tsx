'use client';

import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/api';

interface Stats {
  residents: number;
  vehicles: number;
  movements_today: number;
  pending_penalties: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [complex, setComplex] = useState<any>(null);

  useEffect(() => {
    Promise.all([adminApi.getStats(), adminApi.getComplex()])
      .then(([statsRes, complexRes]) => {
        setStats(statsRes.data);
        setComplex(complexRes.data);
      })
      .catch(() => (window.location.href = '/login'));
  }, []);

  const cards = stats
    ? [
        { label: '등록 입주자', value: stats.residents, color: 'bg-blue-50 text-blue-700' },
        { label: '등록 차량', value: stats.vehicles, color: 'bg-green-50 text-green-700' },
        { label: '오늘 이동 건수', value: stats.movements_today, color: 'bg-purple-50 text-purple-700' },
        { label: '미처리 패널티', value: stats.pending_penalties, color: 'bg-orange-50 text-orange-700' },
      ]
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 상단 내비게이션 */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">ParkToken 관리자</h1>
            {complex && <p className="text-sm text-gray-500">{complex.name}</p>}
          </div>
          <nav className="flex gap-6 text-sm font-medium">
            <a href="/dashboard" className="text-blue-600">대시보드</a>
            <a href="/residents" className="text-gray-600 hover:text-gray-900">입주자 관리</a>
            <a href="/complex" className="text-gray-600 hover:text-gray-900">단지 설정</a>
            <button
              onClick={() => { localStorage.removeItem('admin_token'); window.location.href = '/login'; }}
              className="text-red-500 hover:text-red-700"
            >
              로그아웃
            </button>
          </nav>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6">대시보드</h2>

        {/* 통계 카드 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {cards.map((card) => (
            <div key={card.label} className="bg-white rounded-xl shadow-sm p-6">
              <p className="text-sm text-gray-500">{card.label}</p>
              <p className={`text-3xl font-bold mt-2 ${card.color.split(' ')[1]}`}>{card.value}</p>
            </div>
          ))}
        </div>

        {/* 단지 정보 */}
        {complex && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h3 className="font-semibold text-gray-900 mb-4">단지 정보</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">단지명</span>
                <p className="font-medium mt-1">{complex.name}</p>
              </div>
              <div>
                <span className="text-gray-500">주소</span>
                <p className="font-medium mt-1">{complex.address}</p>
              </div>
              <div>
                <span className="text-gray-500">관리자</span>
                <p className="font-medium mt-1">{complex.manager_name}</p>
              </div>
              <div>
                <span className="text-gray-500">경계 도면</span>
                <p className={`font-medium mt-1 ${complex.boundary ? 'text-green-600' : 'text-orange-500'}`}>
                  {complex.boundary ? '등록됨' : '미등록 (단지 설정에서 업로드)'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 빠른 링크 */}
        <div className="grid grid-cols-2 gap-4">
          <a href="/residents" className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition group">
            <h3 className="font-semibold text-gray-900 group-hover:text-blue-600">입주자 관리</h3>
            <p className="text-sm text-gray-500 mt-1">입주자 추가, CSV 업로드, 정지/해제</p>
          </a>
          <a href="/complex" className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition group">
            <h3 className="font-semibold text-gray-900 group-hover:text-blue-600">단지 도면 설정</h3>
            <p className="text-sm text-gray-500 mt-1">주차장 경계 폴리곤 등록</p>
          </a>
        </div>
      </div>
    </div>
  );
}
