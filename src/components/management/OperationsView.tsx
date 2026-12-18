import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useStartup } from '../../context/StartupContext';
import { FilterChipsBar } from '../dashboard/DashboardView';
import { EmptyState, PillButton, SegmentedControl } from '../ui/primitives';
import { EarlyWarningTab } from './EarlyWarningTab';
import { FieldRouteTab } from './FieldRouteTab';
import { RecommendationsTab } from './RecommendationsTab';
import { VerificationTab } from './VerificationTab';
import { WardBenchmarkTab } from './WardBenchmarkTab';

type OpsTab = 'warnings' | 'route' | 'themes' | 'wards' | 'verify';

const INTRO: Record<OpsTab, string> = {
  warnings: 'Mô hình ở mức Vàng và Đỏ kèm lý do cụ thể, để quyết định đi hỗ trợ ai trước.',
  route: 'Chọn 2–6 mô hình, tối ưu thứ tự ghé và mở dẫn đường nhiều điểm trên Google Maps.',
  themes: 'Kiến nghị và khó khăn viết tự do được gom thành 6 chủ đề, kèm trích dẫn và gợi ý hành động.',
  wards: 'Đặt các xã, phường cạnh nhau và xếp hạng nhanh phục vụ đánh giá thi đua công tác Đoàn.',
  verify: 'Duyệt hồ sơ mới, cấp tích xanh hoặc yêu cầu bổ sung, quản lý danh sách công khai.',
};

export function OperationsView() {
  const { role, setRole, filtered, visible, state, toast } = useStartup();
  const [tab, setTab] = useState<OpsTab>('warnings');

  if (role !== 'manager') {
    return (
      <div className="grid min-h-[calc(100dvh-52px)] place-items-center bg-canvas px-5">
        <div className="max-w-md rounded-[28px] bg-white shadow-tile">
          <EmptyState
            icon={<Lock className="size-6" />}
            title="Trung tâm Điều hành dành cho Cán bộ"
            action={
              <PillButton onClick={() => { setRole('manager'); toast('Đã chuyển sang vai trò Cán bộ', 'info'); }}>
                Chuyển sang vai trò Cán bộ
              </PillButton>
            }
          >
            Khu vực này có số điện thoại, khoản vay và cảnh báo của từng hồ sơ nên chỉ hiện với cán bộ Đoàn – Hội.
          </EmptyState>
        </div>
      </div>
    );
  }

  const warnCount = filtered.filter((e) => e.health.level !== 'healthy').length;
  const queueCount = visible.filter((e) => e.record.verificationStatus !== 'verified').length;

  return (
    <div className="min-h-[calc(100dvh-52px)] bg-canvas">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="text-[32px] font-bold tracking-tight sm:text-[40px]">Điều hành</h1>
        <p className="mt-1 max-w-3xl text-[15px] text-ink-2">{INTRO[tab]}</p>
        <div className="no-scrollbar relative -mx-4 mt-5 overflow-x-auto px-4">
          <SegmentedControl<OpsTab>
            ariaLabel="Công cụ điều hành"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'warnings', label: 'Cảnh báo sớm', badge: warnCount },
              { value: 'route', label: `Lộ trình thực địa${state.routeIds.length ? ` (${state.routeIds.length})` : ''}` },
              { value: 'themes', label: 'Gom nhóm kiến nghị' },
              { value: 'wards', label: 'So sánh địa bàn' },
              { value: 'verify', label: 'Kiểm duyệt hồ sơ', badge: queueCount },
            ]}
          />
        </div>
        {tab !== 'route' && tab !== 'verify' && (
          <div className="mt-3">
            <FilterChipsBar />
          </div>
        )}
        <div className="mt-5">
          {tab === 'warnings' && <EarlyWarningTab />}
          {tab === 'route' && <FieldRouteTab />}
          {tab === 'themes' && <RecommendationsTab />}
          {tab === 'wards' && <WardBenchmarkTab />}
          {tab === 'verify' && <VerificationTab />}
        </div>
      </div>
    </div>
  );
}
