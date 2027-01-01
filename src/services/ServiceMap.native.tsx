// iOS/Android: bản đồ đối tác trên nền Goong (MapLibre Native).
import { Camera, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GOONG_KEY, hubBounds, loadGoongStyle } from '../lib/maps';
import { c } from '../theme';
import { DEFAULT_BOUNDS, type ServiceMapProps } from './mapTypes';
import { SchematicServiceMap } from './SchematicServiceMap';

const PAD = { top: 48, right: 40, bottom: 120, left: 40 };
export function ServiceMap(p: ServiceMapProps) {
  const { pins, onPick, height } = p; const [style, setStyle] = useState<object | string | null>(null); const cam = useRef<CameraRef>(null);
  const bounds = pins.length ? hubBounds(pins, 0.006) : DEFAULT_BOUNDS; const key = pins.map((x) => x.id).join(',');
  useEffect(() => { let on = true; if (GOONG_KEY) loadGoongStyle().then((s) => on && setStyle(s)).catch(() => {}); return () => { on = false; }; }, []);
  // Đổi ngành hoặc tìm kiếm thì dời camera tới các gian hàng mới.
  useEffect(() => { cam.current?.fitBounds(bounds, { padding: PAD, duration: 500 }); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!GOONG_KEY) return <SchematicServiceMap {...p} />;
  return <View style={[height ? { height } : { flex: 1 }, { backgroundColor: c.sunk }]}>
    {style && <Map style={{ flex: 1 }} mapStyle={style as any} logo={false} attribution>
      <Camera ref={cam} initialViewState={{ bounds, padding: PAD }} maxZoom={17} />
      {pins.map((x) => { const size = x.selected ? 40 : 32; return <Marker key={x.id} lngLat={[x.lng, x.lat]} onPress={() => onPick(x.id)}>
        <Pressable accessibilityRole="button" accessibilityLabel={x.label} onPress={() => onPick(x.id)} hitSlop={8}
          style={{ width: size, height: size, borderRadius: size / 2, borderBottomLeftRadius: 4, backgroundColor: x.color, borderWidth: x.selected ? 3 : 2, borderColor: x.selected ? c.ink : c.white, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: '700', fontSize: 13, color: x.dark ? c.ink : c.white }}>{x.letter}</Text></Pressable>
      </Marker>; })}
    </Map>}
  </View>;
}
