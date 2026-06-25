'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { adminApi } from '@/lib/api';

interface PointRecord {
  id: string;
  user_name: string;
  unit_number: string;
  movement_id: string;
  plate_number: string;
  points: number;
  reason: string;
  created_at: string;
  status: string;
}

const STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  paid:      { label: '지급 완료', color: '#16a34a', bg: '#dcfce7' },
  held:      { label: '보류',      color: '#d97706', bg: '#fef3c7' },
  cancelled: { label: '취소',      color: '#6b7280', bg: '#f1f5f9' },
};

export default function PointsPage() {
  const [records, setRecords] = useState<PointRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchPoints = async (s = status) => {
    setLoading(true);
    try {
      const res = await adminApi.getPoints({ status: s });
      setRecords(res.data.points);
      setTotal(res.data.total);
    } catch {
      window.location.href = '/login';
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPoints(); }, []);

  const changeFilter = (s: string) => {
    setStatus(s);
    fetchPoints(s);
  };

  const totalPaid = records.filter((r) => r.status === 'paid').reduce((sum, r) => sum + r.points, 0);
  const totalHeld = records.filter((r) => r.status === 'held').reduce((sum, r) => sum + r.points, 0);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <AdminLayout title="포인트 관리">
      <div className="space-y-4">
        {/* 요약 카드 */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: '총 지급 포인트', value: `${totalPaid.toLocaleString()}P`, color: '#6366f1' },
            { label: '보류 포인트',    value: `${totalHeld.toLocaleString()}P`, color: '#d97706' },
            { label: '총 이동 건수',   value: `${total}건`,                      color: '#0ea5e9' },
          ].map((card) => (
            <div key={card.label} className="bg-white rounded-2xl shadow-sm p-5">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{card.label}</p>
              <p className="text-3xl font-bold mt-2" style={{ color: card.color }}>{card.value}</p>
            </div>
          ))}
        </div>

        {/* 필터 */}
        <div className="bg-white rounded-2xl shadow-sm px-6 py-4 flex items-center gap-2">
          {[
            { value: 'all',       label: '전체' },
            { value: 'paid',      label: '지급 완료' },
            { value: 'held',      label: '보류' },
            { value: 'cancelled', label: '취소' },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => changeFilter(f.value)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition
                ${status === f.value ? 'bg-[#0F172A] text-white' : 'text-slate-500 hover:bg-slate-100'}`}
            >
              {f.label}
            </button>
          ))}
          <span className="ml-auto text-sm text-slate-400">총 {total}건</span>
        </div>

        {/* 테이블 */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-16 text-slate-400">포인트 내역이 없습니다.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-xs">
                  <th className="text-left px-6 py-3 font-medium">지급일시</th>
                  <th className="text-left px-6 py-3 font-medium">입주자</th>
                  <th className="text-left px-6 py-3 font-medium">이동 차량</th>
                  <th className="text-left px-6 py-3 font-medium">사유</th>
                  <th className="text-right px-6 py-3 font-medium">포인트</th>
                  <th className="text-left px-6 py-3 font-medium">상태</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => {
                  const s = STATUS_MAP[r.status] ?? { label: r.status, color: '#6b7280', bg: '#f1f5f9' };
                  return (
                    <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50 transition">
                      <td className="px-6 py-4 text-slate-500 whitespace-nowrap">{formatDate(r.created_at)}</td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">{r.user_name}</p>
                        <p className="text-slate-400 text-xs">{r.unit_number}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-700">{r.plate_number}</td>
                      <td className="px-6 py-4 text-slate-600">{r.reason}</td>
                      <td className="px-6 py-4 text-right font-bold text-indigo-600">+{r.points.toLocaleString()}P</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ color: s.color, backgroundColor: s.bg }}>
                          {s.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
