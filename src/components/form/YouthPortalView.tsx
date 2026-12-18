import { BadgeCheck, ClipboardPen, Clock, Lock, Plus, QrCode, RefreshCw, TriangleExclamationPoint } from 'lucide-react';
import { useState } from 'react';
import { useStartup } from '../../context/StartupContext';
import { HistoryTimelineTab } from '../drawer/HistoryTimelineTab';
import { EcosystemMatches, HealthCard } from '../drawer/ProfileTab';
import { QrPassModal } from '../drawer/QrPassModal';
import { SupportLogTab } from '../drawer/SupportLogTab';
import { SectorTile } from '../ui/brand';
import { Card, EmptyState, PillButton, cx } from '../ui/primitives';
import { LoanCalculator } from './LoanCalculator';
import { SurveyWizard } from './SurveyWizard';

export function YouthPortalView() {
  const { role, setRole, state, byId, dispatch, toast, all, openRecord } = useStartup();
  const [mode, setMode] = useState<'home' | 'new' | 'update'>('home');
  const [managerPick, setManagerPick] = useState<string>(() => all[0]?.record.id ?? '');
  const [qr, setQr] = useState(false);

  if (role === 'public') {
    return (
      <div className="grid min-h-[calc(100dvh-52px)] place-items-center bg-canvas px-5">
        <div className="max-w-md rounded-[28px] bg-white shadow-tile">
          <EmptyState
            icon={<Lock className="size-6" />}
            title="Khai báo dành cho thanh niên"
            action={<PillButton onClick={() => { setRole('youth'); toast('Đã chuyển sang vai trò Thanh niên', 'info'); }}>Tôi là thanh niên khởi nghiệp</PillButton>}
          >
            Chế độ Công khai chỉ để xem. Chuyển sang vai trò Thanh niên để khai báo hoặc cập nhật mô hình của bạn.
          </EmptyState>
        </div>
      </div>
    );
  }

  const mine = state.myRecordIds.map((id) => byId.get(id)).filter((e): e is NonNullable<typeof e> => !!e);
  const activeId = role === 'manager' ? managerPick : state.activeMyId ?? mine[0]?.record.id;
  const active = activeId ? byId.get(activeId) : undefined;

  const done = (id: string) => {
    setMode('home');
    if (role === 'manager') {
      setManagerPick(id);
      openRecord(id);
    } else dispatch({ type: 'setMyActive', id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-[calc(100dvh-52px)] bg-canvas">
      <div className="mx-auto max-w-[1180px] px-4 py-6 sm:px-6 sm:py-8">
        {mode !== 'home' ? (
          <SurveyWizard key={`${mode}-${activeId}`} mode={mode} target={mode === 'update' ? active : undefined} onDone={done} onCancel={() => setMode('home')} />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-[32px] font-bold tracking-tight sm:text-[40px]">{role === 'manager' ? 'Khai báo hộ thanh niên' : 'Hồ sơ của tôi'}</h1>
                <p className="mt-1 max-w-2xl text-[15px] text-ink-2">
                  {role === 'manager'
                    ? 'Cán bộ có thể nhập phiếu mới hoặc cập nhật hộ khi đi thực địa; mỗi lần lưu tạo một mốc lịch sử mới.'
                    : 'Cập nhật định kỳ giúp Đoàn – Hội biết bạn đang cần gì; dữ liệu cũ luôn được giữ lại thành lịch sử.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {active && (
                  <PillButton variant="secondary" icon={<RefreshCw className="size-4" />} onClick={() => setMode('update')}>
                    Cập nhật định kỳ
                  </PillButton>
                )}
                <PillButton icon={<Plus className="size-4" />} onClick={() => setMode('new')}>Khai báo mô hình mới</PillButton>
              </div>
            </div>

            {role === 'manager' ? (
              <div className="mt-5 max-w-md">
                <label className="mb-1.5 block text-[13px] text-ink-2" htmlFor="pick">Chọn hồ sơ để cập nhật hộ</label>
                <select id="pick" className="field" value={managerPick} onChange={(e) => setManagerPick(e.target.value)}>
                  {all.map((e) => <option key={e.record.id} value={e.record.id}>{e.data.modelName} ({e.data.ward})</option>)}
                </select>
              </div>
            ) : (
              mine.length > 1 && (
                <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Chọn mô hình của tôi">
                  {mine.map((e) => (
                    <button
                      key={e.record.id}
                      type="button"
                      role="tab"
                      aria-selected={e.record.id === activeId}
                      onClick={() => dispatch({ type: 'setMyActive', id: e.record.id })}
                      className={cx('flex items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-4 text-[14px] transition-colors', e.record.id === activeId ? 'border-brand bg-white font-medium shadow-tile' : 'border-transparent bg-black/[0.04] hover:bg-black/[0.07]')}
                    >
                      <SectorTile sector={e.data.sector} size={30} className="rounded-full" />
                      {e.data.modelName}
                    </button>
                  ))}
                </div>
              )
            )}

            {!active ? (
              <Card className="mt-6">
                <EmptyState icon={<ClipboardPen className="size-6" />} title="Bạn chưa có hồ sơ nào" action={<PillButton onClick={() => setMode('new')}>Bắt đầu khai báo</PillButton>}>
                  Phiếu có 3 bước, mất khoảng 2–3 phút. Bản nháp tự lưu nếu bạn tạm dừng giữa chừng.
                </EmptyState>
              </Card>
            ) : (
              <div className="mt-6 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
                <div className="min-w-0 space-y-5">
                  {active.record.verificationStatus === 'needs_revision' && (
                    <div className="flex gap-3 rounded-[22px] bg-amber-soft p-4 text-[#92400E] sm:p-5">
                      <TriangleExclamationPoint className="mt-0.5 size-5 shrink-0" />
                      <div>
                        <p className="font-semibold">Cán bộ yêu cầu bổ sung hồ sơ</p>
                        <p className="mt-0.5 text-[14.5px]">{active.record.verificationNote || 'Vui lòng cập nhật thêm thông tin.'}</p>
                        <PillButton size="sm" variant="dark" className="mt-3" onClick={() => setMode('update')}>Cập nhật bổ sung ngay</PillButton>
                      </div>
                    </div>
                  )}
                  {active.record.verificationStatus === 'pending' && (
                    <div className="flex gap-3 rounded-[22px] bg-brand-soft p-4 text-brand-deep sm:p-5">
                      <Clock className="mt-0.5 size-5 shrink-0" />
                      <p className="text-[14.5px]"><b>Đang chờ xác minh.</b> Hồ sơ sẽ hiện ở chế độ Công khai sau khi cán bộ Đoàn kiểm tra và cấp tích xanh.</p>
                    </div>
                  )}
                  {active.record.verificationStatus === 'verified' && (
                    <div className="flex gap-3 rounded-[22px] bg-green-soft p-4 text-[#14532D] sm:p-5">
                      <BadgeCheck className="mt-0.5 size-5 shrink-0" />
                      <p className="text-[14.5px]"><b>Đã xác minh.</b> {active.record.isPublicListed ? 'Mô hình đang được giới thiệu trên Bản đồ số công khai.' : 'Hồ sơ đang tạm ẩn khỏi chế độ Công khai.'}</p>
                    </div>
                  )}

                  <Card className="p-5 sm:p-6">
                    <div className="flex items-center gap-3">
                      <SectorTile sector={active.data.sector} size={48} />
                      <div className="min-w-0">
                        <p className="truncate text-[19px] font-semibold tracking-tight">{active.data.modelName}</p>
                        <p className="text-[13.5px] text-ink-2">{active.data.ward} • {active.record.snapshots.length} lần khai báo</p>
                      </div>
                      <PillButton size="sm" variant="ghost" className="ml-auto" onClick={() => openRecord(active.record.id)}>Xem hồ sơ</PillButton>
                    </div>
                    <div className="-mx-1">
                      <HealthCard e={active} />
                    </div>
                  </Card>

                  <Card className="p-5 sm:p-6">
                    <p className="text-[17px] font-semibold tracking-tight">Lịch sử cập nhật</p>
                    <HistoryTimelineTab e={active} />
                  </Card>

                  <Card className="p-5 sm:p-6">
                    <p className="text-[17px] font-semibold tracking-tight">Đoàn – Hội đã đồng hành</p>
                    <SupportLogTab e={active} />
                  </Card>
                </div>

                <div className="min-w-0 space-y-5">
                  <Card className="overflow-hidden">
                    <div className="px-5 pb-5 pt-5 text-white sm:px-6" style={{ background: 'var(--grad-brand)' }}>
                      <p className="text-[13px] text-white/80">Thẻ định danh kiểu Apple Wallet</p>
                      <p className="mt-1 text-[20px] font-bold leading-tight tracking-tight">In mã QR dán tại quầy, gian hàng hội chợ hoặc bao bì</p>
                      <PillButton size="sm" variant="secondary" className="mt-4 !border-0" icon={<QrCode className="size-4" />} onClick={() => setQr(true)}>Tạo thẻ QR</PillButton>
                    </div>
                  </Card>
                  <div className="-mt-5">
                    <EcosystemMatches e={active} title="Gợi ý đối tác cho bạn" />
                  </div>
                  <Card className="p-5 sm:p-6">
                    <p className="text-[17px] font-semibold tracking-tight">Ước tính nhanh vốn vay NHCSXH</p>
                    <p className="mb-5 text-[13px] text-ink-2">Thử các mức vay, kỳ hạn để lên kế hoạch trả nợ.</p>
                    <LoanCalculator initialAmount={active.data.nhcsxhLoan.amount} compact />
                  </Card>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {active && <QrPassModal e={active} open={qr} onClose={() => setQr(false)} />}
    </div>
  );
}
