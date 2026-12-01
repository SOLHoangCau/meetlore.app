// Lọc lớp bản đồ, tách riêng để kiểm thử không cần react-native.
export type StyleLayer = { id: string; type: string; 'source-layer'?: string };
const POI = /(^|[-_ ])(poi|pois|business|shop|store|restaurant|cafe|food|hotel|lodging|amenity|bank|atm|fuel|parking|commercial|service)s?($|[-_ ])/i;
/** Lớp chữ, biểu tượng của cửa hàng, quán, khách sạn… trên nền bản đồ. Ẩn đi để chỉ Hub nổi bật; đường, tên phố, sông hồ giữ nguyên. */
export const isPoiLayer = (l: StyleLayer) => l.type === 'symbol' && (POI.test(l.id) || /poi|point.?of.?interest/i.test(l['source-layer'] ?? ''));
export function stripPois<T extends { layers: StyleLayer[] }>(style: T): T { return { ...style, layers: style.layers.filter((l) => !isPoiLayer(l)) }; }

