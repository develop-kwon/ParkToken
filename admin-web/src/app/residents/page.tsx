'use client';

import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AdminLayout from '@/components/AdminLayout';
import { adminApi } from '@/lib/api';

interface Vehicle {
  id: string;
  plate_number: string;
  vehicle_model: string;
  manufacturer: string;
}

interface Resident {
  id: string;
  name: string;
  unit_number: string;
  is_active: boolean;
  suspended_at: string | null;
  created_at: string;
  vehicles: Vehicle[];
}

const addSchema = z.object({
  name: z.string().min(2, '이름을 입력하세요.'),
  unit_number: z.string().min(1, '동호수를 입력하세요.'),
  phone: z.string().regex(/^01[0-9]{8,9}$/, '올바른 휴대폰 번호를 입력하세요.'),
});
type AddFormData = z.infer<typeof addSchema>;

export default function ResidentsPage() {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [editTarget, setEditTarget] = useState<Resident | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<AddFormData>({
    resolver: zodResolver(addSchema),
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

  const onAdd = async (data: AddFormData) => {
    try {
      await adminApi.addResident(data);
      setMessage({ text: '입주자가 추가되었습니다.', type: 'success' });
      reset();
      setShowForm(false);
      fetchResidents();
    } catch (e: any) {
      setMessage({ text: e.response?.data?.error || '추가에 실패했습니다.', type: 'error' });
    }
  };

  const onCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await adminApi.uploadResidentsCsv(file);
      setMessage({ text: `CSV 업로드 완료: ${res.data.inserted}명 추가, ${res.data.skipped}명 건너뜀`, type: 'success' });
      fetchResidents();
    } catch {
      setMessage({ text: 'CSV 업로드에 실패했습니다.', type: 'error' });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const onSuspend = async (id: string, isSuspended: boolean) => {
    await adminApi.suspendResident(id, !isSuspended);
    fetchResidents();
  };

  const onDelete = async (id: string) => {
    if (!confirm('해당 입주자를 전출 처리하시겠습니까?')) return;
    await adminApi.deleteResident(id);
    fetchResidents();
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <AdminLayout title="입주자 관리">
      {message && (
        <div className={`rounded-xl px-4 py-3 mb-5 text-sm flex items-center justify-between
          ${message.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-red-50 border border-red-200 text-red-800'}`}>
          {message.text}
          <button onClick={() => setMessage(null)} className="ml-2 opacity-60 hover:opacity-100">✕</button>
        </div>
      )}

      {/* 툴바 */}
      <div className="flex items-center justify-between mb-5">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="이름 또는 동호수 검색..."
            className="pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm w-64 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            className="px-4 py-2 rounded-xl text-sm font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            CSV 업로드
          </button>
          <input ref={fileRef} type="file" accept=".csv" onChange={onCsvUpload} className="hidden" />
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 rounded-xl text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            + 입주자 추가
          </button>
        </div>
      </div>

      {/* 추가 폼 */}
      {showForm && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-5">
          <h3 className="font-semibold text-slate-800 mb-4">새 입주자 추가</h3>
          <form onSubmit={handleSubmit(onAdd)} className="grid grid-cols-3 gap-4">
            {[
              { name: 'name' as const,       label: '이름',        placeholder: '홍길동' },
              { name: 'unit_number' as const, label: '동·호수',    placeholder: '101동501호' },
              { name: 'phone' as const,       label: '휴대폰 번호', placeholder: '01012345678' },
            ].map(({ name, label, placeholder }) => (
              <div key={name}>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{label}</label>
                <input
                  {...register(name)}
                  placeholder={placeholder}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                {errors[name] && <p className="text-red-500 text-xs mt-1">{errors[name]?.message}</p>}
              </div>
            ))}
            <div className="col-span-3 flex gap-2 justify-end pt-2">
              <button type="button" onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50">
                취소
              </button>
              <button type="submit" disabled={isSubmitting}
                className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50">
                {isSubmitting ? '추가 중...' : '추가'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 mb-4">
        CSV 형식: <code className="font-mono text-slate-600">이름,동호수,휴대폰번호</code> (첫 행 헤더 제외 · 예: 홍길동,101동501호,01012345678)
      </div>

      {/* 테이블 */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">입주자 목록</h3>
          <span className="text-sm text-slate-400">총 {total}명</span>
        </div>

        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100">
              {['이름', '동·호수', '등록 차량', '등록일', '상태', ''].map((h) => (
                <th key={h} className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wide px-6 py-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {residents.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <p className="text-sm font-semibold text-slate-800">{r.name}</p>
                </td>
                <td className="px-6 py-4 text-sm text-slate-500">{r.unit_number}</td>
                <td className="px-6 py-4">
                  {r.vehicles && r.vehicles.length > 0 ? (
                    <div className="flex flex-col gap-1">
                      {r.vehicles.map((v) => (
                        <div key={v.id} className="flex items-center gap-1.5">
                          <span className="text-sm font-medium text-slate-700">{v.plate_number}</span>
                          <span className="text-xs text-slate-400">{v.vehicle_model}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-300">미등록</span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-slate-500">
                  {new Date(r.created_at).toLocaleDateString('ko-KR')}
                </td>
                <td className="px-6 py-4">
                  {r.is_active ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />활성
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />정지됨
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => setEditTarget(r)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-colors"
                    >
                      수정
                    </button>
                    <button
                      onClick={() => onSuspend(r.id, !r.is_active)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      {r.is_active ? '정지' : '해제'}
                    </button>
                    <button
                      onClick={() => onDelete(r.id)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors"
                    >
                      전출
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {residents.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center text-slate-400 text-sm">
                  등록된 입주자가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-sm text-slate-400">페이지 {page} / {totalPages}</span>
            <div className="flex gap-1.5">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1.5 rounded-lg text-sm border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40">
                이전
              </button>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                className="px-3 py-1.5 rounded-lg text-sm border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40">
                다음
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 수정 모달 */}
      {editTarget && (
        <EditModal
          resident={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={(msg) => {
            setMessage({ text: msg, type: 'success' });
            setEditTarget(null);
            fetchResidents();
          }}
        />
      )}
    </AdminLayout>
  );
}

/* ── 수정 모달 ── */
function EditModal({
  resident,
  onClose,
  onSaved,
}: {
  resident: Resident;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [name, setName] = useState(resident.name);
  const [unitNumber, setUnitNumber] = useState(resident.unit_number);
  const [vehicles, setVehicles] = useState<Vehicle[]>(
    resident.vehicles.map((v) => ({ ...v }))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateVehicleField = (id: string, field: keyof Vehicle, value: string) => {
    setVehicles((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v))
    );
  };

  const handleSave = async () => {
    if (!name.trim() || !unitNumber.trim()) {
      setError('이름과 동호수를 입력하세요.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await adminApi.updateResident(resident.id, { name: name.trim(), unit_number: unitNumber.trim() });
      await Promise.all(
        vehicles.map((v) =>
          adminApi.updateVehicle(v.id, { plate_number: v.plate_number, vehicle_model: v.vehicle_model })
        )
      );
      onSaved('입주자 정보가 수정되었습니다.');
    } catch {
      setError('저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 배경 오버레이 */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* 모달 */}
      <div className="relative bg-white rounded-3xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <h2 className="text-[15px] font-bold text-[#0F172A]">입주자 정보 수정</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors text-lg leading-none">✕</button>
        </div>

        {/* 바디 */}
        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* 기본 정보 */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">기본 정보</p>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">이름</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">동·호수</label>
              <input
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* 차량 정보 */}
          {vehicles.length > 0 && (
            <div className="space-y-3">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">등록 차량</p>
              {vehicles.map((v, idx) => (
                <div key={v.id} className="bg-slate-50 rounded-2xl p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-500">차량 {idx + 1}</p>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">차량번호</label>
                    <input
                      value={v.plate_number}
                      onChange={(e) => updateVehicleField(v.id, 'plate_number', e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">차종</label>
                    <input
                      value={v.vehicle_model}
                      onChange={(e) => updateVehicleField(v.id, 'vehicle_model', e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {vehicles.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-2">등록된 차량이 없습니다.</p>
          )}

          {error && <p className="text-red-500 text-sm">{error}</p>}
        </div>

        {/* 푸터 */}
        <div className="flex gap-2 px-6 py-4 border-t border-slate-100">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-sm text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2.5 text-sm bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors font-medium"
          >
            {saving ? '저장 중...' : '저장'}
          </button>
        </div>
      </div>
    </div>
  );
}
