import { MotionConfig } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { DashboardView } from './components/dashboard/DashboardView';
import { StartupDetailDrawer } from './components/drawer/StartupDetailDrawer';
import { YouthPortalView } from './components/form/YouthPortalView';
import { OverviewPage } from './components/landing/OverviewPage';
import { DynamicToast } from './components/layout/DynamicToast';
import { KeynoteOverlay } from './components/layout/KeynoteOverlay';
import { MobileBottomBar, Navbar } from './components/layout/Navbar';
import { OperationsView } from './components/management/OperationsView';
import { StartupMapView } from './components/map/StartupMapView';
import { useStartup } from './context/StartupContext';

export default function App() {
  const { view, setRole, openRecord, showOnMap, byId, toast } = useStartup();
  const handled = useRef(false);

  // Liên kết sâu từ mã QR: ?startup=<id>&mode=public
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const p = new URLSearchParams(location.search);
    const id = p.get('startup');
    if (p.get('mode') === 'public') setRole('public');
    if (id) {
      const e = byId.get(id);
      if (!e) toast('Không tìm thấy hồ sơ trong dữ liệu trên máy này', 'warning');
      else {
        const publicOk = e.record.verificationStatus === 'verified' && e.record.isPublicListed;
        if (p.get('mode') === 'public' && !publicOk) toast('Hồ sơ này chưa được công khai', 'warning');
        else {
          showOnMap(id);
          setTimeout(() => openRecord(id), 700);
        }
      }
      history.replaceState(null, '', location.pathname + (id ? '#ban-do' : location.hash));
    }
  }, [byId, openRecord, setRole, showOnMap, toast]);

  return (
    <MotionConfig reducedMotion="user">
      <Navbar />
      <main className={view === 'map' ? '' : 'pb-28 md:pb-0'}>
        {view === 'overview' && <OverviewPage />}
        {view === 'map' && <StartupMapView />}
        {view === 'stats' && <DashboardView />}
        {view === 'ops' && <OperationsView />}
        {view === 'portal' && <YouthPortalView />}
      </main>
      <MobileBottomBar />
      <StartupDetailDrawer />
      <KeynoteOverlay />
      <DynamicToast />
    </MotionConfig>
  );
}
