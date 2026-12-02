import { useMemo } from 'react'

export function getCurrentSeason() {
  const now = new Date()
  const m = now.getMonth() + 1 // 1-12
  const d = now.getDate()

  if (m === 12) {
    return {
      id: 'winter',
      label: 'เหมันต์และคริสต์มาส',
      symbols: ['❄', '✦', '·'],
      colors: ['#e2e8f0', '#bae6fd', '#fde68a'],
      count: 24,
    }
  }
  if (m === 1 && d <= 7) {
    return {
      id: 'newyear',
      label: 'แสงดาวรับปีใหม่',
      symbols: ['✦', '✧', '⋆'],
      colors: ['#fbbf24', '#fde68a', '#f59e0b'],
      count: 22,
    }
  }
  if (m === 2 && d >= 10 && d <= 16) {
    return {
      id: 'valentine',
      label: 'กลีบกุหลาบแห่งความทรงจำ',
      symbols: ['♥', '✿', '✦'],
      colors: ['#fb7185', '#fda4af', '#f43f5e'],
      count: 18,
    }
  }
  if (m === 4 && d === 1) {
    return {
      id: 'aprilfools',
      label: 'วันแห่ง The Fool',
      symbols: ['✦', '❖', '✧'],
      colors: ['#fbbf24', '#c084fc', '#f59e0b'],
      count: 22,
    }
  }
  if (m === 4 && d >= 12 && d <= 16) {
    return {
      id: 'songkran',
      label: 'หยาดน้ำสงกรานต์',
      symbols: ['💧', '✦', '·'],
      colors: ['#38bdf8', '#7dd3fc', '#bae6fd'],
      count: 20,
    }
  }
  if (m === 6) {
    return {
      id: 'pride',
      label: 'ประกายแสงแห่งมิถุนายน',
      symbols: ['✦', '✧', '·'],
      colors: ['#fb7185', '#fbbf24', '#34d399', '#60a5fa', '#c084fc'],
      count: 22,
    }
  }
  if (m === 10 && d >= 25) {
    return {
      id: 'halloween',
      label: 'คืนหลอนใต้แสงจันทร์แดง',
      symbols: ['✦', '🕯', '·'],
      colors: ['#fb923c', '#f87171', '#c084fc'],
      count: 20,
    }
  }

  return {
    id: 'mist',
    label: 'สายหมอกสีเทา',
    symbols: ['·', '✦', '✧'],
    colors: ['#94a3b8', '#cbd5e1', '#d97706'],
    count: 18,
  }
}

export default function SeasonalOverlay({ enabled }) {
  const season = useMemo(() => getCurrentSeason(), [])

  const particles = useMemo(() => {
    return Array.from({ length: season.count }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280
      const rand1 = seed / 233280
      const rand2 = ((i * 4253 + 12345) % 1000) / 1000
      const rand3 = ((i * 7919 + 3331) % 1000) / 1000

      return {
        id: i,
        left: `${Math.round(rand1 * 98)}%`,
        symbol: season.symbols[i % season.symbols.length],
        color: season.colors[i % season.colors.length],
        size: `${Math.round(10 + rand2 * 10)}px`,
        duration: `${(10 + rand3 * 12).toFixed(1)}s`,
        delay: `-${(rand2 * 18).toFixed(1)}s`,
        drift: `${Math.round((rand1 - 0.5) * 80)}px`,
        opacity: (0.25 + rand3 * 0.4).toFixed(2),
      }
    })
  }, [season])

  if (!enabled) return null

  return (
    <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="seasonal-particle"
          style={{
            left: p.left,
            color: p.color,
            fontSize: p.size,
            animationDuration: p.duration,
            animationDelay: p.delay,
            '--p-drift': p.drift,
            '--p-opacity': p.opacity,
          }}
        >
          {p.symbol}
        </span>
      ))}
    </div>
  )
}