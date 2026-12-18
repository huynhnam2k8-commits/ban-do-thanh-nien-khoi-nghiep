import { BadgeCheck, Copy, Download, TriangleExclamationPoint } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useRef } from 'react';
import { useStartup } from '../../context/StartupContext';
import { SECTOR_SHORT } from '../../data/constants';
import type { EnrichedRecord } from '../../types/startup';
import { LogoMark } from '../ui/brand';
import { Modal, PillButton } from '../ui/primitives';

export const publicLink = (id: string) => `${location.origin}${location.pathname}?startup=${encodeURIComponent(id)}&mode=public`;

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…';
  }
  return lines;
}

/** Thẻ định danh mô hình kiểu Apple Wallet: QR trỏ về hồ sơ công khai. */
export function QrPassModal({ e, open, onClose }: { e: EnrichedRecord; open: boolean; onClose: () => void }) {
  const { toast } = useStartup();
  const qrBig = useRef<HTMLCanvasElement>(null);
  const link = publicLink(e.record.id);
  const d = e.data;
  const isPublic = e.record.verificationStatus === 'verified' && e.record.isPublicListed;

  const downloadPng = async () => {
    await document.fonts.ready;
    const W = 1080;
    const H = 1560;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#F5F5F7';
    ctx.fillRect(0, 0, W, H);
    // thân thẻ
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.18)';
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = 24;
    roundRect(ctx, 60, 60, W - 120, H - 120, 64);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(ctx, 60, 60, W - 120, H - 120, 64);
    ctx.clip();
    const g = ctx.createLinearGradient(60, 60, W - 60, 620);
    g.addColorStop(0, '#0071E3');
    g.addColorStop(0.55, '#0EA5E9');
    g.addColorStop(1, '#10B981');
    ctx.fillStyle = g;
    ctx.fillRect(60, 60, W - 120, 560);
    ctx.restore();

    const font = (w: number, s: number) => `${w} ${s}px "Be Vietnam Pro", -apple-system, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = font(600, 34);
    ctx.fillText('Khởi nghiệp Cần Thơ', 130, 170);
    ctx.font = font(500, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Thẻ định danh mô hình', 130, 214);
    ctx.fillStyle = '#fff';
    ctx.font = font(700, 68);
    const lines = wrapLines(ctx, d.modelName, W - 260, 3);
    lines.forEach((l, i) => ctx.fillText(l, 130, 330 + i * 82));
    if (e.record.verificationStatus === 'verified') {
      ctx.font = font(600, 30);
      const y = 330 + lines.length * 82 + 10;
      roundRect(ctx, 130, y - 36, 262, 54, 27);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText('✓ Đã xác minh', 152, y);
    }
    // thông tin
    const field = (label: string, value: string, x: number, y: number) => {
      ctx.fillStyle = '#86868B';
      ctx.font = font(500, 26);
      ctx.fillText(label, x, y);
      ctx.fillStyle = '#1D1D1F';
      ctx.font = font(600, 34);
      ctx.fillText(wrapLines(ctx, value, 400, 1)[0], x, y + 46);
    };
    field('Lĩnh vực', SECTOR_SHORT[d.sector], 130, 700);
    field('Xã/Phường', d.ward, 560, 700);
    field('Chủ cơ sở', d.fullName, 130, 820);
    field('Mã hồ sơ', e.record.id.toUpperCase(), 560, 820);
    // QR
    const qrSize = 420;
    const qx = (W - qrSize) / 2;
    roundRect(ctx, qx - 30, 930, qrSize + 60, qrSize + 60, 36);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.imageSmoothingEnabled = false;
    if (qrBig.current) ctx.drawImage(qrBig.current, qx, 960, qrSize, qrSize);
    ctx.fillStyle = '#6E6E73';
    ctx.font = font(500, 28);
    ctx.textAlign = 'center';
    ctx.fillText('Quét để xem hồ sơ trên Bản đồ số Thanh niên khởi nghiệp', W / 2, 1460);
    c.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `the-qr-${e.record.id}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      toast('Đã tải ảnh thẻ PNG');
    }, 'image/png');
  };

  return (
    <Modal open={open} onClose={onClose} title="Thẻ QR định danh">
      <div className="px-5 pb-6 pt-5 sm:px-6">
        <div className="overflow-hidden rounded-[28px] bg-white shadow-lift ring-1 ring-black/5">
          <div className="px-6 pb-6 pt-5 text-white" style={{ background: 'var(--grad-brand)' }}>
            <div className="flex items-center gap-2.5">
              <LogoMark size={30} />
              <div className="leading-tight">
                <p className="text-[14px] font-semibold">Khởi nghiệp Cần Thơ</p>
                <p className="text-[12px] text-white/75">Thẻ định danh mô hình</p>
              </div>
            </div>
            <p className="mt-5 text-[26px] font-bold leading-[1.15] tracking-tight">{d.modelName}</p>
            {e.record.verificationStatus === 'verified' && (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[13px] font-medium">
                <BadgeCheck className="size-4" /> Đã xác minh
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-6 pt-5 text-[14px]">
            {[
              ['Lĩnh vực', SECTOR_SHORT[d.sector]],
              ['Xã/Phường', d.ward],
              ['Chủ cơ sở', d.fullName],
              ['Mã hồ sơ', e.record.id.toUpperCase()],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-[12px] text-ink-3">{k}</p>
                <p className="truncate font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <div className="flex justify-center px-6 pb-6 pt-5">
            <div className="rounded-[22px] border border-hair bg-white p-3.5">
              <QRCodeCanvas value={link} size={196} level="M" marginSize={1} aria-label="Mã QR hồ sơ công khai" />
            </div>
          </div>
        </div>
        {!isPublic && (
          <p className="mt-4 flex gap-2 rounded-[16px] bg-amber-soft px-4 py-3 text-[13.5px] text-[#92400E]">
            <TriangleExclamationPoint className="mt-0.5 size-4 shrink-0" />
            Hồ sơ chưa được xác minh công khai. Mã QR chỉ mở được hồ sơ sau khi Cán bộ cấp tích xanh.
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <PillButton icon={<Download className="size-4" />} onClick={downloadPng}>Tải ảnh PNG thẻ</PillButton>
          <PillButton
            variant="secondary"
            icon={<Copy className="size-4" />}
            onClick={async () => toast((await copyText(link)) ? 'Đã sao chép liên kết chia sẻ' : 'Không sao chép được, hãy thử lại', 'success')}
          >
            Sao chép liên kết chia sẻ
          </PillButton>
        </div>
        <p className="mt-3 break-all text-[12px] text-ink-3">{link}</p>
        <QRCodeCanvas ref={qrBig} value={link} size={640} level="M" marginSize={0} className="hidden" aria-hidden />
      </div>
    </Modal>
  );
}
