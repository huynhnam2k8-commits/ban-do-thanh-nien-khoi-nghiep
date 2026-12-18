import type {
  ActivityStatus,
  FilterState,
  HealthLevel,
  HeatmapMode,
  InvestmentBand,
  LoanStatus,
  StartupSector,
  SupportCategory,
  SupportOutcome,
  VerificationStatus,
} from '../types/startup';

export const STORAGE_KEY = 'ct_youth_startup_map_v2';
export const DRAFT_KEY = `${STORAGE_KEY}_draft`;

/* ===== Lĩnh vực (màu theo bảng màu hệ thống Apple để phân biệt rõ trên bản đồ) ===== */
export const SECTORS: StartupSector[] = [
  'Nông nghiệp công nghệ cao',
  'Chế biến thực phẩm – OCOP',
  'F&B – Ẩm thực',
  'Thương mại – Bán lẻ',
  'Du lịch sinh thái – Văn hóa',
  'Công nghệ – Dịch vụ số',
  'Thủ công mỹ nghệ',
  'Dịch vụ – Sức khỏe – Giáo dục',
  'Khác',
];

export const SECTOR_COLORS: Record<StartupSector, string> = {
  'Nông nghiệp công nghệ cao': '#34C759',
  'Chế biến thực phẩm – OCOP': '#FF9F0A',
  'F&B – Ẩm thực': '#FF375F',
  'Thương mại – Bán lẻ': '#0A84FF',
  'Du lịch sinh thái – Văn hóa': '#30B0C7',
  'Công nghệ – Dịch vụ số': '#5E5CE6',
  'Thủ công mỹ nghệ': '#AC8E68',
  'Dịch vụ – Sức khỏe – Giáo dục': '#BF5AF2',
  Khác: '#8E8E93',
};

/** Tên rút gọn cho trục biểu đồ và chip. */
export const SECTOR_SHORT: Record<StartupSector, string> = {
  'Nông nghiệp công nghệ cao': 'Nông nghiệp CNC',
  'Chế biến thực phẩm – OCOP': 'Chế biến – OCOP',
  'F&B – Ẩm thực': 'F&B',
  'Thương mại – Bán lẻ': 'Thương mại',
  'Du lịch sinh thái – Văn hóa': 'Du lịch',
  'Công nghệ – Dịch vụ số': 'Công nghệ số',
  'Thủ công mỹ nghệ': 'Thủ công',
  'Dịch vụ – Sức khỏe – Giáo dục': 'Dịch vụ – GD – SK',
  Khác: 'Khác',
};

/* ===== Trạng thái hoạt động ===== */
export const ACTIVITY_STATUSES: ActivityStatus[] = ['idea', 'thriving', 'maintaining', 'paused', 'closed'];
export const ACTIVITY_LABELS: Record<ActivityStatus, string> = {
  idea: 'Ý tưởng',
  thriving: 'Đang hoạt động tốt',
  maintaining: 'Đang duy trì',
  paused: 'Tạm ngưng',
  closed: 'Đã dừng',
};
export const ACTIVITY_COLORS: Record<ActivityStatus, string> = {
  idea: '#6366F1',
  thriving: '#16A34A',
  maintaining: '#0EA5E9',
  paused: '#F59E0B',
  closed: '#64748B',
};
/** Thứ bậc để biết trạng thái cải thiện hay đi xuống. */
export const ACTIVITY_RANK: Record<ActivityStatus, number> = { closed: 0, paused: 1, idea: 2, maintaining: 3, thriving: 4 };

/* ===== Vay vốn NHCSXH ===== */
export const LOAN_STATUSES: LoanStatus[] = ['borrowed', 'planned', 'none'];
export const LOAN_LABELS: Record<LoanStatus, string> = { borrowed: 'Đã vay', planned: 'Dự kiến vay', none: 'Chưa có nhu cầu' };
export const LOAN_COLORS: Record<LoanStatus, string> = { borrowed: '#0071E3', planned: '#F59E0B', none: '#CBD5E1' };

export const PROFIT_LABELS = { profitable: 'Có lãi', breakeven: 'Hòa vốn', investing: 'Chưa lãi' } as const;

/* ===== Sức khỏe mô hình ===== */
export const HEALTH_LEVELS: HealthLevel[] = ['healthy', 'watch', 'critical'];
export const HEALTH_META: Record<HealthLevel, { label: string; short: string; color: string; soft: string }> = {
  healthy: { label: 'Phát triển ổn định', short: 'Xanh', color: '#16A34A', soft: '#DCFCE7' },
  watch: { label: 'Cần lưu ý, đồng hành', short: 'Vàng', color: '#F59E0B', soft: '#FEF3C7' },
  critical: { label: 'Cảnh báo ưu tiên', short: 'Đỏ', color: '#EF4444', soft: '#FEE2E2' },
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  pending: 'Chờ duyệt',
  verified: 'Đã xác minh',
  needs_revision: 'Cần bổ sung',
};

/* ===== Danh mục câu hỏi khảo sát ===== */
export const UNION_STATUSES = ['Đoàn viên', 'Hội viên LHTN', 'Thanh niên chưa kết nạp', 'Cán bộ Đoàn'];
export const POSITION_CHIPS = ['Chủ cơ sở', 'Đồng sáng lập', 'Giám đốc', 'Quản lý vận hành', 'Chủ nhiệm HTX'];
export const LEGAL_FORMS = ['Chưa đăng ký', 'Hộ kinh doanh', 'Tổ hợp tác', 'Hợp tác xã', 'Doanh nghiệp tư nhân', 'Công ty TNHH', 'Công ty cổ phần'];
export const CERTIFICATIONS = ['OCOP 3 sao', 'OCOP 4 sao', 'VietGAP', 'GlobalGAP', 'VSATTP', 'Chưa có'];
export const REVENUE_BANDS = ['Dưới 10 triệu', '10 – 30 triệu', '30 – 100 triệu', '100 – 300 triệu', 'Trên 300 triệu'];
export const SALES_CHANNELS = ['Cửa hàng trực tiếp', 'Chợ, đại lý', 'Facebook', 'TikTok Shop', 'Shopee, Lazada', 'Zalo', 'Siêu thị, chuỗi', 'Khách du lịch', 'Xuất khẩu'];
export const ECOSYSTEM_TAGS = ['Bao bì – Thiết kế', 'Nguyên liệu nông sản', 'Chế biến gia công', 'Vận chuyển', 'Kênh bán sỉ/KOL', 'Dịch vụ Marketing/Số'];
export const OTHER_FUNDING = ['Vốn tự có', 'Gia đình hỗ trợ', 'Ngân hàng thương mại', 'Quỹ hỗ trợ nông dân', 'Quỹ khởi nghiệp, nhà đầu tư', 'Giải thưởng cuộc thi'];
export const ADVANTAGE_TAGS = [
  'Nguyên liệu tại chỗ',
  'Chính sách hỗ trợ của địa phương',
  'Có chuyên môn, kinh nghiệm',
  'Gia đình hỗ trợ',
  'Có mặt bằng sẵn',
  'Được Đoàn – Hội kết nối',
  'Khách hàng ổn định',
  'Ứng dụng công nghệ',
];
export const DIFFICULTY_TAGS = [
  'Thiếu vốn mở rộng',
  'Đầu ra sản phẩm bấp bênh',
  'Thiếu kỹ năng marketing/bán hàng',
  'Khó khăn mặt bằng',
  'Thủ tục pháp lý/Chứng nhận',
  'Thiếu nhân sự ổn định',
  'Kỹ thuật sản xuất',
  'Chuyển đổi số',
  'Cạnh tranh giá',
];
export const SUPPORT_NEED_TAGS = [
  'Tiếp cận vốn vay ưu đãi',
  'Tập huấn quản trị, tài chính',
  'Xúc tiến thương mại, hội chợ',
  'Hỗ trợ làm hồ sơ OCOP',
  'Bán hàng online, TMĐT',
  'Kết nối chuyên gia kỹ thuật',
  'Hỗ trợ mặt bằng',
  'Tư vấn pháp lý, đăng ký kinh doanh',
];

export const SUPPORT_CATEGORIES: SupportCategory[] = ['Tư vấn vốn', 'Tập huấn', 'Xúc tiến đầu ra', 'Hỗ trợ pháp lý/OCOP', 'Thăm thực địa', 'Kết nối chuyên gia', 'Khác'];
export const SUPPORT_OUTCOMES: SupportOutcome[] = ['Đã giải quyết', 'Đang xử lý', 'Cần theo dõi thêm'];
export const OUTCOME_TONE: Record<SupportOutcome, 'green' | 'blue' | 'amber'> = {
  'Đã giải quyết': 'green',
  'Đang xử lý': 'blue',
  'Cần theo dõi thêm': 'amber',
};

/* ===== Nhóm vốn đầu tư ===== */
export const INVESTMENT_BANDS: { key: InvestmentBand; label: string; min: number; max: number }[] = [
  { key: 'under_100m', label: 'Dưới 100 triệu', min: 0, max: 100e6 },
  { key: '100m_500m', label: '100 – 500 triệu', min: 100e6, max: 500e6 },
  { key: '500m_1b', label: '500 triệu – 1 tỷ', min: 500e6, max: 1e9 },
  { key: 'over_1b', label: 'Trên 1 tỷ', min: 1e9, max: Infinity },
];
export const investmentBandOf = (amount: number): InvestmentBand =>
  (INVESTMENT_BANDS.find((b) => amount >= b.min && amount < b.max) ?? INVESTMENT_BANDS[0]).key;
export const INVESTMENT_QUICK = [
  { label: '50tr', value: 50e6 },
  { label: '100tr', value: 100e6 },
  { label: '300tr', value: 300e6 },
  { label: '500tr', value: 500e6 },
  { label: '1 tỷ', value: 1e9 },
];

export const HEATMAP_MODES: { key: HeatmapMode; label: string }[] = [
  { key: 'density', label: 'Mật độ mô hình' },
  { key: 'investment', label: 'Tập trung vốn đầu tư' },
  { key: 'loanDemand', label: 'Điểm nóng nhu cầu vay NHCSXH' },
  { key: 'risk', label: 'Điểm nóng khó khăn / Cảnh báo sớm' },
];

/** Cặp ngành bổ trợ nhau trong chuỗi giá trị (dùng cho ghép đôi B2B và phân tích bán kính). */
export const SECTOR_COMPLEMENTS: Record<StartupSector, StartupSector[]> = {
  'Nông nghiệp công nghệ cao': ['Chế biến thực phẩm – OCOP', 'F&B – Ẩm thực', 'Thương mại – Bán lẻ', 'Công nghệ – Dịch vụ số'],
  'Chế biến thực phẩm – OCOP': ['Nông nghiệp công nghệ cao', 'Thương mại – Bán lẻ', 'F&B – Ẩm thực', 'Du lịch sinh thái – Văn hóa', 'Thủ công mỹ nghệ'],
  'F&B – Ẩm thực': ['Nông nghiệp công nghệ cao', 'Chế biến thực phẩm – OCOP', 'Du lịch sinh thái – Văn hóa'],
  'Thương mại – Bán lẻ': ['Nông nghiệp công nghệ cao', 'Chế biến thực phẩm – OCOP', 'Thủ công mỹ nghệ', 'Công nghệ – Dịch vụ số'],
  'Du lịch sinh thái – Văn hóa': ['F&B – Ẩm thực', 'Thủ công mỹ nghệ', 'Chế biến thực phẩm – OCOP'],
  'Công nghệ – Dịch vụ số': ['Nông nghiệp công nghệ cao', 'Thương mại – Bán lẻ', 'Dịch vụ – Sức khỏe – Giáo dục', 'Khác'],
  'Thủ công mỹ nghệ': ['Du lịch sinh thái – Văn hóa', 'Thương mại – Bán lẻ', 'Chế biến thực phẩm – OCOP'],
  'Dịch vụ – Sức khỏe – Giáo dục': ['Công nghệ – Dịch vụ số'],
  Khác: ['Nông nghiệp công nghệ cao', 'Chế biến thực phẩm – OCOP', 'Thương mại – Bán lẻ'],
};

export const DEFAULT_FILTERS: FilterState = {
  searchQuery: '',
  ward: 'all',
  sector: 'all',
  status: 'all',
  loanStatus: 'all',
  investmentBand: 'all',
  difficultyTag: 'all',
  supportNeedTag: 'all',
  healthLevel: 'all',
  verificationStatus: 'all',
  onlyPriority: false,
  onlyStale90Days: false,
  nearMeRadiusKm: null,
};

/** Lãi suất tham khảo (%/năm) chương trình hỗ trợ tạo việc làm của NHCSXH, theo tài liệu NHCSXH tháng 01/2026. */
export const LOAN_RATE_REFERENCE = { standard: 7.9248, priority: 6.24, source: 'Tài liệu NHCSXH, tháng 01/2026' };
