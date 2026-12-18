import Leaflet from 'leaflet';

// leaflet.markercluster (bản UMD) gắn plugin vào biến toàn cục L, nên phải đặt L trước khi nạp plugin.
(window as unknown as { L: typeof Leaflet }).L = Leaflet;
