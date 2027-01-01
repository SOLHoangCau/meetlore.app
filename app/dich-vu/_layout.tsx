// Phần Dịch vụ: nhóm 4 tab và các màn chi tiết (gian hàng, đặt chỗ, đăng ký đối tác...) xếp chồng trong một Stack.
import { Redirect, Stack } from 'expo-router';
import { useApp } from '../../src/lib/store';
import { c } from '../../src/theme';

export default function ServicesStack() {
  const { s } = useApp();
  if (!s.email) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }} />;
}
