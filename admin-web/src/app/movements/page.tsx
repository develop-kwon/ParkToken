'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { adminApi } from '@/lib/api';

interface Movement {
  id: string;
  requester_name: string;
  unit_number: string;
  plate_number: string;
  vehicle_model: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  elapsed_seconds: number | null;
  is_overtime: boolean;
  boundary_breach: boolean;
}

const STATUS_MAP: Record<string, { label: string; bg: string; text: string; dot: string }> = {
  completed:       { label: '완료',      bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  in_progress:     { label: '이동 중',   bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-500'    },
  boundary_breach: { label: '경계 이탈', bg: 'bg-red-50',     text: 'text-red-700',     dot: 'bg-red-500'     },
  timed_out:       { label: '시간 초과', bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-500'   },
};

const FILTERS = [
  { value: 'all',            label: '전체' },
  { value: 'completed',      label: '완료' },
  { value: 'in_progress',    label: '이동 중' },
  { value: 'boundary_breach',label: '경계 이탈' },
  { value: 'timed_out',      label: '시간 초과' },
];

const DATE_PRESETS = [
  { value: 'today',  label: '오늘' },
  { value: 'all',    label: '전체' },
  { value: 'custom', label: '직접 입력' },
];

const today = new Date().toISOString().slice(0, 10);

export default function MovementsPage() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [datePreset, setDatePreset] = useState('today');
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo]     = useState(today);
  const [page, setPage] = useState(1);

  const fetch = async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, status: statusFilter };
      if (datePreset === 'today')       params.date = 'today';
      else if (datePreset === 'custom') { params.date_from = dateFrom; params.date_to = dateTo; }
      const res = await adminApi.getMovements(params);
      setMovements(res.data.movements);
      setTotal(res.data.total);
    } catch {
      window.location.href = '/login';
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, [page, statusFilter, datePreset, dateFrom, dateTo]);

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const formatElapsed = (secs: number | null) => {
    if (secs === null) return '-';
    const m = Math.floor(secs / 60), s = secs % 60;
    return `${m}분 ${s}초`;
  };

  const totalPages = Math.ceil(total / 10);

  /* 요약 카드용 집계 */
  const summary = {
    total,
    overtime:       movements.filter((m) => m.is_overtime).length,
    breach:         movements.filter((m) => m.boundary_breach).length,
    in_progress:    movements.filter((m) => m.status === 'in_progress').length,
  };

  return (
    <AdminLayout title="이동 현황">
      {/* 요약 카드 */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: '전체 이동',    value: summary.total,       color: 'text-slate-700', bg: 'bg-slate-100',   icon: '🚗' },
          { label: '이동 중',      value: summary.in_progress, color: 'text-blue-700',  bg: 'bg-blue-100',    icon: '🔄' },
          { label: '시간 초과',    value: summary.overtime,    color: 'text-amber-700', bg: 'bg-amber-100',   icon: '⏱' },
          { label: '경계 이탈',    value: summary.breach,      color: 'text-red-700',   bg: 'bg-red-100',     icon: '⚠️' },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center text-lg mb-3`}>
              {card.icon}
            </div>
            <p className="text-sm text-slate-500 mb-1">{card.label}</p>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* 필터 */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3 flex-wrap">
            {/* 기간 프리셋 */}
            <div className="flex bg-slate-100 rounded-lg p-0.5">
              {DATE_PRESETS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => { setDatePreset(f.value); setPage(1); }}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                    ${datePreset === f.value ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* 날짜 범위 직접 입력 */}
            {datePreset === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={dateFrom}
                  max={dateTo}
                  onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                  className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                />
                <span className="text-slate-400 text-sm">~</span>
                <input
                  type="date"
                  value={dateTo}
                  min={dateFrom}
                  onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                  className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                />
              </div>
            )}

            {/* 상태 필터 */}
            <div className="flex gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => { setStatusFilter(f.value); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                    ${statusFilter === f.value
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <span className="text-sm text-slate-400">총 {total}건</span>
        </div>

        {/* 테이블 */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                {['요청자', '동·호수', '차량번호 / 차종', '시작 시간', '소요 시간', '상태', '비고'].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wide px-6 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center text-slate-400 text-sm">불러오는 중...</td>
                </tr>
              ) : movements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center text-slate-400 text-sm">이동 기록이 없습니다.</td>
                </tr>
              ) : movements.map((m) => {
                const s = STATUS_MAP[m.status] || { label: m.status, bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400' };
                return (
                  <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-800">{m.requester_name}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">{m.unit_number}</td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-800">{m.plate_number}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{m.vehicle_model}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{formatTime(m.started_at)}</td>
                    <td className="px-6 py-4">
                      <span className={`text-sm font-medium ${m.is_overtime ? 'text-amber-600' : 'text-slate-600'}`}>
                        {formatElapsed(m.elapsed_seconds)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${s.bg} ${s.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                        {s.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {m.is_overtime && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-amber-100 text-amber-700">시간초과</span>
                        )}
                        {m.boundary_breach && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-red-100 text-red-700">경계이탈</span>
                        )}
                        {!m.is_overtime && !m.boundary_breach && (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-sm text-slate-400">페이지 {page} / {totalPages}</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg text-sm border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                이전
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 rounded-lg text-sm border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                다음
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
