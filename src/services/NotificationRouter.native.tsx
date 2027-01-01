// Chạm vào thông báo đẩy thì mở đúng màn hình (data.url do send-push gửi kèm), ví dụ đặt chỗ mới của đối tác.
// Khi app đang mở, thông báo đặt chỗ vẫn hiện và kêu, vì đối tác chỉ có 2 phút để trả lời.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

const SEEN = 'meetlore.push.lastOpened';
export function NotificationRouter() {
  const r = useRouter();
  useEffect(() => {
    // Nhớ thông báo đã mở để lần mở app sau không bị đưa lại màn hình cũ.
    const go = async (resp: Notifications.NotificationResponse | null) => {
      const url = resp?.notification.request.content.data?.url; const key = resp?.notification.request.identifier;
      if (typeof url !== 'string' || !url.startsWith('/') || !key) return;
      if ((await AsyncStorage.getItem(SEEN).catch(() => null)) === key) return;
      await AsyncStorage.setItem(SEEN, key).catch(() => {});
      setTimeout(() => r.push(url as any), 0);
    };
    Notifications.getLastNotificationResponseAsync().then(go).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener((x) => { go(x); });
    return () => sub.remove();
  }, [r]);
  return null;
}
