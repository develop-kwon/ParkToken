'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { adminApi } from '@/lib/api';

interface Penalty {
  id: string;
  requester_name: string;
  unit_number: string;
  plate_number: string;
  reason: string;
  overtime_seconds: number | null;
  amount: number;
  status: string;
  created_at: string;
}

const REASON_MAP: Record<string, { label: string; bg: string; text: string }> = {
  overtime:        { label: '시간 초과',  bg: 'bg-amber-50',  text: 'text-amber-700' },
  boundary_breach: { label: '경계 이탈',  bg: 'bg-red-50',    text: 'text-red-700'   },
};

const STATUS_MAP: Record<string, { label: string; bg: string; text: string; dot: string }> = {
  pending:         { label: '미처리',     bg: 'bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-400' },
  paid:            { label: '납부 완료',  bg: 'bg-emerald-50',text: 'text-emerald-700',dot: 'bg-emerald-500'},
  unpaid_blocked:  { label: '미납 차단',  bg: 'bg-red-50',    text: 'text-red-700',    dot: 'bg-red-500'    },
};

const STATUS_FILTERS = [
  { value: 'all',           label: '전체' },
  { value: 'pending',       label: '미처리' },
  { value: 'unpaid_blocked',label: '미납 차단' },
  { value: 'paid',          label: '납부 완료' },
];

export default function PenaltiesPage() {
  const [penalties, setPenalties] = useState<Penalty[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getPenalties({ page, status: statusFilter });
      setPenalties(res.data.penalties);
      setTotal(res.data.total);
    } catch {
      window.location.href = '/login';
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, [page, statusFilter]);

  const onConfirmPaid = async (id: string) => {
    await adminApi.updatePenaltyStatus(id, 'paid');
    fetch();
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const formatOvertime = (secs: number | null) => {
    if (!secs) return '-';
    const m = Math.floor(secs / 60), s = secs % 60;
    return `${m}분 ${s}초 초과`;
  };

  const totalPages = Math.ceil(total / 10);

  const summary = {
    total,
    pending:        penalties.filter((p) => p.status === 'pending').length,
    blocked:        penalties.filter((p) => p.status === 'unpaid_blocked').length,
    paid:           penalties.filter((p) => p.status === 'paid').length,
  };

  return (
    <AdminLayout title="패널티 현황">
      {/* 요약 카드 */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: '전체 패널티',  value: summary.total,   color: 'text-slate-700',  bg: 'bg-slate-100',  icon: '📋' },
          { label: '미처리',       value: summary.pending, color: 'text-orange-600', bg: 'bg-orange-100', icon: '🕐' },
          { label: '미납 차단',    value: summary.blocked, color: 'text-red-600',    bg: 'bg-red-100',    icon: '🔒' },
          { label: '납부 완료',    value: summary.paid,    color: 'text-emerald-600',bg: 'bg-emerald-100',icon: '✅' },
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

      {/* 현재 운영 기간 안내 */}
      <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-5 py-3.5 mb-5 flex items-center gap-3">
        <span className="text-indigo-500 text-lg">ℹ️</span>
        <div>
          <p className="text-sm font-semibold text-indigo-800">무료 운영 기간 (0~6개월)</p>
          <p className="text-xs text-indigo-600 mt-0.5">현재는 패널티 이력만 누적됩니다. 실청구는 6개월 이후 유료 전환 시 시작됩니다.</p>
        </div>
      </div>

      {/* 테이블 카드 */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          {/* 상태 필터 */}
          <div className="flex gap-1.5">
            {STATUS_FILTERS.map((f) => (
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
          <span className="text-sm text-slate-400">총 {total}건</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                {['요청자', '동·호수', '차량번호', '패널티 사유', '초과 시간', '금액', '상태', '발생 일시', ''].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wide px-6 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center text-slate-400 text-sm">불러오는 중...</td>
                </tr>
              ) : penalties.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center">
                    <p className="text-slate-400 text-sm">패널티 내역이 없습니다.</p>
                  </td>
                </tr>
              ) : penalties.map((p) => {
                const reason = REASON_MAP[p.reason] || { label: p.reason, bg: 'bg-slate-100', text: 'text-slate-600' };
                const status = STATUS_MAP[p.status] || { label: p.status, bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400' };
                return (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-800">{p.requester_name}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">{p.unit_number}</td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-700">{p.plate_number}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${reason.bg} ${reason.text}`}>
                        {reason.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{formatOvertime(p.overtime_seconds)}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold text-slate-700">
                        {p.amount === 0 ? (
                          <span className="text-slate-400 text-xs font-normal">이력 누적</span>
                        ) : (
                          `${p.amount.toLocaleString()}원`
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${status.bg} ${status.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                        {status.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">{formatDate(p.created_at)}</td>
                    <td className="px-6 py-4 text-right">
                      {p.status === 'pending' && (
                        <button
                          onClick={() => onConfirmPaid(p.id)}
                          className="text-xs px-3 py-1.5 rounded-lg border border-emerald-200 text-emerald-600 hover:bg-emerald-50 transition-colors whitespace-nowrap"
                        >
                          납부확인
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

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
