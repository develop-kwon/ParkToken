'use client';

import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { adminApi } from '@/lib/api';

interface Resident {
  id: string;
  name: string;
  unit_number: string;
  is_active: boolean;
  suspended_at: string | null;
  created_at: string;
}

const schema = z.object({
  name: z.string().min(2, '이름을 입력하세요.'),
  unit_number: z.string().min(1, '동호수를 입력하세요.'),
  phone: z.string().regex(/^01[0-9]{8,9}$/, '올바른 휴대폰 번호를 입력하세요.'),
});
type FormData = z.infer<typeof schema>;

export default function ResidentsPage() {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const fetchResidents = async () => {
    try {
      const res = await adminApi.getResidents({ page, limit: 20, search });
      setResidents(res.data.residents);
      setTotal(res.data.total);
    } catch {
      window.location.href = '/login';
    }
  };

  useEffect(() => { fetchResidents(); }, [page, search]);

  const onAdd = async (data: FormData) => {
    try {
      await adminApi.addResident(data);
      setMessage('입주자가 추가되었습니다.');
      reset();
      setShowForm(false);
      fetchResidents();
    } catch (e: any) {
      setMessage(e.response?.data?.error || '추가에 실패했습니다.');
    }
  };

  const onCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await adminApi.uploadResidentsCsv(file);
      setMessage(`CSV 업로드 완료: ${res.data.inserted}명 추가, ${res.data.skipped}명 건너뜀`);
      fetchResidents();
    } catch {
      setMessage('CSV 업로드에 실패했습니다.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const onSuspend = async (id: string, isSuspended: boolean) => {
    await adminApi.suspendResident(id, !isSuspended);
    fetchResidents();
  };

  const onDelete = async (id: string) => {
    if (!confirm('해당 입주자를 비활성화(전출 처리)하시겠습니까?')) return;
    await adminApi.deleteResident(id);
    fetchResidents();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">ParkToken 관리자</h1>
          </div>
          <nav className="flex gap-6 text-sm font-medium">
            <a href="/dashboard" className="text-gray-600 hover:text-gray-900">대시보드</a>
            <a href="/residents" className="text-blue-600">입주자 관리</a>
            <a href="/complex" className="text-gray-600 hover:text-gray-900">단지 설정</a>
          </nav>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">입주자 관리 ({total}명)</h2>
          <div className="flex gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              className="bg-gray-100 text-gray-700 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-200"
            >
              CSV 일괄 업로드
            </button>
            <input ref={fileRef} type="file" accept=".csv" onChange={onCsvUpload} className="hidden" />
            <button
              onClick={() => setShowForm(!showForm)}
              className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700"
            >
              + 입주자 추가
            </button>
          </div>
        </div>

        {message && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 mb-4 text-sm text-blue-800">
            {message}
            <button onClick={() => setMessage('')} className="ml-2 text-blue-500">✕</button>
          </div>
        )}

        {/* CSV 형식 안내 */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2 mb-4 text-xs text-yellow-800">
          CSV 형식: 이름,동호수,휴대폰번호 (헤더 첫 행 제외, 예: 홍길동,101동501호,01012345678)
        </div>

        {/* 입주자 추가 폼 */}
        {showForm && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h3 className="font-semibold mb-4">입주자 추가</h3>
            <form onSubmit={handleSubmit(onAdd)} className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-sm text-gray-600">이름</label>
                <input {...register('name')} placeholder="홍길동"
                  className="w-full border rounded-lg px-3 py-2 mt-1 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label className="text-sm text-gray-600">동호수</label>
                <input {...register('unit_number')} placeholder="101동501호"
                  className="w-full border rounded-lg px-3 py-2 mt-1 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                {errors.unit_number && <p className="text-red-500 text-xs mt-1">{errors.unit_number.message}</p>}
              </div>
              <div>
                <label className="text-sm text-gray-600">휴대폰 번호</label>
                <input {...register('phone')} placeholder="01012345678"
                  className="w-full border rounded-lg px-3 py-2 mt-1 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
              </div>
              <div className="col-span-3 flex gap-2 justify-end">
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">
                  취소
                </button>
                <button type="submit" disabled={isSubmitting}
                  className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                  {isSubmitting ? '추가 중...' : '추가'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 검색 */}
        <div className="mb-4">
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="이름 또는 동호수 검색..."
            className="border rounded-lg px-3 py-2 text-sm w-64 focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        {/* 입주자 테이블 */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-6 py-3 text-gray-600 font-medium">이름</th>
                <th className="text-left px-6 py-3 text-gray-600 font-medium">동호수</th>
                <th className="text-left px-6 py-3 text-gray-600 font-medium">등록일</th>
                <th className="text-left px-6 py-3 text-gray-600 font-medium">상태</th>
                <th className="text-right px-6 py-3 text-gray-600 font-medium">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {residents.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{r.name}</td>
                  <td className="px-6 py-4 text-gray-600">{r.unit_number}</td>
                  <td className="px-6 py-4 text-gray-500">
                    {new Date(r.created_at).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-6 py-4">
                    {r.is_active ? (
                      <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-700">활성</span>
                    ) : (
                      <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-700">정지됨</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => onSuspend(r.id, !r.is_active)}
                      className="text-xs text-gray-500 hover:text-gray-900 mr-3"
                    >
                      {r.is_active ? '정지' : '해제'}
                    </button>
                    <button
                      onClick={() => onDelete(r.id)}
                      className="text-xs text-red-400 hover:text-red-600"
                    >
                      전출
                    </button>
                  </td>
                </tr>
              ))}
              {residents.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                    등록된 입주자가 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* 페이지네이션 */}
          {total > 20 && (
            <div className="px-6 py-4 border-t flex items-center justify-between">
              <span className="text-sm text-gray-500">총 {total}명</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="px-3 py-1 border rounded text-sm disabled:opacity-40 hover:bg-gray-50">
                  이전
                </button>
                <span className="px-3 py-1 text-sm text-gray-600">
                  {page} / {Math.ceil(total / 20)}
                </span>
                <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / 20)}
                  className="px-3 py-1 border rounded text-sm disabled:opacity-40 hover:bg-gray-50">
                  다음
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
