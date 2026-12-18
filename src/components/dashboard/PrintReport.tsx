import { useStartup } from '../../context/StartupContext';
import { ACTIVITY_LABELS, HEALTH_META, INVESTMENT_BANDS, LOAN_LABELS, investmentBandOf } from '../../data/constants';
import type { Kpis } from '../../utils/analytics';
import { topDifficulties } from '../../utils/analytics';
import { formatDate, formatDateTime, formatMoneyShort, formatPercent } from '../../utils/format';
import { filterChips } from './DashboardView';

const ROLE_NAME = { manager: 'Cán bộ', youth: 'Thanh niên', public: 'Công khai' } as const;

/** Bản in A4 gọn kiểu văn bản hành chính; chỉ hiện khi in. */
export function PrintReport({ kpis: k, insights }: { kpis: Kpis; insights: string[] }) {
  const { filtered, filters, role } = useStartup();
  const manager = role === 'manager';
  const chips = filterChips(filters);
  return (
    <div className="print-only print-report px-2 text-[#111]">
      <p style={{ fontSize: '9.5pt' }}>ĐOÀN TNCS HỒ CHÍ MINH, HỘI LHTN VIỆT NAM TP. CẦN THƠ</p>
      <h1 className="mt-3 font-bold">Báo cáo nhanh tình hình thanh niên khởi nghiệp</h1>
      <p style={{ fontSize: '9.5pt' }}>
        Xuất lúc {formatDateTime(new Date().toISOString())}, vai trò {ROLE_NAME[role]}. Bộ lọc: {chips.length ? chips.map((c) => c.label).join('; ') : 'không lọc'}. Dữ liệu minh họa.
      </p>
      <h2 className="font-semibold">1. Chỉ số chính</h2>
      <table>
        <tbody>
          <tr><th>Tổng số mô hình</th><td>{k.total} (trên {k.totalAll}; {k.verified} đã xác minh)</td><th>Tổng quy mô vốn</th><td>{formatMoneyShort(k.investmentTotal)} (TB {formatMoneyShort(k.investmentAvg)})</td></tr>
          <tr><th>Vay NHCSXH</th><td>{k.borrowedCount} đã vay, {k.plannedCount} dự kiến; tổng {formatMoneyShort(k.borrowedAmount + k.plannedAmount)}</td><th>Việc làm</th><td>{k.employees} lao động ({formatPercent(k.employees ? k.youthEmployees / k.employees : 0)} thanh niên)</td></tr>
          <tr><th>Sức khỏe trung bình</th><td>{k.healthAvg}/100 ({k.healthy} xanh, {k.watch} vàng, {k.critical} đỏ)</td><th>Cập nhật</th><td>{k.updates30} lượt trong 30 ngày; {k.stale90} hồ sơ quá 90 ngày</td></tr>
        </tbody>
      </table>
      <h2 className="font-semibold">2. Nhận định</h2>
      <ul style={{ paddingLeft: '14pt', listStyle: 'disc' }}>
        {insights.map((s) => <li key={s}>{s}</li>)}
      </ul>
      <h2 className="font-semibold">3. Khó khăn phổ biến</h2>
      <p>{topDifficulties(filtered, 6).map((d) => `${d.tag} (${d.count})`).join('; ') || 'Không có'}</p>
      <h2 className="font-semibold">4. Danh sách mô hình</h2>
      <table>
        <thead>
          <tr>
            <th>#</th><th>Mô hình</th><th>Chủ cơ sở</th><th>Xã/Phường</th><th>Trạng thái</th><th>Vốn</th>
            {manager && <th>Vay NHCSXH</th>}
            {manager && <th>Sức khỏe</th>}
            <th>Cập nhật</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((e, i) => (
            <tr key={e.record.id}>
              <td>{i + 1}</td>
              <td>{e.data.modelName}</td>
              <td>{e.data.fullName}</td>
              <td>{e.data.ward}</td>
              <td>{ACTIVITY_LABELS[e.data.activityStatus]}</td>
              <td>{manager ? formatMoneyShort(e.data.investmentAmount) : INVESTMENT_BANDS.find((b) => b.key === investmentBandOf(e.data.investmentAmount))!.label}</td>
              {manager && <td>{LOAN_LABELS[e.data.nhcsxhLoan.status]}{e.data.nhcsxhLoan.amount ? ` ${formatMoneyShort(e.data.nhcsxhLoan.amount)}` : ''}</td>}
              {manager && <td>{e.health.score} ({HEALTH_META[e.health.level].short})</td>}
              <td>{formatDate(e.latest.recordedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
