import { AnimatePresence, motion } from 'framer-motion';
import { Calculator, Camera, ChevronLeft, ChevronRight, CircleCheck, Trash, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStartup } from '../../context/StartupContext';
import {
  ACTIVITY_COLORS,
  ACTIVITY_LABELS,
  ACTIVITY_STATUSES,
  ADVANTAGE_TAGS,
  CERTIFICATIONS,
  DIFFICULTY_TAGS,
  DRAFT_KEY,
  ECOSYSTEM_TAGS,
  INVESTMENT_BANDS,
  INVESTMENT_QUICK,
  LEGAL_FORMS,
  LOAN_LABELS,
  LOAN_STATUSES,
  OTHER_FUNDING,
  POSITION_CHIPS,
  REVENUE_BANDS,
  SALES_CHANNELS,
  SECTORS,
  SECTOR_COLORS,
  SUPPORT_NEED_TAGS,
  UNION_STATUSES,
  investmentBandOf,
} from '../../data/constants';
import type { ActivityStatus, EnrichedRecord, LatLng, LoanStatus, StartupRecord, StartupSector, StartupSnapshotData } from '../../types/startup';
import { ageGroup, calcAge, formatMoneyInput, formatMoneyShort, isValidVNPhone, parseMoneyInput, uid } from '../../utils/format';
import { resizeImageFile } from '../../utils/imageResize';
import { Chip, ChipGroup, FieldLabel, PillButton, SPRING, SegmentedControl, cx } from '../ui/primitives';
import { WardCombobox } from '../ui/WardCombobox';
import { LoanCalculatorModal } from './LoanCalculator';
import { MiniMapPicker } from './MiniMapPicker';

type FormData = Omit<StartupSnapshotData, 'coordinates' | 'sector' | 'activityStatus'> & {
  coordinates: LatLng | null;
  sector: StartupSector | '';
  activityStatus: ActivityStatus | '';
};
interface Draft { mode: 'new' | 'update'; targetId?: string; step: number; data: FormData; note: string; savedAt: string }
type Errors = Partial<Record<string, string>>;

const EMPTY: FormData = {
  fullName: '', phone: '', dob: '', unionStatus: '', position: '', ward: '', address: '', coordinates: null,
  modelName: '', sector: '', products: '', legalForm: '', certifications: [], activityStatus: '', investmentAmount: 0,
  monthlyRevenueBand: '', totalEmployees: undefined, youthEmployees: undefined, salesChannels: [], ecosystemNeeds: [], ecosystemOffers: [],
  nhcsxhLoan: { status: 'none' }, otherFundingSources: [], advantageTags: [], advantagesDetail: '', difficultyTags: [], difficultiesDetail: '',
  supportNeeds: [], recommendations: '', mediaUrls: [], socialLinks: {},
};

const STEPS = ['Định danh & Vị trí', 'Mô hình & Hiệu quả', 'Vốn vay & Đề xuất'];

function validate(step: number, d: FormData): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (d.fullName.trim().split(/\s+/).length < 2) e.fullName = 'Nhập đầy đủ họ và tên';
    if (!isValidVNPhone(d.phone)) e.phone = 'Số di động Việt Nam gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09';
    const age = calcAge(d.dob);
    if (!d.dob || age === null) e.dob = 'Chọn ngày sinh';
    else if (age < 15 || age > 60) e.dob = 'Ngày sinh chưa hợp lệ';
    if (!d.ward) e.ward = 'Chọn xã/phường';
    if (d.address.trim().length < 5) e.address = 'Nhập địa chỉ cơ sở (ấp/khu vực, đường)';
    if (!d.coordinates) e.coordinates = 'Ghim vị trí cơ sở trên bản đồ';
  }
  if (step === 1) {
    if (d.modelName.trim().length < 3) e.modelName = 'Nhập tên mô hình';
    if (!d.sector) e.sector = 'Chọn lĩnh vực';
    if (d.products.trim().length < 3) e.products = 'Mô tả sản phẩm/dịch vụ chủ lực';
    if (!d.activityStatus) e.activityStatus = 'Chọn trạng thái hoạt động';
    if (!(d.investmentAmount > 0)) e.investmentAmount = 'Nhập quy mô đầu tư';
    if ((d.youthEmployees ?? 0) > (d.totalEmployees ?? 0)) e.youthEmployees = 'Lao động thanh niên không vượt tổng lao động';
  }
  if (step === 2) {
    if (d.nhcsxhLoan.status !== 'none' && !(d.nhcsxhLoan.amount && d.nhcsxhLoan.amount > 0)) e.loanAmount = 'Nhập số tiền vay';
    if (!d.advantageTags.length && d.advantagesDetail.trim().length < 3) e.advantages = 'Chọn ít nhất một thuận lợi hoặc tự ghi';
    if (!d.difficultyTags.length && d.difficultiesDetail.trim().length < 3) e.difficulties = 'Chọn ít nhất một khó khăn hoặc tự ghi';
  }
  return e;
}

function Field({ label, required, hint, error, children, id, tag }: { label: string; required?: boolean; hint?: string; error?: string; children: ReactNode; id?: string; tag?: string }) {
  return (
    <div data-error={error ? 'true' : undefined}>
      <FieldLabel htmlFor={id} required={required} hint={hint ?? tag}>{label}</FieldLabel>
      {children}
      {error && <p className="mt-1 text-[12.5px] text-coral" role="alert">{error}</p>}
    </div>
  );
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="space-y-4 rounded-[24px] bg-white p-5 shadow-tile sm:p-6">
    <legend className="sr-only">{title}</legend>
    <p className="text-[17px] font-semibold tracking-tight">{title}</p>
    {children}
  </fieldset>
);

export function SurveyWizard({ mode, target, onDone, onCancel }: { mode: 'new' | 'update'; target?: EnrichedRecord; onDone: (id: string) => void; onCancel: () => void }) {
  const { role, dispatch, toast } = useStartup();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [data, setData] = useState<FormData>(() => (mode === 'update' && target ? { ...EMPTY, ...target.data } : EMPTY));
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [restored, setRestored] = useState<string | null>(null);
  const [loanCalc, setLoanCalc] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Khôi phục bản nháp đúng ngữ cảnh (khai mới / cập nhật đúng hồ sơ)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Draft;
      if (d.mode === mode && (mode === 'new' || d.targetId === target?.record.id)) {
        setData({ ...EMPTY, ...d.data });
        setNote(d.note ?? '');
        setStep(Math.min(2, Math.max(0, d.step)));
        setRestored(d.savedAt);
      }
    } catch {
      /* bỏ qua nháp hỏng */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tự lưu nháp sau mỗi thay đổi
  useEffect(() => {
    const t = setTimeout(() => {
      const draft: Draft = { mode, targetId: target?.record.id, step, data, note, savedAt: new Date().toISOString() };
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        setSavedAt(draft.savedAt);
      } catch {
        /* đầy bộ nhớ: bỏ qua nháp, không chặn người dùng */
      }
    }, 500);
    return () => clearTimeout(t);
  }, [data, note, step, mode, target]);

  const set = <K extends keyof FormData>(k: K, v: FormData[K]) => {
    setData((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const setLoan = (patch: Partial<FormData['nhcsxhLoan']>) => {
    setData((d) => ({ ...d, nhcsxhLoan: { ...d.nhcsxhLoan, ...patch } }));
    setErrors((e) => ({ ...e, loanAmount: undefined }));
  };

  const go = (next: number) => {
    if (next > step) {
      const errs = validate(step, data);
      setErrors(errs);
      if (Object.keys(errs).length) {
        toast('Còn mục bắt buộc chưa điền, xem các ô viền đỏ', 'warning');
        setTimeout(() => document.querySelector('[data-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
        return;
      }
    }
    setDir(next > step ? 1 : -1);
    setStep(next);
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = () => {
    for (const s of [0, 1, 2]) {
      const errs = validate(s, data);
      if (Object.keys(errs).length) {
        setErrors(errs);
        setStep(s);
        toast('Còn mục bắt buộc chưa điền', 'warning');
        return;
      }
    }
    const clean: StartupSnapshotData = {
      ...data,
      coordinates: data.coordinates!,
      sector: data.sector as StartupSector,
      activityStatus: data.activityStatus as ActivityStatus,
      fullName: data.fullName.trim(),
      modelName: data.modelName.trim(),
      nhcsxhLoan: data.nhcsxhLoan.status === 'none' ? { status: 'none' } : data.nhcsxhLoan,
    };
    const now = new Date().toISOString();
    const by = role === 'manager' ? 'manager' : 'youth';
    let id: string;
    if (mode === 'new') {
      id = uid('ct');
      const record: StartupRecord = {
        id,
        createdAt: now,
        verificationStatus: 'pending',
        isPublicListed: false,
        snapshots: [{ snapshotId: `${id}-s1`, version: 1, recordedAt: now, updateNote: note.trim() || 'Khai báo lần đầu', updatedBy: by, data: clean }],
        supportLogs: [],
      };
      dispatch({ type: 'addRecord', record, mine: role === 'youth' });
      toast('Đã gửi hồ sơ. Cán bộ sẽ xác minh trước khi hiện công khai.');
    } else {
      id = target!.record.id;
      const version = target!.record.snapshots.length + 1;
      dispatch({ type: 'addSnapshot', id, snapshot: { snapshotId: `${id}-s${version}-${Date.now().toString(36)}`, version, recordedAt: now, updateNote: note.trim() || 'Cập nhật định kỳ', updatedBy: by, data: clean } });
      toast(`Đã lưu cập nhật lần ${version}. Lịch sử cũ vẫn được giữ nguyên.`);
    }
    localStorage.removeItem(DRAFT_KEY);
    onDone(id);
  };

  const addImages = async (files: FileList | null) => {
    if (!files) return;
    const room = 3 - (data.mediaUrls?.length ?? 0);
    const picked = [...files].slice(0, room);
    if (files.length > room) toast('Tối đa 3 ảnh cho mỗi hồ sơ', 'info');
    try {
      const urls = await Promise.all(picked.map((f) => resizeImageFile(f)));
      set('mediaUrls', [...(data.mediaUrls ?? []), ...urls]);
    } catch (err) {
      toast((err as Error).message, 'error');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const age = calcAge(data.dob);
  const band = data.investmentAmount > 0 ? INVESTMENT_BANDS.find((b) => b.key === investmentBandOf(data.investmentAmount))!.label : null;

  return (
    <div ref={top} className="scroll-mt-16">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[26px] font-bold tracking-tight sm:text-[32px]">{mode === 'new' ? 'Khai báo mô hình mới' : `Cập nhật định kỳ: ${target?.data.modelName}`}</h2>
          <p className="text-[14px] text-ink-2">Mục có dấu <span className="text-coral">*</span> là bắt buộc. Mất khoảng 2–3 phút trên điện thoại.</p>
        </div>
        <button type="button" onClick={onCancel} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 text-[14px] hover:bg-black/10">
          <X className="size-4" /> Đóng phiếu
        </button>
      </div>

      {restored && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[16px] bg-brand-soft px-4 py-2.5 text-[14px] text-brand-deep">
          <span>Đã mở lại bản nháp lưu lúc {new Date(restored).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}.</span>
          <button
            type="button"
            className="font-medium underline-offset-2 hover:underline"
            onClick={() => {
              localStorage.removeItem(DRAFT_KEY);
              setData(mode === 'update' && target ? { ...EMPTY, ...target.data } : EMPTY);
              setNote('');
              setStep(0);
              setRestored(null);
            }}
          >
            Bỏ nháp, làm lại
          </button>
        </div>
      )}

      <ol className="mt-5 grid grid-cols-3 gap-2" aria-label="Các bước khai báo">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => i < step && go(i)} className="w-full text-left" aria-current={i === step ? 'step' : undefined} disabled={i > step}>
              <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.07]">
                <motion.div className="h-full rounded-full bg-brand" initial={false} animate={{ width: i <= step ? '100%' : '0%' }} transition={SPRING} />
              </div>
              <p className={cx('mt-2 text-[12.5px] leading-tight sm:text-[13.5px]', i === step ? 'font-semibold text-ink' : 'text-ink-3')}>
                <span className="tnum">Bước {i + 1}.</span> <span className="hidden sm:inline">{s}</span>
              </p>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-[13px] font-semibold sm:hidden">{STEPS[step]}</p>

      <div className="relative mt-5">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -28 }} transition={{ duration: 0.28, ease: [0.28, 0.11, 0.32, 1] }} className="space-y-4">
            {step === 0 && (
              <>
                <Group title="Thông tin thanh niên">
                  <Field label="Họ và tên" required id="f-name" error={errors.fullName}>
                    <input id="f-name" className="field" autoComplete="name" value={data.fullName} aria-invalid={!!errors.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="Ví dụ: Nguyễn Văn An" />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Số điện thoại / Zalo" required id="f-phone" error={errors.phone} hint="Tự ẩn ở chế độ Công khai">
                      <input id="f-phone" className="field tnum" type="tel" inputMode="tel" autoComplete="tel" value={data.phone} aria-invalid={!!errors.phone} onChange={(e) => set('phone', e.target.value)} placeholder="09xx xxx xxx" />
                    </Field>
                    <Field label="Ngày sinh" required id="f-dob" error={errors.dob} hint={age !== null && data.dob ? `${age} tuổi, nhóm ${ageGroup(age)}` : undefined}>
                      <input id="f-dob" className="field tnum" type="date" value={data.dob} max={new Date().toISOString().slice(0, 10)} aria-invalid={!!errors.dob} onChange={(e) => set('dob', e.target.value)} />
                    </Field>
                  </div>
                  {age !== null && age > 35 && <p className="-mt-2 text-[12.5px] text-[#B45309]">Ngoài độ tuổi thanh niên (16–35). Vẫn có thể khai báo để theo dõi.</p>}
                  <Field label="Giới tính" tag="Mở rộng">
                    <SegmentedControl<string> ariaLabel="Giới tính" value={data.gender ?? ''} onChange={(v) => set('gender', v as FormData['gender'])} options={[{ value: 'Nam', label: 'Nam' }, { value: 'Nữ', label: 'Nữ' }, { value: 'Khác', label: 'Khác' }]} />
                  </Field>
                  <Field label="Trạng thái Đoàn – Hội" tag="Mở rộng">
                    <div className="flex flex-wrap gap-2">
                      {UNION_STATUSES.map((u) => <Chip key={u} active={data.unionStatus === u} onClick={() => set('unionStatus', data.unionStatus === u ? '' : u)}>{u}</Chip>)}
                    </div>
                  </Field>
                  <Field label="Chức vụ trong cơ sở" tag="Tùy chọn" id="f-pos">
                    <div className="mb-2 flex flex-wrap gap-2">
                      {POSITION_CHIPS.map((p) => <Chip key={p} active={data.position === p} onClick={() => set('position', data.position === p ? '' : p)}>{p}</Chip>)}
                    </div>
                    <input id="f-pos" className="field" value={data.position ?? ''} onChange={(e) => set('position', e.target.value)} placeholder="Hoặc tự ghi chức vụ" />
                  </Field>
                </Group>
                <Group title="Vị trí cơ sở">
                  <Field label="Xã/Phường tại TP. Cần Thơ" required id="f-ward" error={errors.ward} hint="103 đơn vị từ 01/7/2025">
                    <WardCombobox id="f-ward" value={data.ward} onChange={(v) => set('ward', v)} invalid={!!errors.ward} />
                  </Field>
                  <Field label="Địa chỉ cơ sở cụ thể" required id="f-addr" error={errors.address}>
                    <input id="f-addr" className="field" value={data.address} aria-invalid={!!errors.address} onChange={(e) => set('address', e.target.value)} placeholder="Ấp/khu vực, số nhà, tên đường" />
                  </Field>
                  <Field label="Tọa độ GPS trên bản đồ" required error={errors.coordinates}>
                    <MiniMapPicker value={data.coordinates} onChange={(p) => set('coordinates', p)} ward={data.ward} invalid={!!errors.coordinates} />
                  </Field>
                </Group>
              </>
            )}

            {step === 1 && (
              <>
                <Group title="Mô hình khởi nghiệp">
                  <Field label="Tên mô hình / cơ sở" required id="f-model" error={errors.modelName}>
                    <input id="f-model" className="field" value={data.modelName} aria-invalid={!!errors.modelName} onChange={(e) => set('modelName', e.target.value)} placeholder="Ví dụ: Trà mãng cầu Phong Điền" />
                  </Field>
                  <Field label="Lĩnh vực" required error={errors.sector}>
                    <div className="flex flex-wrap gap-2">
                      {SECTORS.map((s) => <Chip key={s} color={SECTOR_COLORS[s]} active={data.sector === s} onClick={() => set('sector', s)}>{s}</Chip>)}
                    </div>
                  </Field>
                  <Field label="Sản phẩm / dịch vụ chủ lực" required id="f-prod" error={errors.products}>
                    <textarea id="f-prod" rows={2} className="field resize-none" value={data.products} aria-invalid={!!errors.products} onChange={(e) => set('products', e.target.value)} placeholder="Ví dụ: Trà túi lọc, mứt sấy dẻo" />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Hình thức pháp lý" tag="Mở rộng" id="f-legal">
                      <select id="f-legal" className="field" value={data.legalForm ?? ''} onChange={(e) => set('legalForm', e.target.value)}>
                        <option value="">Chọn hình thức</option>
                        {LEGAL_FORMS.map((l) => <option key={l}>{l}</option>)}
                      </select>
                    </Field>
                    <Field label="Năm thành lập" tag="Mở rộng" id="f-year">
                      <input id="f-year" className="field tnum" type="number" inputMode="numeric" min={1990} max={new Date().getFullYear()} value={data.foundedYear ?? ''} onChange={(e) => set('foundedYear', e.target.value ? Number(e.target.value) : undefined)} placeholder="2024" />
                    </Field>
                  </div>
                  <Field label="Chứng nhận" tag="Mở rộng">
                    <ChipGroup options={CERTIFICATIONS} value={data.certifications ?? []} onChange={(v) => set('certifications', v.includes('Chưa có') && !(data.certifications ?? []).includes('Chưa có') ? ['Chưa có'] : v.filter((x) => x !== 'Chưa có'))} />
                  </Field>
                </Group>
                <Group title="Hiệu quả hoạt động">
                  <Field label="Trạng thái hoạt động hiện tại" required error={errors.activityStatus}>
                    <div className="flex flex-wrap gap-2">
                      {ACTIVITY_STATUSES.map((s) => <Chip key={s} color={ACTIVITY_COLORS[s]} active={data.activityStatus === s} onClick={() => set('activityStatus', s)}>{ACTIVITY_LABELS[s]}</Chip>)}
                    </div>
                  </Field>
                  <Field label="Quy mô đầu tư (VNĐ)" required id="f-inv" error={errors.investmentAmount} hint={band ? `Nhóm: ${band}` : undefined}>
                    <input id="f-inv" className="field tnum" inputMode="numeric" value={formatMoneyInput(data.investmentAmount)} aria-invalid={!!errors.investmentAmount} onChange={(e) => set('investmentAmount', parseMoneyInput(e.target.value))} placeholder="Ví dụ: 150.000.000" />
                    <div className="mt-2 flex flex-wrap gap-2">
                      {INVESTMENT_QUICK.map((q) => <Chip key={q.label} active={data.investmentAmount === q.value} onClick={() => set('investmentAmount', q.value)}>{q.label}</Chip>)}
                    </div>
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Doanh thu mỗi tháng" tag="Mở rộng" id="f-rev">
                      <select id="f-rev" className="field" value={data.monthlyRevenueBand ?? ''} onChange={(e) => set('monthlyRevenueBand', e.target.value)}>
                        <option value="">Chọn khoảng</option>
                        {REVENUE_BANDS.map((b) => <option key={b}>{b}</option>)}
                      </select>
                    </Field>
                    <Field label="Tình trạng tài chính" tag="Mở rộng">
                      <SegmentedControl<string> ariaLabel="Tình trạng tài chính" full value={data.profitStatus ?? ''} onChange={(v) => set('profitStatus', v as FormData['profitStatus'])} options={[{ value: 'profitable', label: 'Có lãi' }, { value: 'breakeven', label: 'Hòa vốn' }, { value: 'investing', label: 'Chưa lãi' }]} />
                    </Field>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Tổng lao động" tag="Mở rộng" id="f-emp">
                      <input id="f-emp" className="field tnum" type="number" inputMode="numeric" min={0} value={data.totalEmployees ?? ''} onChange={(e) => set('totalEmployees', e.target.value ? Math.max(0, Number(e.target.value)) : undefined)} />
                    </Field>
                    <Field label="Lao động thanh niên" tag="Mở rộng" id="f-yemp" error={errors.youthEmployees}>
                      <input id="f-yemp" className="field tnum" type="number" inputMode="numeric" min={0} value={data.youthEmployees ?? ''} aria-invalid={!!errors.youthEmployees} onChange={(e) => set('youthEmployees', e.target.value ? Math.max(0, Number(e.target.value)) : undefined)} />
                    </Field>
                  </div>
                  <Field label="Kênh bán hàng chính" tag="Mở rộng">
                    <ChipGroup options={SALES_CHANNELS} value={data.salesChannels ?? []} onChange={(v) => set('salesChannels', v)} />
                  </Field>
                </Group>
                <Group title="Kết nối hệ sinh thái">
                  <p className="-mt-2 text-[13.5px] text-ink-2">Dùng để tự động ghép đôi với các bạn trẻ khởi nghiệp khác gần bạn.</p>
                  <Field label="Tôi đang cần tìm đối tác, đầu vào">
                    <ChipGroup options={ECOSYSTEM_TAGS} value={data.ecosystemNeeds ?? []} onChange={(v) => set('ecosystemNeeds', v)} />
                  </Field>
                  <Field label="Tôi có thể cung cấp cho bạn trẻ khác">
                    <ChipGroup options={ECOSYSTEM_TAGS} value={data.ecosystemOffers ?? []} onChange={(v) => set('ecosystemOffers', v)} />
                  </Field>
                </Group>
              </>
            )}

            {step === 2 && (
              <>
                <Group title="Vốn vay Ngân hàng Chính sách xã hội">
                  <Field label="Tình hình vay vốn NHCSXH" required>
                    <SegmentedControl<LoanStatus> ariaLabel="Vay NHCSXH" full value={data.nhcsxhLoan.status} onChange={(v) => setLoan({ status: v })} options={LOAN_STATUSES.map((s) => ({ value: s, label: LOAN_LABELS[s] }))} />
                  </Field>
                  <AnimatePresence initial={false}>
                    {data.nhcsxhLoan.status !== 'none' && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="overflow-hidden">
                        <div className="grid gap-4 pt-1 sm:grid-cols-2">
                          <Field label="Số tiền (VNĐ)" required id="f-loan" error={errors.loanAmount}>
                            <input id="f-loan" className="field tnum" inputMode="numeric" value={formatMoneyInput(data.nhcsxhLoan.amount ?? 0)} aria-invalid={!!errors.loanAmount} onChange={(e) => setLoan({ amount: parseMoneyInput(e.target.value) })} placeholder="Ví dụ: 100.000.000" />
                          </Field>
                          <Field label={data.nhcsxhLoan.status === 'borrowed' ? 'Năm vay' : 'Thời điểm dự kiến'} id="f-loanyear">
                            <input id="f-loanyear" className="field" value={data.nhcsxhLoan.yearOrTimeline ?? ''} onChange={(e) => setLoan({ yearOrTimeline: e.target.value })} placeholder={data.nhcsxhLoan.status === 'borrowed' ? '2025' : 'Quý I/2027'} />
                          </Field>
                          <div className="sm:col-span-2">
                            <Field label="Mục đích sử dụng vốn" id="f-purpose">
                              <input id="f-purpose" className="field" value={data.nhcsxhLoan.purpose ?? ''} onChange={(e) => setLoan({ purpose: e.target.value })} placeholder="Ví dụ: mua máy sấy, mở rộng nhà màng" />
                            </Field>
                          </div>
                        </div>
                        {data.nhcsxhLoan.status === 'planned' && (
                          <PillButton size="sm" variant="secondary" className="mt-3" icon={<Calculator className="size-4" />} onClick={() => setLoanCalc(true)}>
                            Ước tính trả nợ hằng tháng
                          </PillButton>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <Field label="Nguồn vốn khác đang sử dụng" tag="Mở rộng">
                    <ChipGroup options={OTHER_FUNDING} value={data.otherFundingSources ?? []} onChange={(v) => set('otherFundingSources', v)} />
                  </Field>
                </Group>
                <Group title="Đánh giá & đề xuất">
                  <Field label="Thuận lợi đang có" required error={errors.advantages}>
                    <ChipGroup options={ADVANTAGE_TAGS} value={data.advantageTags} onChange={(v) => { set('advantageTags', v); setErrors((e) => ({ ...e, advantages: undefined })); }} />
                    <textarea rows={2} className="field mt-2 resize-none" value={data.advantagesDetail} onChange={(e) => { set('advantagesDetail', e.target.value); setErrors((er) => ({ ...er, advantages: undefined })); }} placeholder="Ghi thêm nếu cần" aria-label="Thuận lợi, ghi thêm" />
                  </Field>
                  <Field label="Khó khăn gặp phải" required error={errors.difficulties}>
                    <ChipGroup options={DIFFICULTY_TAGS} value={data.difficultyTags} onChange={(v) => { set('difficultyTags', v); setErrors((e) => ({ ...e, difficulties: undefined })); }} />
                    <textarea rows={2} className="field mt-2 resize-none" value={data.difficultiesDetail} onChange={(e) => { set('difficultiesDetail', e.target.value); setErrors((er) => ({ ...er, difficulties: undefined })); }} placeholder="Mô tả cụ thể để cán bộ hiểu đúng vướng mắc" aria-label="Khó khăn, ghi thêm" />
                  </Field>
                  <Field label="Nhu cầu hỗ trợ ưu tiên từ Đoàn – Hội" tag="Mở rộng">
                    <ChipGroup options={SUPPORT_NEED_TAGS} value={data.supportNeeds} onChange={(v) => set('supportNeeds', v)} />
                  </Field>
                  <Field label="Kiến nghị, đề xuất" tag="Tùy chọn" id="f-rec">
                    <textarea id="f-rec" rows={3} className="field resize-none" value={data.recommendations} onChange={(e) => set('recommendations', e.target.value)} placeholder="Điều bạn mong Đoàn – Hội, chính quyền hỗ trợ" />
                  </Field>
                </Group>
                <Group title="Ảnh & kênh số">
                  <Field label="Ảnh mô hình, sản phẩm" tag={`${data.mediaUrls?.length ?? 0}/3 ảnh, tự nén ≤ 900px`}>
                    <div className="flex flex-wrap gap-3">
                      {data.mediaUrls?.map((src, i) => (
                        <div key={i} className="relative size-24 overflow-hidden rounded-[16px] bg-canvas">
                          <img src={src} alt={`Ảnh ${i + 1}`} className="size-full object-cover" />
                          <button type="button" aria-label={`Xóa ảnh ${i + 1}`} onClick={() => set('mediaUrls', data.mediaUrls!.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-black/55 text-white">
                            <Trash className="size-3.5" />
                          </button>
                        </div>
                      ))}
                      {(data.mediaUrls?.length ?? 0) < 3 && (
                        <button type="button" onClick={() => fileRef.current?.click()} className="grid size-24 place-items-center rounded-[16px] border-2 border-dashed border-hair-strong text-ink-3 hover:border-brand hover:text-brand">
                          <span className="flex flex-col items-center gap-1 text-[12px]"><Camera className="size-6" /> Thêm ảnh</span>
                        </button>
                      )}
                    </div>
                    <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addImages(e.target.files)} />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {(['facebook', 'tiktok', 'website'] as const).map((k) => (
                      <Field key={k} label={k === 'facebook' ? 'Fanpage Facebook' : k === 'tiktok' ? 'Kênh TikTok' : 'Website'} id={`f-${k}`} tag="Tùy chọn">
                        <input id={`f-${k}`} className="field" type="url" inputMode="url" value={data.socialLinks?.[k] ?? ''} onChange={(e) => set('socialLinks', { ...data.socialLinks, [k]: e.target.value })} placeholder="https://" />
                      </Field>
                    ))}
                  </div>
                </Group>
                {mode === 'update' && (
                  <Group title="Ghi chú lần cập nhật này">
                    <input className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: Doanh thu tăng sau Tết, đã có chứng nhận OCOP 3 sao" aria-label="Ghi chú cập nhật" />
                  </Group>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="sticky bottom-[calc(86px+env(safe-area-inset-bottom))] z-20 mt-6 md:bottom-4">
        <div className="glass flex items-center justify-between gap-3 rounded-full px-2.5 py-2 shadow-lift">
          <PillButton variant="ghost" icon={<ChevronLeft className="size-4" />} onClick={() => (step === 0 ? onCancel() : go(step - 1))}>
            {step === 0 ? 'Hủy' : 'Quay lại'}
          </PillButton>
          <span className="hidden items-center gap-1.5 text-[12.5px] text-ink-3 sm:inline-flex">
            {savedAt && <><CircleCheck className="size-3.5 text-green" /> Đã lưu nháp lúc {new Date(savedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</>}
          </span>
          {step < 2 ? (
            <PillButton onClick={() => go(step + 1)}>
              Tiếp tục <ChevronRight className="size-4" />
            </PillButton>
          ) : (
            <PillButton variant="green" onClick={submit}>
              {mode === 'new' ? 'Gửi hồ sơ' : 'Lưu cập nhật'}
            </PillButton>
          )}
        </div>
      </div>
      <p className="mt-3 text-center text-[12px] text-ink-3">
        {data.investmentAmount > 0 && `Quy mô vốn ${formatMoneyShort(data.investmentAmount)} • `}Dữ liệu chỉ lưu trên thiết bị này cho đến khi kết nối máy chủ ở giai đoạn 2.
      </p>
      <LoanCalculatorModal open={loanCalc} onClose={() => setLoanCalc(false)} amount={data.nhcsxhLoan.amount} />
    </div>
  );
}
