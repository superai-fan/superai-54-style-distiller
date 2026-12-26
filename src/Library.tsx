import {
  ArrowRight,
  BookOpenText,
  Copy,
  Download,
  Heart,
  ListChecks,
  Mic,
  PenLine,
  Plus,
  Trash2,
  WandSparkles,
  Scale,
  Lightbulb,
} from 'lucide-react'
import { blueprint, compare, dimensions, hooks, size, type Metrics, type Card } from './engine'
import { download, exportCard } from './Profile'
import type { T } from './samples'

export const icons = [BookOpenText, ListChecks, Heart, Mic]
export function Library({
  t,
  cards,
  select,
  inspect,
  copy,
  edit,
  remove,
  create,
}: {
  t: T
  cards: Card[]
  select: (c: Card) => void
  inspect: (c: Card) => void
  copy: (c: Card) => void
  edit: (c: Card) => void
  remove: (c: Card) => void
  create: () => void
}) {
  return (
    <div className="library grid gap-4 sm:grid-cols-2">
      {cards.map((c) => {
        const Icon = icons[c.kind]
        return (
          <section className="panel" key={c.id}>
            <div className="sectionHead">
              <span className={'preset p' + c.kind}>
                <Icon />
              </span>
              <h2 className="truncate">{c.name}</h2>
              <button
                className="icon ml-auto"
                title={t('复制卡片', 'Duplicate')}
                onClick={() => copy(c)}
              >
                <Copy />
              </button>
              <button
                className="icon"
                title={t('导出 JSON', 'Export JSON')}
                onClick={() => exportCard(c, t)}
              >
                <Download />
              </button>
              {c.id.startsWith('custom') && (
                <>
                  <button className="icon" title={t('编辑', 'Edit')} onClick={() => edit(c)}>
                    <PenLine />
                  </button>
                  <button className="icon" title={t('删除', 'Delete')} onClick={() => remove(c)}>
                    <Trash2 />
                  </button>
                </>
              )}
            </div>
            <button className="inspect" onClick={() => inspect(c)}>
              {c.rule || blueprint(c.metrics, t)}
            </button>
            <div className="actions">
              <button className="secondary" onClick={() => inspect(c)}>
                {t('查看卡片', 'Details')}
              </button>
              <button className="primary" onClick={() => select(c)}>
                {t('使用此风格', 'Use style')} <ArrowRight />
              </button>
            </div>
          </section>
        )
      })}
      <button className="create" onClick={create}>
        <Plus />
        {t('从当前分析新建卡片', 'Create from current analysis')}
      </button>
    </div>
  )
}

export type Inputs = { topic: string; audience: string; length: number }
export function Writer({
  t,
  cards,
  chosen,
  choose,
  inputs,
  change,
  draft,
  setDraft,
  run,
  busy,
  score,
}: {
  t: T
  cards: Card[]
  chosen: Card
  choose: (id: string) => void
  inputs: Inputs
  change: (i: Inputs) => void
  draft: string
  setDraft: (d: string) => void
  run: () => void
  busy: boolean
  score: () => void
}) {
  return (
    <div className="workgrid">
      <section className="panel fields">
        <h2>
          <WandSparkles className="lime" />
          {t('生成参数', 'Draft settings')}
        </h2>
        <label>
          {t('文风 DNA 卡片', 'Style DNA card')}
          <select value={chosen.id} onChange={(e) => choose(e.target.value)}>
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('创作主题', 'Topic')}
          <input
            value={inputs.topic}
            maxLength={100}
            placeholder={t('例：如何找回专注力', 'e.g. How to focus')}
            onChange={(e) => change({ ...inputs, topic: e.target.value })}
          />
        </label>
        <label>
          {t('目标读者', 'Audience')}
          <input
            value={inputs.audience}
            maxLength={80}
            placeholder={t('例：职场新人', 'e.g. New professionals')}
            onChange={(e) => change({ ...inputs, audience: e.target.value })}
          />
        </label>
        <label>
          {t('目标长度', 'Target length')}
          <select
            value={inputs.length}
            onChange={(e) => change({ ...inputs, length: Number(e.target.value) })}
          >
            {[150, 250, 350].map((n) => (
              <option key={n} value={n}>
                {t(`约 ${n} 字`, `~${n * 3} characters`)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="primary wide"
          disabled={!inputs.topic.trim() || !inputs.audience.trim() || busy}
          onClick={run}
        >
          <WandSparkles />
          {t('生成初稿', 'Generate draft')}
        </button>
      </section>
      <section className="panel fields">
        <h2>
          {t('初稿预览', 'Draft preview')}
          <small className="ml-auto">
            {size(draft)} {t('字', 'chars')}
          </small>
        </h2>
        <textarea
          className="flex-1"
          aria-label={t('初稿', 'Draft')}
          placeholder={t(
            '生成的初稿将在这里显示，也可以直接输入文本。',
            'Generate a draft or enter text here.',
          )}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="actions">
          <button
            className="secondary"
            disabled={!draft.trim()}
            onClick={() => download('draft.txt', draft)}
          >
            <Download />
            {t('导出文本', 'Export text')}
          </button>
          <button className="primary" disabled={!draft.trim() || busy} onClick={score}>
            <Scale />
            {t('对比评分', 'Compare')}
          </button>
        </div>
      </section>
    </div>
  )
}

export function Score({ t, card, doc }: { t: T; card: Card; doc: Metrics }) {
  const m = card.metrics,
    { score, delta, longDelta, alignment, rhythm } = compare(m, doc)
  const signed = (n: number) => (n > 0 ? '+' : '') + n
  const tips = [
    !alignment
      ? t(
          `调整首句，使用「${hooks(t)[m.opening]}」开篇。`,
          `Change the opener to: ${hooks(t)[m.opening]}.`,
        )
      : '',
    Math.abs(delta) > 5
      ? delta < 0
        ? t('拆分长句，增加短句。', 'Break longer lines into short sentences.')
        : t('合并相邻短句。', 'Combine neighboring short sentences.')
      : '',
    rhythm < 90
      ? t(
          `每段尝试保留 ${Math.round(m.perParagraph)} 句。`,
          `Try ${Math.round(m.perParagraph)} sentences per paragraph.`,
        )
      : '',
  ].filter(Boolean)
  return (
    <section className="panel scoreboard">
      <div className="sectionHead">
        <h2>{t('风格贴合度', 'Style fit')}</h2>
        <b>{score}%</b>
      </div>
      <table>
        <thead>
          <tr>
            <th>{t('对比维度', 'Dimension')}</th>
            <th>{t('原文', 'Original')}</th>
            <th>{t('仿写', 'Draft')}</th>
            <th>{t('差值 / 贴合度', 'Delta / Fit')}</th>
          </tr>
        </thead>
        <tbody>
          {[
            [t('平均句长', 'Avg. length'), m.avg, doc.avg, signed(+(doc.avg - m.avg).toFixed(1))],
            [
              t('短句占比', 'Short'),
              m.short + '%',
              doc.short + '%',
              signed(delta) + t(' 个百分点', ' pp'),
            ],
            [
              t('长句占比', 'Long'),
              m.long + '%',
              doc.long + '%',
              signed(longDelta) + t(' 个百分点', ' pp'),
            ],
            [
              t('开篇钩子', 'Hook'),
              hooks(t)[m.opening],
              hooks(t)[doc.opening],
              alignment ? t('一致', 'Match') : t('不同', 'Different'),
            ],
            [dimensions(t)[0], m.profile[0], doc.profile[0], rhythm + '%'],
          ].map((row) => (
            <tr key={row[0]}>
              {row.map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        <Lightbulb className="lime" />
        {tips.join(' ') ||
          t(
            '保持当前节奏，检查结尾是否呼应开篇。',
            'Keep the rhythm and connect your closing line to the hook.',
          )}
      </p>
    </section>
  )
}
