import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
export type GeoHub = { id: string; name: string; lat: number; lng: number; radius: number };
const TASK = 'trigiao-hub-geofence';
const HUBS_KEY = 'trigiao.geo.hubs';
const SENT_KEY = 'trigiao.geo.sent.v2';
const LIMIT_KEY = 'trigiao.geo.max_per_day';
const IOS_REGION_LIMIT = 20;
// Kênh riêng, mức HIGH, để thông báo "gần Hub" hiện thành khung trượt xuống ở đầu màn hình
// (kênh mặc định chỉ hiện biểu tượng nhỏ trên thanh trạng thái).
const HUB_CHANNEL = 'hub-nearby';

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(HUB_CHANNEL, { name: 'Gần Hub', importance: Notifications.AndroidImportance.HIGH });
}

TaskManager.defineTask<{ eventType: Location.GeofencingEventType; region: Location.LocationRegion }>(TASK, async ({ data, error }) => {
  if (error || !data?.region?.identifier || data.eventType !== Location.GeofencingEventType.Enter) return;
  const hour = new Date().getHours();
  if (hour >= 21 || hour < 8) return;
  const today = new Date().toISOString().slice(0, 10);
  const id = data.region.identifier;
  const limit = Number((await AsyncStorage.getItem(LIMIT_KEY)) ?? 1) || 1;
  const stored = JSON.parse((await AsyncStorage.getItem(SENT_KEY)) ?? '{}') as { day?: string; ids?: string[] };
  const sent = stored.day === today ? stored.ids ?? [] : [];
  if (sent.includes(id) || sent.length >= limit) return;
  const hubs = JSON.parse((await AsyncStorage.getItem(HUBS_KEY)) ?? '[]') as GeoHub[];
  const hub = hubs.find((h) => h.id === id);
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Bạn đang ở gần một Hub', body: `${hub?.name ?? 'MeetLore'}: xem ai muốn trao đổi hôm nay.`, data: { url: `/h/${id}` } },
    trigger: Platform.OS === 'android' ? { channelId: HUB_CHANNEL } : null,
  });
  await AsyncStorage.setItem(SENT_KEY, JSON.stringify({ day: today, ids: [...sent, id] }));
});

async function startFor(hubs: GeoHub[]) {
  await ensureChannel();
  await Location.startGeofencingAsync(TASK, hubs.map((h) => ({ identifier: h.id, latitude: h.lat, longitude: h.lng, radius: Math.max(150, h.radius), notifyOnEnter: true, notifyOnExit: false })));
}

export async function currentPosition() {
  const p = await Location.requestForegroundPermissionsAsync();
  if (!p.granted) return null;
  const l = await Location.getCurrentPositionAsync({});
  return { lat: l.coords.latitude, lng: l.coords.longitude };
}
export const setDailyAlertLimit = (n: number) => AsyncStorage.setItem(LIMIT_KEY, String(n));
export async function enableHubAlerts(hubs: GeoHub[]) {
  const notify = await Notifications.requestPermissionsAsync();
  if (!notify.granted) return false;
  const fg = await Location.requestForegroundPermissionsAsync();
  if (!fg.granted) return false;
  const chosen = hubs.filter((h) => Number.isFinite(h.lat) && Number.isFinite(h.lng)).slice(0, IOS_REGION_LIMIT);
  if (!chosen.length) return false;
  // Lưu danh sách trước khi xin quyền nền: nếu người dùng chưa chọn "Luôn cho phép" ngay
  // mà bật sau trong Cài đặt, lần mở app kế tiếp resumeHubAlerts() sẽ tự đăng ký geofence.
  await AsyncStorage.setItem(HUBS_KEY, JSON.stringify(chosen));
  const bg = await Location.requestBackgroundPermissionsAsync();
  if (!bg.granted) return false;
  await startFor(chosen);
  return true;
}
// Android xoá geofence khi khởi động lại máy hoặc cập nhật app.
// Gọi mỗi lần app mở: nếu người dùng đã bật báo gần Hub và có quyền nền thì đăng ký lại.
export async function resumeHubAlerts() {
  try {
    const raw = await AsyncStorage.getItem(HUBS_KEY);
    if (!raw) return;
    const bg = await Location.getBackgroundPermissionsAsync();
    if (!bg.granted) return;
    const hubs = JSON.parse(raw) as GeoHub[];
    if (!hubs.length) return;
    await startFor(hubs);
  } catch { /* không chặn app nếu đăng ký lại thất bại */ }
}
export async function disableHubAlerts() {
  await AsyncStorage.removeItem(HUBS_KEY);
  if (await Location.hasStartedGeofencingAsync(TASK)) await Location.stopGeofencingAsync(TASK);
}
// Chạy ngay khi module được nạp (app/_layout.tsx import file này lúc khởi động).
void resumeHubAlerts();
