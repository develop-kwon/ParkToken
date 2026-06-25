'use client';

import { useEffect, useState, useRef } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { adminApi } from '@/lib/api';

interface Complex {
  id: string;
  name: string;
  address: string;
  manager_name: string;
  manager_email: string;
  is_active: boolean;
  movement_time_limit: number;
  boundary: object | null;
}

interface GeoJsonInput {
  raw: string;
  error: string;
}

export default function ComplexPage() {
  const [complex, setComplex] = useState<Complex | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [geojson, setGeojson] = useState<GeoJsonInput>({ raw: '', error: '' });
  const [uploading, setUploading] = useState(false);
  const [timeLimit, setTimeLimit] = useState(5);
  const [timeLimitSaving, setTimeLimitSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    adminApi.getComplex()
      .then((res) => {
        setComplex(res.data);
        setTimeLimit(res.data.movement_time_limit ?? 5);
        if (res.data.boundary) {
          setGeojson({ raw: JSON.stringify(res.data.boundary, null, 2), error: '' });
        }
      })
      .catch(() => (window.location.href = '/login'))
      .finally(() => setLoading(false));
  }, []);

  const validateAndSubmit = async () => {
    let parsed: any;
    try {
      parsed = JSON.parse(geojson.raw);
    } catch {
      setGeojson((prev) => ({ ...prev, error: 'JSON 형식이 올바르지 않습니다.' }));
      return;
    }

    if (parsed.type !== 'Polygon' || !Array.isArray(parsed.coordinates)) {
      setGeojson((prev) => ({
        ...prev,
        error: 'GeoJSON Polygon 형식이어야 합니다. { "type": "Polygon", "coordinates": [...] }',
      }));
      return;
    }

    setUploading(true);
    setGeojson((prev) => ({ ...prev, error: '' }));
    try {
      await adminApi.updateBoundary(parsed);
      setMessage({ text: '단지 경계가 등록되었습니다.', type: 'success' });
      const res = await adminApi.getComplex();
      setComplex(res.data);
    } catch (e: any) {
      setMessage({ text: e.response?.data?.error || '저장에 실패했습니다.', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      try {
        const parsed = JSON.parse(text);
        // GeoJSON FeatureCollection 또는 Feature에서 Polygon 추출
        let polygon = parsed;
        if (parsed.type === 'FeatureCollection' && parsed.features?.[0]) {
          polygon = parsed.features[0].geometry;
        } else if (parsed.type === 'Feature') {
          polygon = parsed.geometry;
        }
        setGeojson({ raw: JSON.stringify(polygon, null, 2), error: '' });
      } catch {
        setGeojson({ raw: text, error: 'JSON 파싱에 실패했습니다. 파일을 확인하세요.' });
      }
    };
    reader.readAsText(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  if (loading) {
    return (
      <AdminLayout title="단지 설정">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="단지 설정">
      <div className="max-w-3xl">
        <h2 className="text-xl font-bold text-gray-900 mb-6">단지 설정</h2>

        {message && (
          <div
            className={`rounded-lg px-4 py-3 mb-6 text-sm flex items-center justify-between
              ${message.type === 'success'
                ? 'bg-green-50 border border-green-200 text-green-800'
                : 'bg-red-50 border border-red-200 text-red-800'
              }`}
          >
            {message.text}
            <button onClick={() => setMessage(null)} className="ml-2 opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* 단지 기본 정보 */}
        {complex && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h3 className="font-semibold text-gray-900 mb-4">단지 기본 정보</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <InfoRow label="단지명" value={complex.name} />
              <InfoRow label="주소" value={complex.address} />
              <InfoRow label="관리자" value={complex.manager_name} />
              <InfoRow label="관리자 이메일" value={complex.manager_email} />
              <div>
                <span className="text-gray-500">서비스 상태</span>
                <p className="mt-1">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium
                    ${complex.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {complex.is_active ? '운영 중' : '중단'}
                  </span>
                </p>
              </div>
              <div>
                <span className="text-gray-500">경계 도면</span>
                <p className={`font-medium mt-1 ${complex.boundary ? 'text-green-600' : 'text-orange-500'}`}>
                  {complex.boundary ? '✓ 등록됨' : '⚠ 미등록'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 이동 제한 시간 설정 */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h3 className="font-semibold text-gray-900 mb-1">이동 제한 시간</h3>
          <p className="text-sm text-gray-500 mb-4">요청자가 차량을 이동할 수 있는 최대 시간입니다. 초과 시 패널티가 부과됩니다.</p>
          <div className="flex items-center gap-3">
            {[3, 5, 7, 10].map((min) => (
              <button
                key={min}
                onClick={() => setTimeLimit(min)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition
                  ${timeLimit === min
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-400'
                  }`}
              >
                {min}분
              </button>
            ))}
            <div className="flex items-center gap-2 ml-2">
              <input
                type="number"
                min={1}
                max={60}
                value={timeLimit}
                onChange={(e) => setTimeLimit(Number(e.target.value))}
                className="w-20 border border-slate-200 rounded-lg px-3 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <span className="text-sm text-slate-500">분 직접 입력</span>
            </div>
            <button
              onClick={async () => {
                setTimeLimitSaving(true);
                try {
                  await adminApi.updateTimeLimit(timeLimit);
                  setMessage({ text: `이동 제한 시간이 ${timeLimit}분으로 저장되었습니다.`, type: 'success' });
                } catch {
                  setMessage({ text: '저장에 실패했습니다.', type: 'error' });
                } finally {
                  setTimeLimitSaving(false);
                }
              }}
              disabled={timeLimitSaving}
              className="ml-auto bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
            >
              {timeLimitSaving ? '저장 중...' : '저장'}
            </button>
          </div>
        </div>

        {/* 주차장 경계 등록 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900">주차장 경계 도면 (GeoJSON Polygon)</h3>
              <p className="text-sm text-gray-500 mt-1">
                단지 주차장 경계를 GeoJSON Polygon 형식으로 등록합니다.
                차량이 이 경계를 벗어나면 도난으로 간주하여 원격 시동이 차단됩니다.
              </p>
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              className="shrink-0 ml-4 bg-gray-100 text-gray-700 rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-gray-200"
            >
              파일 업로드
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,.geojson"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          {/* GeoJSON 입력 */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              GeoJSON Polygon
            </label>
            <textarea
              value={geojson.raw}
              onChange={(e) => setGeojson({ raw: e.target.value, error: '' })}
              placeholder={`{
  "type": "Polygon",
  "coordinates": [
    [
      [127.0, 37.5],
      [127.1, 37.5],
      [127.1, 37.6],
      [127.0, 37.6],
      [127.0, 37.5]
    ]
  ]
}`}
              rows={14}
              className={`w-full border rounded-lg px-3 py-3 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500
                ${geojson.error ? 'border-red-400' : 'border-gray-300'}`}
            />
            {geojson.error && (
              <p className="text-red-500 text-xs mt-1">{geojson.error}</p>
            )}
          </div>

          {/* 도움말 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-xs text-blue-800">
            <p className="font-medium mb-1">💡 사용 방법</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>카카오맵 / 구글맵에서 주차장 영역의 꼭짓점 좌표(경도, 위도)를 수집하세요.</li>
              <li>첫 번째 좌표와 마지막 좌표가 동일해야 폴리곤이 닫힙니다.</li>
              <li>GeoJSON 파일이 있는 경우 <strong>파일 업로드</strong> 버튼을 사용하세요.</li>
            </ul>
          </div>

          <button
            onClick={validateAndSubmit}
            disabled={uploading || !geojson.raw.trim()}
            className="w-full bg-blue-600 text-white rounded-lg py-3 font-medium hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {uploading ? '저장 중...' : '경계 저장'}
          </button>
        </div>
      </div>
    </AdminLayout>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-slate-500 text-sm">{label}</span>
      <p className="font-medium text-slate-900 mt-1 text-sm">{value}</p>
    </div>
  );
}
