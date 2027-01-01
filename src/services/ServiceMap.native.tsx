// iOS/Android: bản đồ đối tác trên nền Goong (MapLibre Native).
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GOONG_KEY, hubBounds, loadGoongStyle } from '../lib/maps';
import { c } from '../theme';
import type { ServiceMapProps } from './mapTypes';
import { SchematicServiceMap } from './SchematicServiceMap';

export function ServiceMap(p: ServiceMapProps) {
  const { pins, onPick, height } = p; const [style, setStyle] = useState<object | string | null>(null);
  useEffect(() => { let on = true; if (GOONG_KEY) loadGoongStyle().then((s) => on && setStyle(s)); return () => { on = false; }; }, []);
  if (!GOONG_KEY || !pins.length) return <SchematicServiceMap {...p} />;
  return <View style={[height ? { height } : { flex: 1 }, { backgroundColor: c.sunk }]}>
    {style && <Map style={{ flex: 1 }} mapStyle={style as any} logo={false} attribution>
      <Camera initialViewState={{ bounds: hubBounds(pins, 0.006), padding: { top: 40, right: 40, bottom: 40, left: 40 } }} maxZoom={17} />
      {pins.map((x) => { const size = x.selected ? 40 : 32; return <Marker key={x.id} lngLat={[x.lng, x.lat]} onPress={() => onPick(x.id)}>
        <Pressable accessibilityRole="button" accessibilityLabel={x.label} onPress={() => onPick(x.id)} hitSlop={8}
          style={{ width: size, height: size, borderRadius: size / 2, borderBottomLeftRadius: 4, backgroundColor: x.color, borderWidth: x.selected ? 3 : 2, borderColor: x.selected ? c.ink : c.white, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: '700', fontSize: 13, color: x.dark ? c.ink : c.white }}>{x.letter}</Text></Pressable>
      </Marker>; })}
    </Map>}
  </View>;
}
