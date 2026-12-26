import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Download, X } from 'lucide-react'
import { blueprint, hooks, type Card } from './engine'
import { Details, exportCard } from './Profile'
import type { Sample, T } from './samples'

export function Modal({
  title,
  children,
  close,
  t,
}: {
  title: string
  children: ReactNode
  close: () => void
  t: T
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal?.()
    if (!node.open) node.setAttribute('open', '')
    return () => node.close?.()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      aria-modal="true"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault()
          dialog.current?.close?.()
          close()
        }
      }}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="modalBody">
        <div className="sectionHead">
          <h2>{title}</h2>
          <button className="icon ml-auto" title={t('关闭', 'Close')} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export type Settings = { base: string; key: string; local: string }
export const emptySettings: Settings = { base: '', key: '', local: '' }
export function Preferences({
  initial,
  t,
  save,
}: {
  initial: Settings
  t: T
  save: (s: Settings) => void
}) {
  const [value, set] = useState(initial)
  return (
    <form
      className="fields"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault()
        save(value)
      }}
    >
      <p>
        {t(
          '兼容接口配置仅在当前页面会话中保留。演示模式不会发送网络请求。',
          'Compatible API settings stay in memory for this page only. Demo mode sends no requests.',
        )}
      </p>
      <label>
        {t('兼容接口地址', 'Compatible Base URL')}
        <input
          type="url"
          placeholder={t('输入兼容接口 Base URL', 'Enter compatible API base URL')}
          value={value.base}
          onChange={(e) => set({ ...value, base: e.target.value })}
        />
      </label>
      <label>
        {t('接口密钥', 'API Key')}
        <input
          type="password"
          placeholder={t('输入 API Key', 'Enter API key')}
          autoComplete="new-password"
          value={value.key}
          onChange={(e) => set({ ...value, key: e.target.value })}
        />
      </label>
      <label>
        {t('本地上游地址', 'Local Upstream URL')}
        <input
          type="url"
          placeholder={t('输入本地上游 URL', 'Enter local upstream URL')}
          value={value.local}
          onChange={(e) => set({ ...value, local: e.target.value })}
        />
      </label>
      <button className="primary">{t('保存设置', 'Save settings')}</button>
    </form>
  )
}
export function SampleForm({ initial, t, save }: { initial: Sample; t: T; save: (s: Sample) => void }) {
  const [value, set] = useState(initial)
  return (
    <form
      className="fields"
      onSubmit={(e) => {
        e.preventDefault()
        save({ title: value.title.trim() || value.body.trim().slice(0, 25), body: value.body.trim() })
      }}
    >
      <label>
        {t('文章标题', 'Article title')}
        <input
          value={value.title}
          placeholder={t('留空则取文章首行', 'Defaults to the opening words')}
          maxLength={100}
          onChange={(e) => set({ ...value, title: e.target.value })}
        />
      </label>
      <label>
        {t('正文', 'Article')}
        <textarea
          autoFocus
          rows={9}
          maxLength={500000}
          value={value.body}
          placeholder={t('请粘贴原创或已获授权的文章', 'Paste your own or licensed text')}
          onChange={(e) => set({ ...value, body: e.target.value })}
        />
      </label>
      <button disabled={!value.body.trim()} className="primary">
        {t('保存样本', 'Save sample')}
      </button>
    </form>
  )
}
export function CardForm({ initial, t, save }: { initial: Card; t: T; save: (s: Card) => void }) {
  const [value, set] = useState(initial)
  const m = value.metrics
  return (
    <form
      className="fields"
      onSubmit={(e) => {
        e.preventDefault()
        save({ ...value, name: value.name.trim() })
      }}
    >
      <label>
        {t('风格名称', 'Style name')}
        <input
          autoFocus
          value={value.name}
          maxLength={60}
          onChange={(e) => set({ ...value, name: e.target.value })}
        />
      </label>
      <label>
        {t('开篇钩子', 'Opening hook')}
        <select
          value={m.opening}
          onChange={(e) => set({ ...value, metrics: { ...m, opening: +e.target.value } })}
        >
          {hooks(t).map((h, i) => (
            <option key={i} value={i}>
              {h}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('短句占比', 'Short sentence ratio')} · {m.short}%
        <input
          type="range"
          value={m.short}
          onChange={(e) =>
            set({
              ...value,
              metrics: {
                ...m,
                short: +e.target.value,
                long: Math.min(m.long, 100 - Number(e.target.value)),
              },
            })
          }
        />
      </label>
      <label>
        {t('提示词蓝图', 'Prompt blueprint')}
        <textarea
          rows={4}
          value={value.rule ?? blueprint(m, t)}
          onChange={(e) => set({ ...value, rule: e.target.value })}
        />
      </label>
      <button className="primary" disabled={!value.name.trim()}>
        {t('保存卡片', 'Save card')}
      </button>
    </form>
  )
}
export function Inspect({ card, t }: { card: Card; t: T }) {
  return (
    <>
      <Details card={card} t={t} />
      <button className="secondary wide" onClick={() => exportCard(card, t)}>
        <Download />
        {t('导出 JSON', 'Export JSON')}
      </button>
    </>
  )
}
