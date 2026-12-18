import { Calculator } from 'lucide-react';
import { useState } from 'react';
import { LOAN_RATE_REFERENCE } from '../../data/constants';
import { formatDecimal, formatMoneyInput, formatVND, parseMoneyInput } from '../../utils/format';
import { Chip, Modal, cx } from '../ui/primitives';

/** Trả góp gốc đều, lãi tính trên dư nợ giảm dần. */
export function loanSchedule(amount: number, months: number, ratePerYear: number) {
  const r = ratePerYear / 100 / 12;
  const principal = amount / months;
  const firstInterest = amount * r;
  const totalInterest = amount * r * ((months + 1) / 2);
  return { principal, firstInterest, firstPayment: principal + firstInterest, lastPayment: principal + principal * r, totalInterest, totalPaid: amount + totalInterest };
}

const fill = (v: number, min: number, max: number) => ({ '--fill': `${((v - min) / (max - min)) * 100}%` }) as React.CSSProperties;

export function LoanCalculator({ initialAmount, compact }: { initialAmount?: number; compact?: boolean }) {
  const [amount, setAmount] = useState(initialAmount && initialAmount > 0 ? initialAmount : 100_000_000);
  const [months, setMonths] = useState(36);
  const [rate, setRate] = useState(LOAN_RATE_REFERENCE.standard);
  const s = loanSchedule(amount, months, rate);
  const sliderAmount = Math.min(300_000_000, Math.max(10_000_000, amount));

  return (
    <div>
      <div className="space-y-5">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor="loan-amount" className="text-[14px] font-medium">Số tiền dự kiến vay</label>
            <input
              id="loan-amount"
              inputMode="numeric"
              className="field tnum !w-44 !py-1.5 text-right"
              value={formatMoneyInput(amount)}
              onChange={(e) => setAmount(Math.min(10_000_000_000, parseMoneyInput(e.target.value)))}
              aria-label="Nhập số tiền vay"
            />
          </div>
          <input type="range" className="slider" min={10_000_000} max={300_000_000} step={5_000_000} value={sliderAmount} style={fill(sliderAmount, 10e6, 300e6)} onChange={(e) => setAmount(Number(e.target.value))} aria-label="Kéo chọn số tiền vay" />
          <div className="tnum mt-1 flex justify-between text-[11.5px] text-ink-3"><span>10tr</span><span>100tr</span><span>200tr</span><span>300tr+</span></div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="loan-term" className="text-[14px] font-medium">Kỳ hạn</label>
            <span className="tnum text-[15px] font-semibold">{months} tháng</span>
          </div>
          <input id="loan-term" type="range" className="slider" min={12} max={120} step={6} value={months} style={fill(months, 12, 120)} onChange={(e) => setMonths(Number(e.target.value))} />
          <div className="tnum mt-1 flex justify-between text-[11.5px] text-ink-3"><span>12</span><span>60</span><span>120 tháng</span></div>
        </div>
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="loan-rate" className="text-[14px] font-medium">Lãi suất ưu đãi giả định (%/năm)</label>
            <input id="loan-rate" type="number" step="0.01" min={0} max={30} className="field tnum !w-28 !py-1.5 text-right" value={rate} onChange={(e) => setRate(Math.max(0, Math.min(30, Number(e.target.value) || 0)))} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip active={rate === LOAN_RATE_REFERENCE.standard} onClick={() => setRate(LOAN_RATE_REFERENCE.standard)}>7,9248% hỗ trợ tạo việc làm</Chip>
            <Chip active={rate === LOAN_RATE_REFERENCE.priority} onClick={() => setRate(LOAN_RATE_REFERENCE.priority)}>6,24% đối tượng ưu tiên</Chip>
          </div>
        </div>
      </div>

      <dl className={cx('mt-6 grid gap-3', compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4')}>
        {[
          ['Tiền gốc mỗi tháng', s.principal],
          ['Lãi tháng đầu (ước tính)', s.firstInterest],
          ['Trả tháng đầu', s.firstPayment],
          ['Tổng lãi tham khảo', s.totalInterest],
        ].map(([k, v]) => (
          <div key={k as string} className="rounded-[16px] bg-canvas px-3.5 py-3">
            <dt className="text-[12px] text-ink-2">{k}</dt>
            <dd className="tnum mt-0.5 text-[17px] font-semibold tracking-tight">{formatVND(v as number)}</dd>
          </div>
        ))}
      </dl>
      <p className="tnum mt-2 text-[12.5px] text-ink-2">Tháng cuối trả khoảng {formatVND(s.lastPayment)}; tổng phải trả {formatVND(s.totalPaid)} sau {months} tháng ({formatDecimal(months / 12)} năm).</p>
      <p className="mt-4 rounded-[14px] bg-amber-soft px-3.5 py-3 text-[13px] leading-snug text-[#92400E]">
        Công cụ chỉ mang tính tham khảo giúp thanh niên lên kế hoạch tài chính; lãi suất, hạn mức và điều kiện vay thực tế áp dụng theo quy định hiện hành của NHCSXH địa phương.
      </p>
      <p className="mt-2 text-[11.5px] text-ink-3">Mức gợi ý lấy theo {LOAN_RATE_REFERENCE.source}. Hãy chỉnh theo thông báo mới nhất tại địa phương.</p>
    </div>
  );
}

export function LoanCalculatorModal({ open, onClose, amount }: { open: boolean; onClose: () => void; amount?: number }) {
  return (
    <Modal open={open} onClose={onClose} title="Ước tính trả nợ vay NHCSXH">
      <div className="px-6 pb-6 pt-5">
        <p className="mb-5 flex items-center gap-2 text-[14px] text-ink-2"><Calculator className="size-4 text-brand" /> Gốc chia đều mỗi tháng, lãi tính trên dư nợ còn lại.</p>
        <LoanCalculator initialAmount={amount} compact />
      </div>
    </Modal>
  );
}
