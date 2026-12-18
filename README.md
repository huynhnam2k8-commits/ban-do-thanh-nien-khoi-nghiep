# Bản đồ số Thanh niên khởi nghiệp Cần Thơ

Xem trang: https://huynhnam2k8-commits.github.io/ban-do-thanh-nien-khoi-nghiep/

Nền tảng giúp tổ chức Đoàn TNCS Hồ Chí Minh và Hội LHTN Việt Nam TP. Cần Thơ theo dõi hai chiều tình hình thanh niên khởi nghiệp: thanh niên tự khai báo và cập nhật định kỳ, cán bộ xem bản đồ, nhận cảnh báo sớm và ghi nhận từng lượt hỗ trợ.

> Toàn bộ 18 hồ sơ đang hiển thị là **dữ liệu minh họa**, không phải người thật.

## Có gì trong bản này

- **Tổng quan**: hero kèm bản đồ mini trực tiếp, Bento số liệu (lĩnh vực, vốn vay NHCSXH, sức khỏe hệ sinh thái, nút thắt, nhật ký mới), quy trình 3 bước, mô hình tiêu biểu.
- **Bản đồ số**: 3 lớp nền (Sáng tối giản, Bản đồ chuẩn OSM, Vệ tinh Esri), gom cụm ghim, tô màu theo trạng thái / lĩnh vực / sức khỏe, bản đồ nhiệt 4 chế độ (mật độ, vốn, nhu cầu vay NHCSXH, điểm nóng khó khăn), phân tích bán kính 2/5/10 km, vị trí của tôi và lọc gần tôi (Haversine).
- **Hồ sơ chi tiết**: 3 tab Hồ sơ đầy đủ / Lịch sử (so sánh từng lần cập nhật) / Đồng hành (nhật ký hỗ trợ), thẻ QR kiểu Apple Wallet tải được PNG, gợi ý đối tác B2B.
- **Thống kê**: 6 KPI, nhận định tự động, 6 biểu đồ có lọc chéo, bảng số liệu sắp xếp, phân trang, chọn nhiều dòng; xuất CSV (UTF-8 BOM, mở đúng dấu trên Excel), in báo cáo A4.
- **Điều hành** (vai trò Cán bộ): cảnh báo sớm theo điểm sức khỏe 0–100, lập lộ trình thực địa (Nearest Neighbor + link Google Maps nhiều điểm dừng), gom nhóm kiến nghị theo 6 chủ đề, so sánh và xếp hạng xã/phường, kiểm duyệt và cấp tích xanh.
- **Khai báo**: phiếu 3 bước tự lưu nháp, ghim GPS trên bản đồ mini, nén ảnh, công cụ ước tính trả nợ vay NHCSXH, hồ sơ của tôi.
- **Chế độ Trình chiếu**: 3 slide cho cuộc họp, phím ← → để chuyển, Esc để thoát.
- **PWA**: cài lên màn hình chính, mở được khi mất mạng (dữ liệu lưu trong trình duyệt).

## Ba vai trò

| Vai trò | Thấy gì |
|---|---|
| Cán bộ | Toàn bộ hồ sơ, SĐT, ngày sinh, khoản vay, điểm sức khỏe, công cụ Điều hành |
| Thanh niên | Hồ sơ của mình đầy đủ; hồ sơ người khác chỉ phần công khai |
| Công khai | Chỉ hồ sơ đã xác minh; tự ẩn SĐT, ngày sinh, địa chỉ chi tiết, khoản vay, điểm sức khỏe |

Liên kết trong mã QR có dạng `?startup=<mã>&mode=public` và mở thẳng hồ sơ ở chế độ Công khai.

## Nguồn dữ liệu tham chiếu

- Danh mục 103 xã, phường (31 phường, 72 xã) theo Nghị quyết 1668/NQ-UBTVQH15, hiệu lực từ 01/7/2025: `src/data/wards.ts`. Thay danh mục ở đây là đủ.
- Lãi suất gợi ý trong công cụ ước tính vay: 7,9248%/năm (6,24%/năm với đối tượng ưu tiên) theo tài liệu NHCSXH tháng 01/2026. Người dùng tự chỉnh được.
- Bản đồ nền: CARTO Positron nay bắt buộc API key, nên lớp “Sáng tối giản” dùng Esri World Light Gray Canvas (không cần khóa). Nhãn địa danh trên nền bản đồ có thể vẫn là tên quận, huyện cũ.

## Chạy trên máy

```bash
npm install
npm run dev      # xem thử tại http://localhost:5173
npm run check    # tự kiểm tra thuật toán và dữ liệu mẫu
npm run build    # tạo bản build trong dist/
```

Dữ liệu lưu trong `localStorage` (khóa `ct_youth_startup_map_v2`). Vào Cài đặt để xuất/nhập JSON sao lưu hoặc khôi phục dữ liệu mẫu.

## Cấu trúc

```text
src/
├── types/startup.ts        Kiểu dữ liệu
├── data/                   Xã/phường, danh mục, 18 hồ sơ mẫu
├── utils/                  Điểm sức khỏe, Haversine & lộ trình, gom nhóm kiến nghị, ghép đôi B2B, so sánh lịch sử, thống kê, CSV
├── services/storage.ts     Tầng lưu trữ (đổi sang máy chủ ở giai đoạn 2)
├── context/                Trạng thái chung, bộ lọc dùng chung, phân quyền
└── components/             layout, landing, map, drawer, dashboard, management, form, ui
scripts/selfcheck.ts        Kiểm tra tự động
```

## Triển khai

Nhánh `main` chứa mã nguồn. Nhánh `gh-pages` chứa bản build (`dist/`) mà GitHub Pages phục vụ.

## Giai đoạn 2

1. Đưa dữ liệu lên Supabase (PostgreSQL + PostGIS) hoặc Firebase, có đăng nhập và phân quyền thật (Thành đoàn / xã, phường / thanh niên / khách): sửa `src/services/storage.ts`.
2. Nhắc cập nhật tự động qua Zalo OA, email hoặc SMS cho hồ sơ quá 90 ngày.
3. Cắm mô hình AI vào `clusterRecommendations` (`src/utils/textClustering.ts` nhận bộ phân tích thay thế) để tổng hợp tờ trình kiến nghị định kỳ.
