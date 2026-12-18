import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_FILTERS } from '../data/constants';
import { readState, writeState } from '../services/storage';
import { DEMO_MY_RECORD_IDS, createSeedData } from '../data/seedData';
import type {
  EnrichedRecord,
  FilterState,
  LatLng,
  RoleMode,
  StartupRecord,
  StartupSnapshot,
  SupportLogEntry,
  SupportOutcome,
  VerificationStatus,
  ViewKey,
} from '../types/startup';
import { applyFilters, canSeeSensitive, enrichRecord, isVisibleForRole } from '../utils/analytics';

/* ===== Trạng thái lưu bền ===== */
interface PersistedState {
  version: 2;
  records: StartupRecord[];
  role: RoleMode;
  routeIds: string[];
  myRecordIds: string[];
  activeMyId: string | null;
  officerName: string;
}

type Action =
  | { type: 'setRole'; role: RoleMode }
  | { type: 'addRecord'; record: StartupRecord; mine: boolean }
  | { type: 'addSnapshot'; id: string; snapshot: StartupSnapshot }
  | { type: 'addSupportLog'; id: string; log: SupportLogEntry }
  | { type: 'setLogOutcome'; id: string; logId: string; outcome: SupportOutcome }
  | { type: 'setVerification'; id: string; status: VerificationStatus; note?: string }
  | { type: 'setPublicListed'; id: string; value: boolean }
  | { type: 'togglePriority'; id: string }
  | { type: 'replaceAll'; records: StartupRecord[]; myRecordIds: string[] }
  | { type: 'setRoute'; ids: string[] }
  | { type: 'setMyActive'; id: string }
  | { type: 'setOfficer'; name: string };

const mapRecord = (s: PersistedState, id: string, f: (r: StartupRecord) => StartupRecord): PersistedState => ({
  ...s,
  records: s.records.map((r) => (r.id === id ? f(r) : r)),
});

function reducer(s: PersistedState, a: Action): PersistedState {
  switch (a.type) {
    case 'setRole':
      return { ...s, role: a.role };
    case 'addRecord':
      return {
        ...s,
        records: [...s.records, a.record],
        myRecordIds: a.mine ? [...s.myRecordIds, a.record.id] : s.myRecordIds,
        activeMyId: a.mine ? a.record.id : s.activeMyId,
      };
    case 'addSnapshot':
      // cập nhật định kỳ: thêm bản mới, giữ nguyên lịch sử; hồ sơ cần bổ sung quay về chờ duyệt
      return mapRecord(s, a.id, (r) => ({
        ...r,
        snapshots: [...r.snapshots, a.snapshot],
        verificationStatus: r.verificationStatus === 'needs_revision' && a.snapshot.updatedBy === 'youth' ? 'pending' : r.verificationStatus,
      }));
    case 'addSupportLog':
      return mapRecord(s, a.id, (r) => ({ ...r, supportLogs: [...r.supportLogs, a.log] }));
    case 'setLogOutcome':
      return mapRecord(s, a.id, (r) => ({ ...r, supportLogs: r.supportLogs.map((l) => (l.logId === a.logId ? { ...l, outcome: a.outcome } : l)) }));
    case 'setVerification':
      return mapRecord(s, a.id, (r) => ({
        ...r,
        verificationStatus: a.status,
        verificationNote: a.note,
        isPublicListed: a.status === 'verified' ? true : a.status === 'needs_revision' ? false : r.isPublicListed,
      }));
    case 'setPublicListed':
      return mapRecord(s, a.id, (r) => ({ ...r, isPublicListed: a.value }));
    case 'togglePriority':
      return mapRecord(s, a.id, (r) => ({ ...r, isFlaggedPriority: !r.isFlaggedPriority }));
    case 'replaceAll': {
      const ids = new Set(a.records.map((r) => r.id));
      const mine = a.myRecordIds.filter((id) => ids.has(id));
      return { ...s, records: a.records, myRecordIds: mine, activeMyId: mine[0] ?? null, routeIds: s.routeIds.filter((id) => ids.has(id)) };
    }
    case 'setRoute':
      return { ...s, routeIds: a.ids };
    case 'setMyActive':
      return { ...s, activeMyId: a.id };
    case 'setOfficer':
      return { ...s, officerName: a.name };
  }
}

const freshState = (): PersistedState => ({
  version: 2,
  records: createSeedData(),
  role: 'manager',
  routeIds: [],
  myRecordIds: DEMO_MY_RECORD_IDS,
  activeMyId: DEMO_MY_RECORD_IDS[0],
  officerName: 'Cán bộ Thành đoàn',
});

/** Kiểm tra sơ bộ cấu trúc hồ sơ khi đọc từ máy hoặc nhập JSON. */
export function looksLikeRecords(x: unknown): x is StartupRecord[] {
  return (
    Array.isArray(x) &&
    x.every(
      (r) =>
        r && typeof r.id === 'string' && Array.isArray(r.snapshots) && r.snapshots.length > 0 &&
        Array.isArray(r.supportLogs) && r.snapshots.every((s: StartupSnapshot) => s?.data?.coordinates && typeof s.data.modelName === 'string'),
    )
  );
}

function loadState(): PersistedState {
  const saved = readState<PersistedState>();
  if (saved?.version === 2 && looksLikeRecords(saved.records)) return { ...freshState(), ...saved };
  return freshState(); // chưa có hoặc dữ liệu hỏng → dùng dữ liệu mẫu
}

/* ===== Điều hướng theo hash để nút Back và F5 giữ đúng màn hình ===== */
const VIEW_HASH: Record<ViewKey, string> = { overview: '', map: '#ban-do', stats: '#thong-ke', ops: '#dieu-hanh', portal: '#khai-bao' };
const viewFromHash = (): ViewKey => (Object.entries(VIEW_HASH).find(([, h]) => h && h === location.hash)?.[0] as ViewKey) ?? 'overview';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';
export interface Toast { id: number; message: string; tone: ToastTone }
export type DrawerTab = 'profile' | 'history' | 'support';

interface BeforeInstallPromptEvent extends Event { prompt: () => Promise<void> }

interface Ctx {
  // dữ liệu
  state: PersistedState;
  all: EnrichedRecord[];
  visible: EnrichedRecord[];
  filtered: EnrichedRecord[];
  byId: Map<string, EnrichedRecord>;
  role: RoleMode;
  canSee: (e: EnrichedRecord) => boolean;
  isMine: (id: string) => boolean;
  // điều hướng & giao diện
  view: ViewKey;
  setView: (v: ViewKey) => void;
  filters: FilterState;
  setFilters: (patch: Partial<FilterState>) => void;
  resetFilters: () => void;
  drawer: { id: string; tab: DrawerTab } | null;
  openRecord: (id: string, tab?: DrawerTab) => void;
  closeDrawer: () => void;
  mapFocus: { id: string; nonce: number } | null;
  showOnMap: (id: string) => void;
  myLocation: LatLng | null;
  setMyLocation: (p: LatLng | null) => void;
  toasts: Toast[];
  toast: (message: string, tone?: ToastTone) => void;
  keynote: boolean;
  setKeynote: (on: boolean) => void;
  online: boolean;
  canInstall: boolean;
  promptInstall: () => void;
  // thao tác dữ liệu
  dispatch: React.Dispatch<Action>;
  setRole: (r: RoleMode) => void;
  addToRoute: (ids: string[]) => void;
  removeFromRoute: (id: string) => void;
  resetDemo: () => void;
}

const StartupContext = createContext<Ctx | null>(null);
export const MAX_ROUTE = 6;

export function StartupProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const [view, setViewState] = useState<ViewKey>(viewFromHash);
  const [filters, setFilterState] = useState<FilterState>(DEFAULT_FILTERS);
  const [drawer, setDrawer] = useState<Ctx['drawer']>(null);
  const [mapFocus, setMapFocus] = useState<Ctx['mapFocus']>(null);
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [keynote, setKeynote] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const installEvt = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(false);

  const toast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  // Lưu bền vào localStorage
  const quotaWarned = useRef(false);
  useEffect(() => {
    if (!writeState(state) && !quotaWarned.current) {
      quotaWarned.current = true;
      toast('Bộ nhớ trình duyệt đã đầy. Hãy bớt ảnh hoặc xuất JSON sao lưu.', 'error');
    }
  }, [state, toast]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    const pop = () => setViewState(viewFromHash());
    const install = (e: Event) => {
      e.preventDefault();
      installEvt.current = e as BeforeInstallPromptEvent;
      setCanInstall(true);
    };
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    window.addEventListener('popstate', pop);
    window.addEventListener('beforeinstallprompt', install);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      window.removeEventListener('popstate', pop);
      window.removeEventListener('beforeinstallprompt', install);
    };
  }, []);

  const setView = useCallback((v: ViewKey) => {
    setViewState(v);
    const target = VIEW_HASH[v] || location.pathname + location.search;
    if ((VIEW_HASH[v] || '') !== location.hash) history.pushState(null, '', target);
    window.scrollTo({ top: 0 });
  }, []);

  // mốc "hôm nay" tính lại mỗi khi dữ liệu đổi (để số ngày chưa cập nhật luôn đúng)
  const now = useMemo(() => new Date(), [state.records]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = useMemo(() => state.records.map((r) => enrichRecord(r, now)), [state.records, now]);
  const visible = useMemo(() => all.filter((e) => isVisibleForRole(e, state.role, state.myRecordIds)), [all, state.role, state.myRecordIds]);
  const filtered = useMemo(() => applyFilters(visible, filters, myLocation), [visible, filters, myLocation]);
  const byId = useMemo(() => new Map(all.map((e) => [e.record.id, e])), [all]);

  const value: Ctx = {
    state,
    all,
    visible,
    filtered,
    byId,
    role: state.role,
    canSee: (e) => canSeeSensitive(e, state.role, state.myRecordIds),
    isMine: (id) => state.myRecordIds.includes(id),
    view,
    setView,
    filters,
    setFilters: (patch) => setFilterState((f) => ({ ...f, ...patch })),
    resetFilters: () => setFilterState((f) => ({ ...DEFAULT_FILTERS, nearMeRadiusKm: f.nearMeRadiusKm })),
    drawer,
    openRecord: (id, tab = 'profile') => setDrawer({ id, tab }),
    closeDrawer: () => setDrawer(null),
    mapFocus,
    showOnMap: (id) => {
      setDrawer(null);
      setView('map');
      setMapFocus({ id, nonce: Date.now() });
    },
    myLocation,
    setMyLocation,
    toasts,
    toast,
    keynote,
    setKeynote,
    online,
    canInstall,
    promptInstall: () => {
      installEvt.current?.prompt();
      installEvt.current = null;
      setCanInstall(false);
    },
    dispatch,
    setRole: (role) => {
      dispatch({ type: 'setRole', role });
      if (role !== 'manager') setFilterState((f) => ({ ...f, loanStatus: 'all', healthLevel: 'all', verificationStatus: 'all', onlyPriority: false, onlyStale90Days: false, difficultyTag: 'all', supportNeedTag: 'all' }));
    },
    addToRoute: (ids) => {
      const next = [...new Set([...state.routeIds, ...ids])];
      if (next.length > MAX_ROUTE) {
        toast(`Lộ trình tối đa ${MAX_ROUTE} điểm. Hãy bớt điểm trước khi thêm.`, 'warning');
        return;
      }
      const added = next.length - state.routeIds.length;
      dispatch({ type: 'setRoute', ids: next });
      toast(added ? `Đã thêm ${added} điểm vào lộ trình (${next.length}/${MAX_ROUTE})` : 'Điểm này đã có trong lộ trình', added ? 'success' : 'info');
    },
    removeFromRoute: (id) => dispatch({ type: 'setRoute', ids: state.routeIds.filter((x) => x !== id) }),
    resetDemo: () => {
      dispatch({ type: 'replaceAll', records: createSeedData(), myRecordIds: DEMO_MY_RECORD_IDS });
      setFilterState(DEFAULT_FILTERS);
      setDrawer(null);
    },
  };

  return <StartupContext.Provider value={value}>{children}</StartupContext.Provider>;
}

export function useStartup() {
  const ctx = useContext(StartupContext);
  if (!ctx) throw new Error('useStartup phải nằm trong StartupProvider');
  return ctx;
}
