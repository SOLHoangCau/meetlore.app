// Thông báo theo hành trình và Hub (iOS/Android). Không dùng vị trí nền: máy chủ gửi thông báo đẩy
// buổi sáng những ngày du khách ở một Hub trong hành trình, và khi có người quét mã QR tại Hub của mình.
// App chỉ cần quyền thông báo. Quyền vị trí "khi dùng app" vẫn dùng cho currentPosition (đăng ký gian hàng, Hub).
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Linking } from 'react-native';
import { isDemo, rpc } from './supabase';

export type GeoHub = { id: string; name: string; lat: number; lng: number; radius: number };
export type HubAlertProblem = 'notify' | 'server' | null;
let problem: HubAlertProblem = null;
export const hubAlertProblem = () => problem;
export const openAppSettings = () => Linking.openSettings();

// Dọn geofence của các bản cũ (trước 01/2027 app từng đăng ký vùng quanh Hub bằng vị trí nền).
const LEGACY_TASK = 'trigiao-hub-geofence';
TaskManager.defineTask(LEGACY_TASK, async () => {});
TaskManager.isTaskRegisteredAsync(LEGACY_TASK).then((on) => (on ? Location.stopGeofencingAsync(LEGACY_TASK) : undefined)).catch(() => {});

export async function currentPosition() {
  const p = await Location.requestForegroundPermissionsAsync();
  if (!p.granted) return null;
  const l = await Location.getCurrentPositionAsync({});
  return { lat: l.coords.latitude, lng: l.coords.longitude };
}

/** Bật thông báo theo hành trình và Hub: xin quyền thông báo rồi lưu lựa chọn trên máy chủ. Tham số hubs giữ cho tương thích, không còn dùng. */
export async function enableHubAlerts(_hubs?: GeoHub[]) {
  problem = null;
  const notify = await Notifications.requestPermissionsAsync();
  if (!notify.granted) { problem = 'notify'; return false; }
  if (isDemo) return true;
  try { await rpc('set_journey_alerts', { p_on: true }); } catch { problem = 'server'; return false; }
  return true;
}
export async function disableHubAlerts() { if (!isDemo) await rpc('set_journey_alerts', { p_on: false }).catch(() => {}); }
/** Giới hạn số thông báo mỗi ngày nay do máy chủ áp dụng (tối đa một thông báo hành trình mỗi ngày). */
export async function setDailyAlertLimit(_n: number) {}
export function onHubAlertsOn(_cb: () => void) { return () => {}; }
