// Web: bản đồ đối tác trên nền Goong (maplibre-gl). Nốt màu theo ngành, có chữ cái để người khó phân biệt màu vẫn đọc được.
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { GOONG_KEY, hubBounds, loadGoongStyle } from '../lib/maps';
import { c } from '../theme';
import { DEFAULT_BOUNDS, type ServiceMapProps } from './mapTypes';
import { SchematicServiceMap } from './SchematicServiceMap';

export function ServiceMap(p: ServiceMapProps) {
  const { pins, onPick, height } = p; const box = useRef<any>(null); const pick = useRef(onPick); pick.current = onPick;
  const key = pins.map((x) => `${x.id}:${x.selected ? 1 : 0}`).join(',');
  useEffect(() => {
    if (!GOONG_KEY) return; let map: any; let gone = false;
    Promise.all([import('maplibre-gl'), loadGoongStyle()]).then(([m, style]: [any, any]) => { const ml = m.default ?? m;
      ml.setWorkerUrl?.(`${location.origin}/maplibre-gl-worker.mjs`);
      const el = box.current as unknown as HTMLElement | null; if (gone || !el) return;
      map = new ml.Map({ container: el, style, bounds: pins.length ? hubBounds(pins, 0.006) : DEFAULT_BOUNDS, fitBoundsOptions: { padding: 40, maxZoom: 16 }, attributionControl: { compact: true } });
      map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
      for (const x of pins) {
        const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', x.label); b.title = x.label; b.textContent = x.letter;
        const size = x.selected ? 40 : 32;
        Object.assign(b.style, { width: `${size}px`, height: `${size}px`, borderRadius: `${size / 2}px ${size / 2}px ${size / 2}px 4px`, background: x.color, color: x.dark ? '#1B2A33' : '#FFFFFF',
          border: x.selected ? '3px solid #1B2A33' : '2px solid #FFFFFF', font: '700 13px system-ui, sans-serif', cursor: 'pointer', padding: '0', boxShadow: '0 1px 4px rgba(0,0,0,.3)' });
        b.onclick = () => pick.current(x.id);
        new ml.Marker({ element: b, anchor: 'bottom-left' }).setLngLat([x.lng, x.lat]).addTo(map);
      }
    }).catch(() => {});
    return () => { gone = true; map?.remove(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!GOONG_KEY) return <SchematicServiceMap {...p} />;
  return <View ref={box} style={[height ? { height } : { flex: 1 }, { overflow: 'hidden', backgroundColor: c.sunk }]} />;
}
