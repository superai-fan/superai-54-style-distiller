import { useState } from 'react'
import {
  BookmarkPlus,
  Activity,
  ChevronDown,
  Download,
  Fingerprint,
  Maximize2,
  MessagesSquare,
  ScanText,
  Table2,
  AudioLines,
} from 'lucide-react'
import { blueprint, dimensions, hooks, type Card, type Metrics } from './engine'
import type { T } from './samples'

export function download(name: string, content: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([content], {
      type: name.endsWith('json') ? 'application/json' : 'text/plain;charset=utf-8',
    }),
  )
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
export function exportCard(card: Card, t: T) {
  download(
    'StyleDNA.json',
    JSON.stringify(
      {
        ...card,
        dimensions: Object.fromEntries(dimensions(t).map((k, i) => [k, card.metrics.profile[i]])),
        hook: hooks(t)[card.metrics.opening],
        blueprint: card.rule || blueprint(card.metrics, t),
      },
      null,
      2,
    ),
  )
}

const point = (i: number, r: number) => [
  210 + Math.sin((i * Math.PI * 2) / 5) * r,
  147 - Math.cos((i * Math.PI * 2) / 5) * r,
]
export function Radar({ m, t }: { m: Metrics; t: T }) {
  const [hover, setHover] = useState<number>()
  const labels = dimensions(t)
  const polygon = (v: number[]) => v.map((r, i) => point(i, r).join(',')).join(' ')
  return (
    <svg
      className="radar"
      viewBox="0 0 420 277"
      role="group"
      aria-label={t('文风雷达图', 'Style radar')}
    >
      <defs>
        <radialGradient id="radar-fill">
          <stop stopColor="#0ce8ee" stopOpacity=".08" />
          <stop offset="1" stopColor="#0ed9f8" stopOpacity=".39" />
        </radialGradient>
      </defs>
      {[1, 2, 3, 4, 5].map((n) => (
        <polygon
          key={n}
          points={polygon(Array(5).fill(n * 21))}
          fill="none"
          stroke={n === 5 ? '#435360' : '#34414d'}
          strokeDasharray={n === 5 ? undefined : '3 3'}
        />
      ))}
      {labels.map((label, i) => {
        const [x, y] = point(i, 105)
        return <line key={label} x1="210" y1="147" x2={x} y2={y} stroke="#34414d" />
      })}
      <polygon
        points={polygon(m.profile.map((x) => x * 1.05))}
        stroke="#10AECC"
        strokeWidth="2.2"
        fill="url(#radar-fill)"
      />
      {labels.map((label, i) => {
        const [x, y] = point(i, m.profile[i] * 1.05),
          tx = [210, 354, 298, 122, 66][i],
          ty = [13, 104, 250, 250, 104][i]
        return (
          <g
            key={label}
            tabIndex={0}
            role="img"
            aria-label={`${label} ${m.profile[i]}/100`}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(undefined)}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(undefined)}
          >
            <circle cx={x} cy={y} r="15" fill="transparent" />
            <circle
              cx={x}
              cy={y}
              r={hover === i ? 6 : 4}
              fill="#22D3EE"
              stroke="#c3fbff"
              strokeWidth="1.4"
              className="node"
            />
            <text textAnchor="middle" x={tx} y={ty} fill="#c3c9d3" fontSize="13">
              {label}
            </text>
            <text textAnchor="middle" x={tx} y={ty + 20} fill="white" fontSize="16" fontWeight="600">
              {m.profile[i]}
            </text>
          </g>
        )
      })}
      {hover !== undefined && (
        <g pointerEvents="none">
          <rect x="142" y="131" width="136" height="30" fill="#090e16" rx="6" stroke="#425263" />
          <text x="210" y="151" fontSize="13" fill="white" textAnchor="middle">
            {labels[hover]} · {m.profile[hover]}/100
          </text>
        </g>
      )}
    </svg>
  )
}

export function Details({ card, t }: { card: Card; t: T }) {
  const m = card.metrics
  return (
    <div className="details">
      <dl>
        {[
          [t('平均句长', 'Avg. sentence'), m.avg + t(' 字', ' chars')],
          [t('短句占比 (≤12 字)', 'Short (≤12 chars)'), m.short + '%'],
          [t('开篇钩子', 'Opening'), hooks(t)[m.opening]],
          [t('段落节奏', 'Cadence'), m.perParagraph + t(' 句 / 段', ' sent. / ¶')],
          [t('温暖指数', 'Warmth'), m.warmth],
          [t('犀利指数', 'Sharpness'), m.sharpness],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h4>{t('高频词组', 'Frequent phrases')}</h4>
      <div className="flex flex-wrap gap-2">
        {m.phrases.map(([p, n]) => (
          <span className="chip" key={p}>
            {p} × {n}
          </span>
        ))}
        {!m.phrases.length && '—'}
      </div>
      <h4>{t('提示词蓝图', 'Prompt blueprint')}</h4>
      <p>{card.rule || blueprint(m, t)}</p>
      <details>
        <summary>
          {t('段落字数序列', 'Characters by paragraph')} <ChevronDown size={14} />
        </summary>
        <p>{m.cadence.join(' · ')}</p>
      </details>
    </div>
  )
}

export function Profile({
  card,
  t,
  inspect,
  save,
  dirty,
}: {
  dirty: boolean
  card: Card
  t: T
  inspect: () => void
  save: () => void
}) {
  const [table, setTable] = useState(false)
  const m = card.metrics
  return (
    <section className={dirty ? 'panel profile dirty' : 'panel profile'}>
      <div className="sectionHead">
        <Fingerprint className="lime" />
        <h2>{t('文风 DNA 卡片', 'Style DNA card')}</h2>
        <div className="ml-auto flex gap-1">
          <button
            className="icon"
            title={table ? t('雷达图', 'Radar') : t('数据表', 'Data table')}
            onClick={() => setTable(!table)}
          >
            {table ? <Activity /> : <Table2 />}
          </button>
          <button className="icon" title={t('查看完整分析', 'Full analysis')} onClick={inspect}>
            <Maximize2 />
          </button>
        </div>
      </div>
      <div
        className="plot"
        data-message={t('上次结果 · 重新蒸馏以更新', 'Previous result · Distill again to update')}
      >
        {table ? (
          <table aria-label={t('文风维度', 'Style dimensions')}>
            <tbody>
              {dimensions(t).map((label, i) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{m.profile[i]} / 100</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Radar m={m} t={t} />
        )}
      </div>
      <button className="metrics" onClick={inspect} title={t('查看完整分析', 'Full analysis')}>
        <span>
          <small>
            <ScanText />
            {t('平均句长', 'Avg. length')}
          </small>
          <b>
            {m.avg} <em>{t('字', 'chars')}</em>
          </b>
        </span>
        <span>
          <small>
            <AudioLines />
            {t('短句占比', 'Short ratio')}
          </small>
          <b>
            {m.short}
            <em> %</em>
          </b>
        </span>
        <span>
          <small>
            <MessagesSquare />
            {t('开篇钩子', 'Opening')}
          </small>
          <b>{hooks(t)[m.opening]}</b>
        </span>
      </button>
      <div className="actions">
        <button className="secondary" onClick={save}>
          <BookmarkPlus />
          {t('保存到风格库', 'Save to library')}
        </button>
        <button className="secondary" onClick={() => exportCard(card, t)}>
          <Download />
          {t('导出 JSON', 'Export JSON')}
        </button>
      </div>
    </section>
  )
}
