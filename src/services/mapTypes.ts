export type Pin = { id: string; lat: number; lng: number; color: string; letter: string; label: string; dark?: boolean; selected?: boolean };
export type ServiceMapProps = { pins: Pin[]; onPick: (id: string) => void; height?: number };
/** Chưa có gian hàng nào có toạ độ: hiện khu trung tâm Hà Nội (Hồ Gươm, Phố cổ). */
export const DEFAULT_BOUNDS: [number, number, number, number] = [105.835, 21.018, 105.865, 21.042];
