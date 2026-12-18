import { STORAGE_KEY } from '../data/constants';

/**
 * Tầng lưu trữ tách riêng khỏi giao diện.
 * MVP: localStorage của trình duyệt. Giai đoạn 2: thay hai hàm dưới bằng lệnh gọi Supabase/Firebase
 * (đọc theo phân quyền RBAC), StartupContext và các màn hình giữ nguyên.
 */
export function readState<T>(): T | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null; // dữ liệu hỏng → để nơi gọi dùng dữ liệu mẫu
  }
}

/** Trả về false khi bộ nhớ trình duyệt đầy để giao diện báo cho người dùng. */
export function writeState<T>(state: T): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
