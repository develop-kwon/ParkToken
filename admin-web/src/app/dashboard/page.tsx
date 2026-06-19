'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/AdminLayout';
import { adminApi } from '@/lib/api';

export default function DashboardPage() {
  const [stats, setStats]     = useState<any>(null);
  const [complex, setComplex] = useState<any>(null);
  const [movements, setMovements] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      adminApi.getStats(),
      adminApi.getComplex(),
      adminApi.getMovements({ date: 'today' }),
    ])
      .then(([s, c, m]) => {
        setStats(s.data);
        setComplex(c.data);
        setMovements(m.data.movements.slice(0, 5));
      })
      .catch(() => (window.location.href = '/login'));
  }, []);

  const STATUS_CFG: Record<string, { label: string; color: string; icon: string }> = {
    completed:       { label: '완료',      color: 'text-emerald-500', icon: '✓' },
    in_progress:     { label: '이동 중',   color: 'text-blue-500',    icon: '↻' },
    boundary_breach: { label: '경계 이탈', color: 'text-red-500',     icon: '!' },
    timed_out:       { label: '시간 초과', color: 'text-amber-500',   icon: '⏱' },
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <AdminLayout title="대시보드">
      <div className="space-y-4">

        {/* ── 상단: 이동 현황 큰 카드 ── */}
        <div className="bg-white rounded-3xl shadow-sm p-6">
          {/* 카드 헤더 */}
          <div className="flex items-start justify-between mb-5">
            <div>
              <h2 className="text-2xl font-bold text-[#0F172A]">오늘의 이동 현황</h2>
              <p className="text-sm text-slate-400 mt-0.5">
                총 <span className="font-semibold text-slate-600">{stats?.movements_today ?? 0}건</span>의 이동 요청이 있었습니다.
              </p>
            </div>
            {/* 큰 숫자 요약 */}
            <div className="flex items-start gap-8">
              <div className="text-right">
                <p className="text-4xl font-bold text-[#0F172A]">
                  {movements.filter((m) => m.status === 'completed').length}
                </p>
                <p className="text-[12px] text-slate-400 mt-0.5">완료</p>
              </div>
              <div className="text-right">
                <p className="text-4xl font-bold text-blue-500">
                  {movements.filter((m) => m.status === 'in_progress').length}
                </p>
                <p className="text-[12px] text-slate-400 mt-0.5">이동 중</p>
              </div>
              <div className="text-right">
                <p className="text-4xl font-bold text-red-500">
                  {movements.filter((m) => m.boundary_breach).length}
                </p>
                <p className="text-[12px] text-slate-400 mt-0.5">경계 이탈</p>
              </div>
            </div>
          </div>

          {/* 테이블 */}
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                {['요청자', '동·호수', '차량번호', '상태', '시작 시간'].map((h) => (
                  <th key={h} className="text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider pb-3 pr-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="pt-8 pb-4 text-center text-sm text-slate-400">
                    오늘 이동 기록이 없습니다.
                  </td>
                </tr>
              ) : movements.map((m) => {
                const s = STATUS_CFG[m.status] || { label: m.status, color: 'text-slate-500', icon: '?' };
                return (
                  <tr key={m.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center shrink-0">
                          <span className="text-[11px] font-semibold text-slate-600">{m.requester_name[0]}</span>
                        </div>
                        <span className="text-sm font-semibold text-slate-800">{m.requester_name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-sm text-slate-500">{m.unit_number}</td>
                    <td className="py-3.5 pr-4 text-sm font-medium text-slate-700">{m.plate_number}</td>
                    <td className="py-3.5 pr-4">
                      <span className={`text-sm font-semibold ${s.color}`}>
                        {s.icon} {s.label}
                      </span>
                    </td>
                    <td className="py-3.5 text-sm text-slate-400">{formatTime(m.started_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {movements.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <Link href="/movements" className="text-sm text-slate-400 hover:text-slate-700 transition-colors font-medium">
                전체 이동 현황 보기 →
              </Link>
            </div>
          )}
        </div>

        {/* ── 통계 카드 2개 (동일 높이) ── */}
        <div className="grid grid-cols-2 gap-4 items-stretch">
          {/* 입주자 + 차량 통합 카드 */}
          <Link href="/residents" className="h-full">
            <div className="h-full bg-white rounded-3xl shadow-sm p-6 hover:shadow-md transition-shadow flex flex-col">
              <p className="text-[12px] font-semibold text-slate-400 uppercase tracking-wider">입주자 · 등록 차량</p>
              <div className="flex items-end gap-6 mt-4">
                <div>
                  <div className="flex items-end gap-1.5">
                    <span className="text-5xl font-bold" style={{ color: '#6366F1' }}>
                      {stats?.residents ?? '—'}
                    </span>
                    <span className="text-slate-400 text-sm mb-1.5">명</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">입주자</p>
                </div>
                <div className="w-px h-10 bg-slate-100 mb-2" />
                <div>
                  <div className="flex items-end gap-1.5">
                    <span className="text-5xl font-bold" style={{ color: '#0EA5E9' }}>
                      {stats?.vehicles ?? '—'}
                    </span>
                    <span className="text-slate-400 text-sm mb-1.5">대</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">등록 차량</p>
                </div>
              </div>
              <p className="text-[11px] text-slate-300 mt-auto pt-3">자세히 보기 →</p>
            </div>
          </Link>

          {/* 미처리 패널티 카드 */}
          <Link href="/penalties" className="h-full">
            <div className="h-full bg-white rounded-3xl shadow-sm p-6 hover:shadow-md transition-shadow flex flex-col">
              <p className="text-[12px] font-semibold text-slate-400 uppercase tracking-wider">미처리 패널티</p>
              <div className="flex items-end gap-1.5 mt-4">
                <span className="text-5xl font-bold" style={{ color: '#F59E0B' }}>
                  {stats?.pending_penalties ?? '—'}
                </span>
                <span className="text-slate-400 text-sm mb-1.5">건</span>
              </div>
              <p className="text-[11px] text-slate-300 mt-auto pt-3">자세히 보기 →</p>
            </div>
          </Link>
        </div>

        {/* ── 단지 정보 (다크 카드, 전체 너비) ── */}
        <div className="bg-[#0F172A] rounded-3xl p-6 text-white w-full">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-4">관리 단지</p>
            {complex ? (
              <>
                <h3 className="text-xl font-bold mb-1">{complex.name}</h3>
                <p className="text-sm text-slate-400 mb-4">{complex.address}</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">관리자</span>
                    <span className="text-white font-medium">{complex.manager_name}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">경계 도면</span>
                    <span className={`font-medium ${complex.boundary ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {complex.boundary ? '✓ 등록됨' : '⚠ 미등록'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">서비스 상태</span>
                    <span className={`font-medium ${complex.is_active ? 'text-emerald-400' : 'text-red-400'}`}>
                      {complex.is_active ? '● 운영 중' : '○ 중단'}
                    </span>
                  </div>
                </div>
                <Link href="/complex"
                  className="mt-5 block text-[12px] text-slate-500 hover:text-slate-300 transition-colors">
                  단지 설정 →
                </Link>
              </>
            ) : (
              <div className="h-24 flex items-center justify-center">
                <div className="w-5 h-5 border-2 border-slate-600 border-t-slate-300 rounded-full animate-spin" />
              </div>
            )}
        </div>

      </div>
    </AdminLayout>
  );
}
