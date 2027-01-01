// Không gian Dịch vụ đối tác: 4 tab (Khám phá, Đặt chỗ, Tin nhắn, Tôi). Màn chi tiết nằm ngoài nhóm (tabs), mở chồng lên trên.
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useST } from '../../../src/services/text';
import { Line, svc } from '../../../src/services/ui';
import { c, f } from '../../../src/theme';

export default function ServicesLayout() {
  const { tt } = useST(); const insets = useSafeAreaInsets();
  const icon = (name: string) => ({ color }: { color: unknown }) => <Line name={name} size={22} color={String(color)} width={1.9} />;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: svc.main, tabBarInactiveTintColor: c.muted, tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, height: 64 + insets.bottom, paddingBottom: insets.bottom + 8, paddingTop: 6 }, tabBarLabelStyle: { fontFamily: f.medium, fontSize: 11 }, sceneStyle: { backgroundColor: c.paper } }}>
    <Tabs.Screen name="kham-pha" options={{ title: tt('tabExplore'), tabBarIcon: icon('map') }} />
    <Tabs.Screen name="dat-cho" options={{ title: tt('tabBookings'), tabBarIcon: icon('calendar') }} />
    <Tabs.Screen name="tin-nhan" options={{ title: tt('tabMessages'), tabBarIcon: icon('chat') }} />
    <Tabs.Screen name="toi" options={{ title: tt('tabMe'), tabBarIcon: icon('me') }} />
  </Tabs>;
}
