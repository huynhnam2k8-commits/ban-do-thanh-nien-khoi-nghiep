import { LogoMark } from '../ui/brand';

export function Footer() {
  return (
    <footer className="no-print border-t border-hair bg-white">
      <div className="mx-auto max-w-[1180px] px-5 py-10 text-[12.5px] leading-relaxed text-ink-2">
        <div className="flex items-center gap-2.5 text-[14px] font-semibold text-ink">
          <LogoMark size={24} /> Bản đồ số Thanh niên khởi nghiệp Cần Thơ
        </div>
        <div className="mt-5 grid gap-6 sm:grid-cols-3">
          <div>
            <p className="font-medium text-ink">Về dự án</p>
            <p className="mt-1">Nền tảng theo dõi hai chiều giúp tổ chức Đoàn TNCS Hồ Chí Minh và Hội LHTN Việt Nam TP. Cần Thơ nắm tình hình thanh niên khởi nghiệp, cảnh báo sớm và kết nối hỗ trợ.</p>
          </div>
          <div>
            <p className="font-medium text-ink">Minh bạch dữ liệu</p>
            <p className="mt-1">18 hồ sơ đang hiển thị là dữ liệu minh họa, không phải người thật. Danh mục 103 xã, phường theo Nghị quyết 1668/NQ-UBTVQH15 (hiệu lực 01/7/2025).</p>
          </div>
          <div>
            <p className="font-medium text-ink">Quyền riêng tư</p>
            <p className="mt-1">Chế độ Công khai chỉ hiện hồ sơ đã xác minh và tự ẩn số điện thoại, ngày sinh, địa chỉ chi tiết, khoản vay. Dữ liệu bản này lưu trong trình duyệt của từng máy.</p>
          </div>
        </div>
        <p className="mt-8 border-t border-hair pt-5 text-ink-3">Phiên bản thử nghiệm 2.0 • Bản đồ nền © OpenStreetMap, Esri</p>
      </div>
    </footer>
  );
}
