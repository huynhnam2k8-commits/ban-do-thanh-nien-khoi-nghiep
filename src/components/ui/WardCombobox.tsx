import { Check, ChevronDown, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { WARDS } from '../../data/wards';
import { normalizeVN } from '../../utils/format';
import { cx } from './primitives';

/** Ô chọn Xã/Phường có tìm kiếm không dấu (103 đơn vị). */
export function WardCombobox({
  value,
  onChange,
  allowAll,
  id,
  invalid,
  compact,
  onlyNames,
}: {
  value: string;
  onChange: (v: string) => void;
  allowAll?: boolean;
  id?: string;
  invalid?: boolean;
  compact?: boolean;
  onlyNames?: string[]; // giới hạn danh sách (ví dụ: các xã/phường đang có hồ sơ)
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const options = useMemo(() => {
    const base = WARDS.filter((w) => !onlyNames || onlyNames.includes(w.name));
    const nq = normalizeVN(q);
    const list = base.filter((w) => !nq || normalizeVN(`${w.name} ${w.formerly}`).includes(nq)).map((w) => ({ value: w.name, label: w.name, sub: w.formerly }));
    return allowAll && !nq ? [{ value: 'all', label: 'Tất cả xã/phường', sub: '' }, ...list] : list;
  }, [q, allowAll, onlyNames]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${hi}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [hi]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setQ('');
  };

  return (
    <div ref={box} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        onClick={() => {
          setOpen((o) => !o);
          setHi(0);
        }}
        className={cx('field flex items-center justify-between text-left', compact && '!py-2 !text-[14px]')}
      >
        <span className={cx('truncate', (!value || value === 'all') && !allowAll && 'text-ink-3')}>
          {value === 'all' ? 'Tất cả xã/phường' : value || 'Chọn xã/phường'}
        </span>
        <ChevronDown className="size-4 shrink-0 text-ink-3" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-[18px] border border-hair bg-white shadow-lift">
          <div className="flex items-center gap-2 border-b border-hair px-3.5">
            <Search className="size-4 text-ink-3" />
            <input
              autoFocus
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setHi(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(options.length - 1, h + 1)); }
                if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
                if (e.key === 'Enter' && options[hi]) { e.preventDefault(); pick(options[hi].value); }
                if (e.key === 'Escape') setOpen(false);
              }}
              placeholder="Gõ tên xã/phường, có thể không dấu"
              className="h-11 w-full bg-transparent text-[15px] outline-none placeholder:text-ink-3"
              aria-label="Tìm xã/phường"
            />
          </div>
          <ul ref={listRef} role="listbox" className="max-h-72 overflow-y-auto py-1.5">
            {options.length === 0 && <li className="px-4 py-3 text-[14px] text-ink-3">Không tìm thấy. Thử gõ tên xã/phường cũ trước sáp nhập.</li>}
            {options.map((o, i) => (
              <li
                key={o.value}
                data-i={i}
                role="option"
                aria-selected={o.value === value}
                onMouseEnter={() => setHi(i)}
                onClick={() => pick(o.value)}
                className={cx('mx-1.5 flex cursor-pointer items-start gap-2 rounded-[12px] px-3 py-2', i === hi && 'bg-canvas')}
              >
                <Check className={cx('mt-0.5 size-4 shrink-0 text-brand', o.value !== value && 'invisible')} />
                <span className="min-w-0">
                  <span className="block text-[14.5px]">{o.label}</span>
                  {o.sub && <span className="block truncate text-[12px] text-ink-3">Trước đây: {o.sub}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
