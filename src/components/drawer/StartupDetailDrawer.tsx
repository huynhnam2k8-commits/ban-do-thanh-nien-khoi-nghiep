import { AnimatePresence, motion } from 'framer-motion';
import { Flag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStartup, type DrawerTab } from '../../context/StartupContext';
import { SECTOR_COLORS, VERIFICATION_LABELS } from '../../data/constants';
import { SectorTile } from '../ui/brand';
import { useIsMobile } from '../ui/hooks';
import { Badge, HealthBadge, SPRING, SegmentedControl, VerifiedMark } from '../ui/primitives';
import { HistoryTimelineTab } from './HistoryTimelineTab';
import { ProfileTab } from './ProfileTab';
import { SupportLogTab } from './SupportLogTab';

export function StartupDetailDrawer() {
  const { drawer, closeDrawer, byId, canSee, role, dispatch, toast } = useStartup();
  const e = drawer ? byId.get(drawer.id) : undefined;
  const [tab, setTab] = useState<DrawerTab>('profile');
  const isMobile = useIsMobile();

  useEffect(() => {
    if (drawer) setTab(drawer.tab);
  }, [drawer]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer, closeDrawer]);

  const full = e ? canSee(e) : false;
  const activeTab: DrawerTab = full ? tab : 'profile';

  return (
    <AnimatePresence>
      {e && (
        <motion.div key="drawer" className="no-print fixed inset-0 z-[70]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/25" onClick={closeDrawer} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`Hồ sơ ${e.data.modelName}`}
            initial={isMobile ? { y: '100%' } : { x: '100%' }}
            animate={{ x: 0, y: 0 }}
            exit={isMobile ? { y: '100%' } : { x: '100%' }}
            transition={SPRING}
            className={
              isMobile
                ? 'absolute inset-x-0 bottom-0 flex max-h-[94dvh] flex-col overflow-hidden rounded-t-[28px] bg-canvas shadow-lift'
                : 'absolute bottom-0 right-0 top-0 flex w-[min(560px,100vw)] flex-col overflow-hidden rounded-l-[28px] bg-canvas shadow-lift'
            }
          >
            <header className="relative shrink-0 px-5 pb-3 pt-4" style={{ background: `linear-gradient(180deg, ${SECTOR_COLORS[e.data.sector]}1f, transparent)` }}>
              {isMobile && <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/15" />}
              <div className="flex items-start gap-3.5">
                <SectorTile sector={e.data.sector} size={52} className="bg-white shadow-tile" />
                <div className="min-w-0 flex-1 pt-0.5">
                  <h2 className="flex items-center gap-1.5 text-[21px] font-bold leading-tight tracking-tight">
                    <span>{e.data.modelName}</span>
                    {e.record.verificationStatus === 'verified' && <VerifiedMark />}
                  </h2>
                  <p className="mt-0.5 text-[14px] text-ink-2">
                    {e.data.fullName}
                    {e.data.position && `, ${e.data.position}`} • {e.data.ward}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {full && <HealthBadge score={e.health.score} level={e.health.level} />}
                    {role === 'manager' && (
                      <Badge tone={e.record.verificationStatus === 'verified' ? 'blue' : e.record.verificationStatus === 'pending' ? 'amber' : 'coral'}>
                        {VERIFICATION_LABELS[e.record.verificationStatus]}
                      </Badge>
                    )}
                    {role === 'manager' && e.record.isFlaggedPriority && <Badge tone="coral" icon={<Flag className="size-3" />}>Ưu tiên</Badge>}
                    {e.record.isDemoData && <Badge tone="neutral">Dữ liệu minh họa</Badge>}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  {role === 'manager' && (
                    <button
                      type="button"
                      aria-label={e.record.isFlaggedPriority ? 'Bỏ đánh dấu ưu tiên' : 'Đánh dấu ưu tiên'}
                      title={e.record.isFlaggedPriority ? 'Bỏ đánh dấu ưu tiên' : 'Đánh dấu ưu tiên'}
                      onClick={() => {
                        dispatch({ type: 'togglePriority', id: e.record.id });
                        toast(e.record.isFlaggedPriority ? 'Đã bỏ đánh dấu ưu tiên' : 'Đã đánh dấu ưu tiên theo dõi');
                      }}
                      className={`grid size-9 place-items-center rounded-full ${e.record.isFlaggedPriority ? 'bg-coral-soft text-coral' : 'bg-white/80 text-ink-2 hover:bg-white'}`}
                    >
                      <Flag className="size-4" />
                    </button>
                  )}
                  <button type="button" aria-label="Đóng hồ sơ" onClick={closeDrawer} className="grid size-9 place-items-center rounded-full bg-white/80 hover:bg-white">
                    <X className="size-4" />
                  </button>
                </div>
              </div>
              {full && (
                <div className="mt-4">
                  <SegmentedControl<DrawerTab>
                    ariaLabel="Mục hồ sơ"
                    full
                    value={activeTab}
                    onChange={setTab}
                    options={[
                      { value: 'profile', label: 'Hồ sơ đầy đủ' },
                      { value: 'history', label: `Lịch sử (${e.record.snapshots.length})` },
                      { value: 'support', label: `Đồng hành (${e.record.supportLogs.length})` },
                    ]}
                  />
                </div>
              )}
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-10 pt-2 sm:px-5">
              {activeTab === 'profile' && <ProfileTab e={e} />}
              {activeTab === 'history' && <HistoryTimelineTab e={e} />}
              {activeTab === 'support' && <SupportLogTab e={e} />}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
