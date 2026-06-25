'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { adminApi } from '@/lib/api';

interface Incident {
  id: string;
  movement_id: string;
  owner_name: string;
  owner_unit: string;
  requester_name: string;
  plate_number: string;
  vehicle_model: string;
  occurred_at: string;
  description: string;
  video_url: string | null;
  status: string;
}

const STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  pending:  { label: '검토 중',   color: '#d97706', bg: '#fef3c7' },
  resolved: { label: '처리 완료', color: '#16a34a', bg: '#dcfce7' },
  rejected: { label: '기각',      color: '#6b7280', bg: '#f1f5f9' },
};

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchIncidents = async (s = status) => {
    setLoading(true);
    try {
      const res = await adminApi.getIncidents({ status: s });
      setIncidents(res.data.incidents);
      setTotal(res.data.total);
    } catch {
      window.location.href = '/login';
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchIncidents(); }, []);

  const handleStatus = async (id: string, newStatus: string) => {
    try {
      await adminApi.updateIncidentStatus(id, newStatus);
      setMessage({ text: '처리 상태가 변경되었습니다.', type: 'success' });
      fetchIncidents();
    } catch {
      setMessage({ text: '변경에 실패했습니다.', type: 'error' });
    }
  };

  const changeFilter = (s: string) => {
    setStatus(s);
    fetchIncidents(s);
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <AdminLayout title="사고 접수">
      <div className="space-y-4">
        {message && (
          <div className={`rounded-xl px-4 py-3 text-sm flex items-center justify-between
            ${message.type === 'success' ? 'bg-green-50 border border-green-200 text-green-800' : 'bg-red-50 border border-red-200 text-red-800'}`}>
            {message.text}
            <button onClick={() => setMessage(null)} className="opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* 필터 */}
        <div className="bg-white rounded-2xl shadow-sm px-6 py-4 flex items-center gap-2">
          {[
            { value: 'all',      label: '전체' },
            { value: 'pending',  label: '검토 중' },
            { value: 'resolved', label: '처리 완료' },
            { value: 'rejected', label: '기각' },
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
          ) : incidents.length === 0 ? (
            <div className="text-center py-16 text-slate-400">접수된 사고가 없습니다.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-xs">
                  <th className="text-left px-6 py-3 font-medium">접수일시</th>
                  <th className="text-left px-6 py-3 font-medium">차량</th>
                  <th className="text-left px-6 py-3 font-medium">차주</th>
                  <th className="text-left px-6 py-3 font-medium">이동 요청자</th>
                  <th className="text-left px-6 py-3 font-medium">내용</th>
                  <th className="text-left px-6 py-3 font-medium">영상</th>
                  <th className="text-left px-6 py-3 font-medium">상태</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {incidents.map((inc) => {
                  const s = STATUS_MAP[inc.status] ?? { label: inc.status, color: '#6b7280', bg: '#f1f5f9' };
                  return (
                    <tr key={inc.id} className="border-b border-slate-50 hover:bg-slate-50 transition">
                      <td className="px-6 py-4 text-slate-500 whitespace-nowrap">{formatDate(inc.occurred_at)}</td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">{inc.plate_number}</p>
                        <p className="text-slate-400 text-xs">{inc.vehicle_model}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-slate-800">{inc.owner_name}</p>
                        <p className="text-slate-400 text-xs">{inc.owner_unit}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-700">{inc.requester_name}</td>
                      <td className="px-6 py-4 text-slate-600 max-w-[200px] truncate">{inc.description}</td>
                      <td className="px-6 py-4">
                        {inc.video_url ? (
                          <a
                            href={inc.video_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 hover:underline text-xs font-medium"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            영상 보기
                          </a>
                        ) : (
                          <span className="text-slate-300 text-xs">없음</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ color: s.color, backgroundColor: s.bg }}>
                          {s.label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {inc.status === 'pending' && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleStatus(inc.id, 'resolved')}
                              className="px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs font-medium hover:bg-green-100 transition"
                            >
                              처리 완료
                            </button>
                            <button
                              onClick={() => handleStatus(inc.id, 'rejected')}
                              className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium hover:bg-slate-200 transition"
                            >
                              기각
                            </button>
                          </div>
                        )}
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
