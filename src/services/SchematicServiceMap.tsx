// Sơ đồ vẽ tay khi chưa có khóa bản đồ Goong (bản demo, máy thử).
import { Pressable, Text, View } from 'react-native';
import { c } from '../theme';
import type { ServiceMapProps } from './mapTypes';

export function SchematicServiceMap({ pins, onPick, height }: ServiceMapProps) {
  const lats = pins.map((x) => x.lat), lngs = pins.map((x) => x.lng);
  const x0 = Math.min(...lngs) - 0.002, x1 = Math.max(...lngs) + 0.002, y0 = Math.min(...lats) - 0.002, y1 = Math.max(...lats) + 0.002;
  return <View style={[height ? { height } : { flex: 1, minHeight: 280 }, { backgroundColor: '#EAF0E6', overflow: 'hidden' }]}>
    {[0.2, 0.45, 0.7].map((y) => <View key={y} style={{ position: 'absolute', left: -20, right: -20, top: `${y * 100}%`, height: 8, backgroundColor: c.white, transform: [{ rotate: '-4deg' }] }} />)}
    {[0.3, 0.68].map((x) => <View key={x} style={{ position: 'absolute', top: -20, bottom: -20, left: `${x * 100}%`, width: 8, backgroundColor: c.white, transform: [{ rotate: '6deg' }] }} />)}
    {pins.map((x) => { const size = x.selected ? 40 : 32; return <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={x.label} onPress={() => onPick(x.id)}
      style={{ position: 'absolute', left: `${8 + ((x.lng - x0) / Math.max(x1 - x0, 1e-6)) * 80}%`, top: `${8 + (1 - (x.lat - y0) / Math.max(y1 - y0, 1e-6)) * 75}%`,
        width: size, height: size, borderRadius: size / 2, borderBottomLeftRadius: 4, backgroundColor: x.color, borderWidth: x.selected ? 3 : 2, borderColor: x.selected ? c.ink : c.white, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontWeight: '700', fontSize: 13, color: x.dark ? c.ink : c.white }}>{x.letter}</Text></Pressable>; })}
  </View>;
}
