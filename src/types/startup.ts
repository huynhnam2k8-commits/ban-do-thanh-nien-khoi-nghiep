export type RoleMode = 'manager' | 'youth' | 'public';

export type VerificationStatus = 'pending' | 'verified' | 'needs_revision';

export type StartupSector =
  | 'Nông nghiệp công nghệ cao'
  | 'Chế biến thực phẩm – OCOP'
  | 'F&B – Ẩm thực'
  | 'Thương mại – Bán lẻ'
  | 'Du lịch sinh thái – Văn hóa'
  | 'Công nghệ – Dịch vụ số'
  | 'Thủ công mỹ nghệ'
  | 'Dịch vụ – Sức khỏe – Giáo dục'
  | 'Khác';

export type ActivityStatus = 'idea' | 'thriving' | 'maintaining' | 'paused' | 'closed';
export type LoanStatus = 'borrowed' | 'planned' | 'none';

export interface StartupSnapshotData {
  // Nhóm 1
  fullName: string;
  phone: string;
  dob: string;
  gender?: 'Nam' | 'Nữ' | 'Khác';
  unionStatus?: string;
  position?: string;
  ward: string;
  address: string;
  coordinates: { lat: number; lng: number };

  // Nhóm 2
  modelName: string;
  sector: StartupSector;
  products: string;
  legalForm?: string;
  foundedYear?: number;
  certifications?: string[];
  activityStatus: ActivityStatus;
  investmentAmount: number;
  monthlyRevenueBand?: string;
  profitStatus?: 'profitable' | 'breakeven' | 'investing';
  totalEmployees?: number;
  youthEmployees?: number;
  salesChannels?: string[];
  ecosystemNeeds?: string[]; // Cần tìm đối tác (B2B)
  ecosystemOffers?: string[]; // Có thể cung cấp (B2B)

  // Nhóm 3
  nhcsxhLoan: {
    status: LoanStatus;
    amount?: number;
    yearOrTimeline?: string;
    purpose?: string;
  };
  otherFundingSources?: string[];
  advantageTags: string[];
  advantagesDetail: string;
  difficultyTags: string[];
  difficultiesDetail: string;
  supportNeeds: string[];
  recommendations: string;
  mediaUrls?: string[];
  socialLinks?: {
    facebook?: string;
    tiktok?: string;
    website?: string;
  };
}

export interface StartupSnapshot {
  snapshotId: string;
  version: number;
  recordedAt: string; // ISO
  updateNote: string;
  updatedBy: 'youth' | 'manager';
  data: StartupSnapshotData;
}

export interface SupportLogEntry {
  logId: string;
  createdAt: string;
  officerName: string;
  category: 'Tư vấn vốn' | 'Tập huấn' | 'Xúc tiến đầu ra' | 'Hỗ trợ pháp lý/OCOP' | 'Thăm thực địa' | 'Kết nối chuyên gia' | 'Khác';
  summary: string;
  outcome?: 'Đã giải quyết' | 'Đang xử lý' | 'Cần theo dõi thêm';
}

export interface StartupRecord {
  id: string;
  createdAt: string;
  isDemoData?: boolean;
  isFlaggedPriority?: boolean;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
  isPublicListed: boolean; // Cho phép hiện trên chế độ Khách công khai
  snapshots: StartupSnapshot[]; // Phần tử cuối là dữ liệu mới nhất
  supportLogs: SupportLogEntry[]; // Nhật ký đồng hành từ Cán bộ Đoàn
}

export interface HealthScoreResult {
  score: number; // 0–100
  level: 'healthy' | 'watch' | 'critical'; // Xanh / Vàng / Đỏ
  reasons: string[]; // Lý do cộng/trừ điểm minh bạch
  isStale90Days: boolean;
}

export interface FilterState {
  searchQuery: string;
  ward: string | 'all';
  sector: StartupSector | 'all';
  status: ActivityStatus | 'all';
  loanStatus: LoanStatus | 'all';
  investmentBand: 'all' | 'under_100m' | '100m_500m' | '500m_1b' | 'over_1b';
  difficultyTag: string | 'all';
  supportNeedTag: string | 'all';
  healthLevel: 'all' | 'healthy' | 'watch' | 'critical';
  verificationStatus: VerificationStatus | 'all';
  onlyPriority: boolean;
  onlyStale90Days: boolean;
  nearMeRadiusKm: number | null;
}

/* ===== Kiểu dẫn xuất dùng nội bộ giao diện ===== */
export type ViewKey = 'overview' | 'map' | 'stats' | 'ops' | 'portal';
export type HealthLevel = HealthScoreResult['level'];
export type InvestmentBand = Exclude<FilterState['investmentBand'], 'all'>;
export type HeatmapMode = 'density' | 'investment' | 'loanDemand' | 'risk';
export type PinColorMode = 'status' | 'sector' | 'health';
export type SupportCategory = SupportLogEntry['category'];
export type SupportOutcome = NonNullable<SupportLogEntry['outcome']>;
export type LatLng = { lat: number; lng: number };

/** Hồ sơ đã tính sẵn bản mới nhất + điểm sức khỏe, dùng chung cho mọi màn hình. */
export interface EnrichedRecord {
  record: StartupRecord;
  latest: StartupSnapshot;
  data: StartupSnapshotData;
  health: HealthScoreResult;
  daysSinceUpdate: number;
}
