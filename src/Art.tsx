import { memo } from 'react'

export function Mark() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">
      <path d="M13 3h22l-5 8H15l-2.6 4H3l5.4-8.6A5.5 5.5 0 0 1 13 3Z" />
      <path d="M10 14h21l-4.8 8H5z" opacity=".78" />
      <path d="M23 33H1l5-8h15l2.6-4H33l-5.4 8.6A5.5 5.5 0 0 1 23 33Z" />
    </svg>
  )
}

// The two strands share a phase, but wind around opposite sides of the axis.
export const Helix = memo(function Helix() {
  const point = (x: number, side: number, offset = 0) => {
    const phase = x / 65 - 0.72 + offset * 0.032
    const wave = Math.sin(phase) * side
    return [
      x + wave * 13,
      90 + 20 * Math.cos(x / 110) - x * 0.023 + (42 + 10 * Math.sin(x / 150)) * wave + offset * 0.93,
    ]
  }
  const path = (side: number, off: number) =>
    Array.from({ length: 153 }, (_, i) => point(i * 5 - 30, side, off).join(',')).join(' ')
  const rand = (n: number) => Math.abs(Math.sin(n * 4678.23) * 4365.67) % 1
  return (
    <svg className="helix" viewBox="0 0 700 165" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="spectrum">
          <stop stopColor="#00beff" />
          <stop offset=".34" stopColor="#25e3ff" />
          <stop offset=".59" stopColor="#42f3cc" />
          <stop offset=".8" stopColor="#b6ff42" />
          <stop offset="1" stopColor="#a3e635" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <pattern id="points" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle r=".8" cx="1" cy="1" fill="#82adb1" opacity=".28" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#points)" />
      <g fill="none" stroke="url(#spectrum)">
        {[-1, 1].map((s) => (
          <g key={s}>
            <polyline points={path(s, 0)} strokeWidth="12" opacity=".42" filter="url(#glow)" />
            {Array.from({ length: 17 }, (_, i) => (
              <polyline
                key={i}
                points={path(s, i - 8)}
                strokeWidth={i === 8 ? 1.8 : 0.7}
                strokeDasharray={i % 3 ? '1 3' : undefined}
                opacity={i === 8 ? 0.95 : 0.34}
              />
            ))}
          </g>
        ))}
      </g>
      {Array.from({ length: 91 }, (_, i) => {
        const [x, y] = point(i * 8, 1),
          [a, b] = point(i * 8, -1),
          color = i < 40 ? '#44eaff' : i < 59 ? '#67ffce' : '#c3ff67'
        return (
          <g key={i} fill={color}>
            <line x1={x} y1={y} x2={a} y2={b} stroke={color} strokeDasharray="1 2" opacity=".52" />
            <circle cx={x} cy={y} r={i % 4 ? 1.5 : 2.7} />
            <circle cx={a} cy={b} r={i % 3 ? 1.3 : 2.5} />
          </g>
        )
      })}
      {Array.from({ length: 430 }, (_, i) => (
        <circle
          key={i}
          cx={rand(i) * 700}
          cy={rand(i + 500) * 165}
          r={rand(i + 900) ** 4 * 1.5 + 0.35}
          fill={rand(i) > 0.66 ? '#c5fb60' : '#49eff1'}
          opacity={rand(i + 1) * 0.8}
        />
      ))}
    </svg>
  )
})

export function Cover({ index }: { index: number }) {
  const i = index % 3
  const colors = [
    ['#668d9b', '#e5efe2', '#7ba398', '#346566', '#132f34'],
    ['#6268aa', '#f5d6ee', '#9b91c4', '#514981', '#201b43'],
    ['#f58256', '#ffe8b6', '#e49166', '#a44834', '#461d2b'],
  ][i]
  return (
    <svg className="cover" viewBox="0 0 100 76" aria-hidden="true">
      <defs>
        <linearGradient id={'sky' + index} x2="0" y2="1">
          <stop stopColor={colors[0]} />
          <stop offset=".68" stopColor={colors[1]} />
          <stop offset="1" stopColor={colors[2]} />
        </linearGradient>
      </defs>
      <rect width="100" height="76" fill={`url(#sky${index})`} />
      <circle cx={[65, 40, 67][i]} cy={[22, 21, 32][i]} r={[10, 11, 14][i]} fill="#fff6d6" />
      <path
        d={
          [
            'M0 19 13 23 24 32 35 28 51 37 72 35 89 26 100 28V48H0Z',
            'M0 34 23 25 39 38 64 21 73 25 82 18 100 34V54H0Z',
            'M0 28 16 30 24 35 46 38 54 43 72 41 91 32 100 33V49H0Z',
          ][i]
        }
        fill={colors[2]}
      />
      <path
        d={
          i === 1
            ? 'M0 43 34 44 47 34 54 36 64 29 78 36 100 24V76H0Z'
            : 'M0 26 14 33 25 34 47 46 63 48 90 38 100 35V50H0Z'
        }
        fill={colors[3]}
      />
      {i !== 1 &&
        Array.from({ length: 12 }, (_, j) => (
          <rect
            key={j}
            y={51 + j * 2}
            x={56 + Math.sin(j * 3) * 13}
            width={Math.sin(j) * 10 + 14}
            height="1"
            fill="white"
            opacity=".56"
          />
        ))}
      <path
        d={i === 1 ? 'M0 35 24 41 47 54 73 59 100 65V76H0Z' : 'M0 39 21 50 36 52 46 57 12 62 60 76H0Z'}
        fill={colors[4]}
      />
      {i !== 2 &&
        Array.from({ length: 17 }, (_, j) => (
          <path
            key={j}
            transform={`translate(${i ? 100 - 3 * j : 3 * j} ${i ? 60 + j * 0.55 : 46 + j * 1.6}) scale(${0.3 + Math.sin(j * 6.8) ** 2 * 0.62})`}
            d="M0 -30 -4 -16 -2 -17 -6 -8 -3 -10 -8 1H8L3 -10 6 -8 2 -17 4 -16Z"
            fill={colors[4]}
          />
        ))}
      {i === 2 && <path d="M74 59h15l-4 3h-9zm7-13v12h-6zm1 2 5 10h-5z" fill={colors[4]} />}
      <path d="M26 15l3 1 3-2m2-3 2 1 2-2" fill="none" stroke="#222634" strokeWidth="1.2" />
    </svg>
  )
}
