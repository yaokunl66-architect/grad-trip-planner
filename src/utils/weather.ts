import { useEffect, useState } from 'react'
import { addDays, diffDays } from './date'

/** 天气 Provider：Open-Meteo（免费、无需密钥、支持跨域）。行程在 16 天内用预报，否则用去年同期实测。 */
export interface DayWeather { date: string; code: number; tMax: number; tMin: number; rain: number }
export interface WeatherResult { kind: 'forecast' | 'history'; days: DayWeather[] }

const cache = new Map<string, Promise<DayWeather[]>>()
async function fetchDaily(url: string, rainKey: string): Promise<DayWeather[]> {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).catch(() => fetch(url)).then(r => r.ok ? r : fetch(url)).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() }).then(j => {
      const d = j.daily
      return (d.time as string[]).map((t, i) => ({ date: t, code: d.weather_code[i], tMax: Math.round(d.temperature_2m_max[i]), tMin: Math.round(d.temperature_2m_min[i]), rain: d[rainKey][i] ?? 0 }))
    }).catch(e => { cache.delete(url); throw e }))
  }
  return cache.get(url)!
}

export function forecastUrl(lat: number, lng: number) {
  return `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FShanghai&forecast_days=7`
}

export async function tripWeather(lat: number, lng: number, start: string, days: number, today = new Date().toISOString().slice(0, 10)): Promise<WeatherResult> {
  const end = addDays(start, days - 1)
  const ahead = diffDays(today, start)
  if (ahead >= 0 && ahead + days <= 16) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FShanghai&start_date=${start}&end_date=${end}`
    return { kind: 'forecast', days: await fetchDaily(url, 'precipitation_probability_max') }
  }
  // 去年同期：把年份推到今天之前最近的一年
  let shift = 1
  while (addDays(end, -365 * shift) >= today) shift++
  const s = String(+start.slice(0, 4) - shift) + start.slice(4), e = String(+end.slice(0, 4) - shift) + end.slice(4)
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lng}&start_date=${s}&end_date=${e}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FShanghai`
  return { kind: 'history', days: await fetchDaily(url, 'precipitation_sum') }
}

export async function nowForecast(lat: number, lng: number) { return fetchDaily(forecastUrl(lat, lng), 'precipitation_probability_max') }

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [st, setSt] = useState<{ data?: T; error?: boolean; loading: boolean }>({ loading: true })
  useEffect(() => {
    let alive = true
    setSt({ loading: true })
    fn().then(data => alive && setSt({ data, loading: false })).catch(() => alive && setSt({ error: true, loading: false }))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return st
}

/** WMO 天气代码 → 中文 + 图标名 */
export function wmo(code: number): { label: string; icon: 'sun' | 'cloud-sun' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'storm' | 'snow' } {
  if (code === 0) return { label: '晴', icon: 'sun' }
  if (code <= 2) return { label: '多云', icon: 'cloud-sun' }
  if (code === 3) return { label: '阴', icon: 'cloud' }
  if (code <= 48) return { label: '雾', icon: 'fog' }
  if (code <= 57) return { label: '毛毛雨', icon: 'drizzle' }
  if (code <= 67 || (code >= 80 && code <= 82)) return { label: code >= 80 ? '阵雨' : '雨', icon: 'rain' }
  if (code <= 77 || code === 85 || code === 86) return { label: '雪', icon: 'snow' }
  return { label: '雷阵雨', icon: 'storm' }
}
