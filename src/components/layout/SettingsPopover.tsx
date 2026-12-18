import { AnimatePresence, motion } from 'framer-motion';
import { Download, FileBraces, Presentation, RotateCcw, Smartphone, Upload, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { looksLikeRecords, useStartup } from '../../context/StartupContext';
import { downloadBlob } from '../../utils/csvExport';
import { todayStamp } from '../../utils/format';
import { Modal, PillButton, SPRING, cx } from '../ui/primitives';

export function SettingsPopover({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, online, setKeynote, resetDemo, dispatch, toast, canInstall, promptInstall } = useStartup();
  const box = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<typeof state.records | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!box.current?.contains(t) && !t.closest('[aria-label="Cài đặt"]')) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const exportJson = () => {
    downloadBlob(JSON.stringify({ app: 'ban-do-thanh-nien-khoi-nghiep', exportedAt: new Date().toISOString(), records: state.records }, null, 2), `sao-luu-khoi-nghiep-${todayStamp()}.json`, 'application/json');
    toast('Đã xuất tệp JSON sao lưu');
  };

  const onFile = async (f?: File) => {
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      const records = Array.isArray(parsed) ? parsed : parsed?.records;
      if (!looksLikeRecords(records)) throw new Error('bad');
      setPendingImport(records);
    } catch {
      toast('Tệp không đúng định dạng sao lưu của Bản đồ số', 'error');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const row = 'flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left text-[14.5px] transition-colors hover:bg-black/[0.04]';

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={box}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={SPRING}
            className="glass absolute right-0 top-[calc(100%+10px)] z-[60] w-[300px] origin-top-right rounded-[22px] p-2 shadow-lift"
            role="dialog"
            aria-label="Cài đặt"
          >
            <div className="mb-1 flex items-center justify-between gap-2 px-3 pt-2 pb-1">
              <span className={cx('inline-flex items-center gap-1.5 text-[13px] font-medium', online ? 'text-[#15803D]' : 'text-[#B45309]')}>
                {online ? <Wifi className="size-4" /> : <WifiOff className="size-4" />}
                {online ? 'Đang trực tuyến' : 'Ngoại tuyến, dữ liệu vẫn lưu trên máy'}
              </span>
              <span className="rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">Dữ liệu minh họa</span>
            </div>
            <button type="button" className={row} onClick={() => { setKeynote(true); onClose(); }}>
              <Presentation className="size-[18px] text-brand" /> Chế độ Trình chiếu
            </button>
            <button type="button" className={row} onClick={exportJson}>
              <Download className="size-[18px] text-brand" /> Xuất JSON sao lưu
            </button>
            <button type="button" className={row} onClick={() => fileRef.current?.click()}>
              <Upload className="size-[18px] text-brand" /> Nhập JSON sao lưu
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            <button type="button" className={row} onClick={() => setConfirmReset(true)}>
              <RotateCcw className="size-[18px] text-[#B45309]" /> Khôi phục dữ liệu mẫu
            </button>
            <div className="mx-3 my-1.5 h-px bg-hair" />
            <label className="block px-3 py-1.5">
              <span className="mb-1 block text-[12px] text-ink-3">Tên cán bộ ghi nhật ký đồng hành</span>
              <input className="field !py-2 !text-[14px]" value={state.officerName} onChange={(e) => dispatch({ type: 'setOfficer', name: e.target.value })} />
            </label>
            <div className="mx-1 mt-1 rounded-[16px] bg-canvas px-3 py-2.5 text-[12.5px] leading-snug text-ink-2">
              <p className="mb-1 flex items-center gap-1.5 font-medium text-ink">
                <Smartphone className="size-4" /> Cài như ứng dụng di động
              </p>
              {canInstall ? (
                <PillButton size="sm" className="mt-1" onClick={promptInstall}>Cài đặt ngay</PillButton>
              ) : (
                <p>iPhone: bấm Chia sẻ rồi chọn “Thêm vào MH chính”. Android: mở menu trình duyệt, chọn “Cài đặt ứng dụng”.</p>
              )}
            </div>
            <p className="px-3 pb-1 pt-2 text-[11.5px] leading-snug text-ink-3">
              <FileBraces className="mr-1 inline size-3.5 align-[-2px]" />
              Dữ liệu lưu trong trình duyệt của máy này. Hãy xuất JSON định kỳ để không mất khi xóa bộ nhớ.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Khôi phục dữ liệu mẫu?">
        <div className="px-6 pb-6 pt-4 text-[15px] text-ink-2">
          <p>Toàn bộ hồ sơ hiện có trên máy này sẽ được thay bằng 18 hồ sơ minh họa. Thao tác không hoàn tác được; nên xuất JSON sao lưu trước.</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <PillButton variant="secondary" onClick={exportJson}>Xuất JSON trước</PillButton>
            <PillButton
              variant="danger"
              onClick={() => {
                resetDemo();
                setConfirmReset(false);
                onClose();
                toast('Đã khôi phục 18 hồ sơ minh họa');
              }}
            >
              Khôi phục
            </PillButton>
          </div>
        </div>
      </Modal>

      <Modal open={!!pendingImport} onClose={() => setPendingImport(null)} title="Nhập dữ liệu sao lưu?">
        <div className="px-6 pb-6 pt-4 text-[15px] text-ink-2">
          <p>Tệp có <b className="tnum text-ink">{pendingImport?.length ?? 0}</b> hồ sơ. Dữ liệu hiện tại trên máy sẽ được thay thế.</p>
          <div className="mt-5 flex justify-end gap-2">
            <PillButton variant="secondary" onClick={() => setPendingImport(null)}>Hủy</PillButton>
            <PillButton
              onClick={() => {
                if (pendingImport) dispatch({ type: 'replaceAll', records: pendingImport, myRecordIds: state.myRecordIds });
                toast(`Đã nhập ${pendingImport?.length ?? 0} hồ sơ`);
                setPendingImport(null);
                onClose();
              }}
            >
              Nhập dữ liệu
            </PillButton>
          </div>
        </div>
      </Modal>
    </>
  );
}
