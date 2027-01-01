export type Pin = { id: string; lat: number; lng: number; color: string; letter: string; label: string; dark?: boolean; selected?: boolean };
export type ServiceMapProps = { pins: Pin[]; onPick: (id: string) => void; height?: number };
