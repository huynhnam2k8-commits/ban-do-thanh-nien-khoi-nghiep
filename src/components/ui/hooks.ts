import { useEffect, useState } from 'react';
import type { LatLng } from '../../types/startup';

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

export const useIsMobile = () => useMediaQuery('(max-width: 767px)');

/** Lấy vị trí GPS một lần; trả lỗi tiếng Việt dễ hiểu khi bị từ chối. */
export function getCurrentPosition(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('Trình duyệt này không hỗ trợ định vị.'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? 'Bạn đã từ chối quyền vị trí. Có thể bật lại trong cài đặt trình duyệt, hoặc chạm lên bản đồ để chọn.'
              : 'Chưa lấy được vị trí. Hãy bật GPS và thử lại.',
          ),
        ),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  });
}
