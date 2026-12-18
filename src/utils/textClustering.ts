import type { EnrichedRecord } from '../types/startup';
import { normalizeVN } from './format';

export type ThemeKey = 'capital' | 'market' | 'legal' | 'digital' | 'infra' | 'people';

interface ThemeDef {
  key: ThemeKey;
  label: string;
  keywords: string[]; // viết không dấu, so khớp theo ranh giới từ
  action: string;
}

/** Từ điển 6 chủ đề. Sửa từ khóa ở đây là đủ, giao diện tự cập nhật. */
export const THEMES: ThemeDef[] = [
  {
    key: 'capital',
    label: 'Vốn & Tín dụng (NHCSXH / Quỹ)',
    keywords: ['von', 'vay', 'nhcsxh', 'ngan hang', 'tin dung', 'lai suat', 'quy ho tro', 'the chap', 'giai ngan', 'han muc', 'dong tien'],
    action: 'Phối hợp NHCSXH tổ chức ngày hội tư vấn vay vốn tạo việc làm, hướng dẫn thanh niên lập phương án sản xuất kinh doanh.',
  },
  {
    key: 'market',
    label: 'Thị trường & Đầu ra sản phẩm',
    keywords: ['dau ra', 'thi truong', 'tieu thu', 'khach hang', 'sieu thi', 'hoi cho', 'xuc tien', 'thuong lai', 'gia ca', 'canh tranh', 'don hang', 'phan phoi', 'xuat khau', 'bao tieu'],
    action: 'Đưa mô hình trẻ vào gian hàng chung tại hội chợ, kết nối chuỗi siêu thị và tổ chức phiên giao thương định kỳ.',
  },
  {
    key: 'legal',
    label: 'Pháp lý, OCOP & Chứng nhận',
    keywords: ['phap ly', 'ocop', 'chung nhan', 'giay phep', 'thu tuc', 'dang ky kinh doanh', 'vietgap', 'globalgap', 'vsattp', 'an toan thuc pham', 'ma vach', 'truy xuat', 'nhan hieu', 'ho so'],
    action: 'Mở lớp hướng dẫn làm hồ sơ OCOP, VietGAP và phối hợp cơ quan chuyên môn hỗ trợ đăng ký kinh doanh.',
  },
  {
    key: 'digital',
    label: 'Chuyển đổi số, TMĐT & Marketing',
    keywords: ['chuyen doi so', 'tmdt', 'thuong mai dien tu', 'online', 'livestream', 'tiktok', 'shopee', 'facebook', 'fanpage', 'marketing', 'quang ba', 'website', 'so hoa', 'mang xa hoi', 'ban hang truc tuyen'],
    action: 'Tổ chức workshop bán hàng trên TikTok Shop, Shopee; ghép đội thanh niên công nghệ số hỗ trợ dựng fanpage, quay video sản phẩm.',
  },
  {
    key: 'infra',
    label: 'Hạ tầng, Mặt bằng & Kỹ thuật',
    keywords: ['mat bang', 'nha xuong', 'kho lanh', 'kho bai', 'ha tang', 'dien', 'nuoc', 'giao thong', 'ky thuat', 'may moc', 'thiet bi', 'dich benh', 'nha mang', 'xe lanh', 'say lanh'],
    action: 'Khảo sát nhu cầu kho lạnh, mặt bằng dùng chung và mời chuyên gia kỹ thuật xuống thăm, tư vấn tại mô hình.',
  },
  {
    key: 'people',
    label: 'Nhân lực & Đào tạo quản trị',
    keywords: ['nhan luc', 'nhan su', 'lao dong', 'dao tao', 'tap huan', 'ky nang', 'quan tri', 'ke toan', 'tuyen dung', 'tay nghe', 'chuyen gia', 'nguoi lam'],
    action: 'Mở lớp quản trị tài chính, kế toán cơ bản cho chủ mô hình; kết nối nguồn lao động thanh niên tại địa phương.',
  },
];

export interface TextDoc {
  recordId: string;
  ward: string;
  modelName: string;
  text: string;
}

export interface Quote {
  recordId: string;
  ward: string;
  modelName: string;
  text: string;
}

export interface ThemeCluster {
  key: ThemeKey;
  label: string;
  mentions: number; // số câu nhắc đến
  recordIds: string[]; // số hồ sơ có nhắc
  quotes: Quote[];
  action: string;
}

/** Bộ phân tích có thể thay thế (Phase 2: gọi API LLM với cùng kiểu trả về). */
export type TextAnalyzer = (docs: TextDoc[]) => Promise<ThemeCluster[]>;

const MATCHERS = THEMES.map((t) => ({
  theme: t,
  re: new RegExp(`\\b(${t.keywords.map((k) => k.replace(/ /g, '\\s+')).join('|')})\\b`),
}));

// không dùng lookbehind để chạy được trên Safari iOS cũ
const splitSentences = (s: string) =>
  (s.match(/[^.!?;\n]+[.!?;]?/g) ?? []).map((x) => x.trim()).filter((x) => x.length > 8);

export function clusterDocsSync(docs: TextDoc[]): ThemeCluster[] {
  const out = new Map<ThemeKey, ThemeCluster>(
    THEMES.map((t) => [t.key, { key: t.key, label: t.label, mentions: 0, recordIds: [], quotes: [], action: t.action }]),
  );
  for (const doc of docs) {
    for (const sentence of splitSentences(doc.text)) {
      const norm = normalizeVN(sentence);
      for (const { theme, re } of MATCHERS) {
        if (!re.test(norm)) continue;
        const c = out.get(theme.key)!;
        c.mentions++;
        if (!c.recordIds.includes(doc.recordId)) {
          c.recordIds.push(doc.recordId);
          // mỗi hồ sơ trích tối đa 1 câu tiêu biểu cho một chủ đề
          c.quotes.push({ recordId: doc.recordId, ward: doc.ward, modelName: doc.modelName, text: sentence });
        }
      }
    }
  }
  return [...out.values()].sort((a, b) => b.recordIds.length - a.recordIds.length || b.mentions - a.mentions);
}

export const keywordAnalyzer: TextAnalyzer = async (docs) => clusterDocsSync(docs);

export const toTextDocs = (items: EnrichedRecord[]): TextDoc[] =>
  items.map((e) => ({
    recordId: e.record.id,
    ward: e.data.ward,
    modelName: e.data.modelName,
    text: [e.data.recommendations, e.data.difficultiesDetail].filter(Boolean).join('\n'),
  }));

/** Gom nhóm kiến nghị & khó khăn tự do theo 6 chủ đề. */
export async function clusterRecommendations(items: EnrichedRecord[], analyzer: TextAnalyzer = keywordAnalyzer) {
  return analyzer(toTextDocs(items));
}
