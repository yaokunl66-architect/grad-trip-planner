import type { Item } from '../types'

/** 高德地图深链（coordinate=wgs84 让高德自动纠偏） */
export const amapMarker = (i: Item) => `https://uri.amap.com/marker?position=${i.lng},${i.lat}&name=${encodeURIComponent(i.place)}&src=grad-trip&coordinate=wgs84&callnative=1`
export const amapRoute = (a: Item, b: Item) => `https://uri.amap.com/navigation?from=${a.lng},${a.lat},${encodeURIComponent(a.place)}&to=${b.lng},${b.lat},${encodeURIComponent(b.place)}&mode=car&src=grad-trip&coordinate=wgs84&callnative=1`
