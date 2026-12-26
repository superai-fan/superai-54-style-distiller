import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronRight,
  Dna,
  FolderHeart,
  Globe2,
  LockKeyhole,
  PenTool,
  Plus,
  Scale,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Unplug,
} from 'lucide-react'
import { examples, names, type Sample, type T } from './samples'
import { analyze, generate, type Card } from './engine'
import { Helix, Mark } from './Art'
import { Profile } from './Profile'
import { Importer, Queue, type Job } from './Workspace'
import { icons, Library, Score, Writer, type Inputs } from './Library'
import { CardForm, emptySettings, Inspect, Modal, Preferences, SampleForm } from './Dialogs'
import { BridgeClient, type BridgeEvent } from './api/client'

type Popup =
  | { type: 'inspect' | 'edit' | 'delete'; card: Card }
  | { type: 'sample'; index: number }
  | { type: 'settings' | 'presets' }
type Result =
  { type: 'distill'; card: Card } | { type: 'generate' | 'compare'; card: Card; draft: string }
const storageKey = 'studio.custom.v1'
function savedCards(): Card[] {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '[]')
    return Array.isArray(data)
      ? data.filter((c) => c?.id?.startsWith('custom') && Array.isArray(c?.metrics?.profile))
      : []
  } catch {
    return []
  }
}
const firstJob: Job = { id: 0, type: 'distill', count: 3, percent: 100 }
export default function App() {
  const [english, setLanguage] = useState(false)
  const t = useMemo<T>(() => (zh, en) => (english ? en : zh), [english])
  const product = t('SuperAI 爆款文风蒸馏器', 'SuperAI StyleDNA Studio')
  const [live, setLive] = useState(false)
  const [settings, configure] = useState(emptySettings)
  const [view, page] = useState(0)
  const [popup, show] = useState<Popup | null>(null)
  const [notice, notify] = useState('')
  const [custom, setCustom] = useState<Card[]>(savedCards)
  const presets = useMemo(
    () =>
      names(t).map((name, kind): Card => ({
        id: 'demo' + kind,
        name,
        kind,
        metrics: analyze(examples(t, kind)),
      })),
    [t],
  )
  const [kind, pick] = useState(0)
  const [edits, edit] = useState<Sample[] | null>(null)
  const samples = useMemo(() => edits ?? examples(t, kind), [edits, t, kind])
  const [dirty, setDirty] = useState(false)
  const [output, setOutput] = useState<Card | null>(null)
  // Localize the built-in result label, not a user's text or saved card name.
  function localizeResult(c: Card): Card {
    if (c.id !== 'result') return c
    const own = c.name === '我的文风' || c.name === 'My style'
    return {
      ...c,
      name: own ? t('我的文风', 'My style') : presets[c.kind].name + t(' · 蒸馏', ' · Extracted'),
    }
  }
  const profile = output ? localizeResult(output) : presets[kind]
  const [style, choose] = useState('demo0')
  const options = [...presets, ...custom, ...(output ? [profile] : [])]
  const chosen = options.find((c) => c.id === style) ?? presets[0]
  const [params, setParams] = useState<Partial<Inputs>>({})
  const inputs = {
    topic: t('如何找回专注力', 'Reclaiming focus'),
    audience: t('忙碌的职场人', 'Busy professionals'),
    length: 250,
    ...params,
  }
  function change(next: Inputs) {
    const patch = { ...params }
    if (next.topic !== inputs.topic) patch.topic = next.topic
    if (next.audience !== inputs.audience) patch.audience = next.audience
    setParams({ ...patch, length: next.length })
  }
  const [draft, setDraft] = useState('')
  const [jobs, setJobs] = useState<Job[]>([firstJob])
  const history = useRef(new Map<number, Result>())
  const nextId = useRef(1)
  const timer = useRef<number>()
  const liveClient = useRef(new BridgeClient())
  const liveCleanup = useRef<(() => void) | null>(null)
  const bridgeIds = useRef(new Map<number, string>())
  const [liveConnected, setLiveConnected] = useState(false)
  const busy = jobs[0].percent < 100 && !jobs[0].cancelled
  const titles = [
    t('文风蒸馏', 'Style distillation'),
    t('风格库', 'Style library'),
    t('仿写生成', 'Draft studio'),
    t('贴合度对比', 'Style comparison'),
  ]
  const captions = [
    t(
      '导入 3–10 篇参考文章，提炼专属文风 DNA。',
      'Extract your style DNA from 3–10 reference articles.',
    ),
    t('管理文风卡片，复用你的创作风格。', 'Organize and reuse your style cards.'),
    t('选择一种文风，为新主题生成初稿。', 'Apply a style to a new topic.'),
    t('对比原文与仿写的句式、节奏和开篇。', 'Compare sentence lengths, rhythm and openings.'),
  ]
  useEffect(() => {
    document.title = product
    document.documentElement.lang = english ? 'en' : 'zh-CN'
  }, [product, english])
  useEffect(() => () => { window.clearInterval(timer.current); liveCleanup.current?.() }, [])
  useEffect(() => {
    if (!live) { setLiveConnected(false); return }
    void liveClient.current.health().then(() => setLiveConnected(true)).catch(() => {
      setLiveConnected(false)
      notify(t('实时服务未连接，已保留离线演示。', 'Live service unavailable; demo remains available.'))
    })
  }, [live, t])
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => notify(''), 2400)
      return () => clearTimeout(id)
    }
  }, [notice])
  function navigate(i: number) {
    page(i)
    window.scrollTo?.({ top: 0 })
  }
  function persist(cards: Card[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cards))
      setCustom(cards)
      show(null)
      notify(t('风格库已更新', 'Library updated'))
    } catch {
      notify(t('本地存储不可用', 'Local storage unavailable'))
    }
  }
  function newCard(c: Card) {
    show({
      type: 'edit',
      card: { ...c, id: 'custom' + Date.now(), name: c.name + t(' · 副本', ' · Copy') },
    })
  }
  function selectDemo(i: number) {
    if (
      edits &&
      edits.length &&
      !window.confirm(t('使用示例替换当前样本？', 'Replace current samples with this example?'))
    )
      return
    pick(i)
    edit(null)
    setDirty(false)
    setOutput(null)
    choose(presets[i].id)
    show(null)
    navigate(0)
  }
  function display(result: Result) {
    if (result.type === 'distill') show({ type: 'inspect', card: localizeResult(result.card) })
    else {
      setDraft(result.draft)
      choose(result.card.id)
      navigate(result.type === 'generate' ? 2 : 3)
    }
  }
  function run(type: Job['type']) {
    if (busy) return
    const id = nextId.current++
    if (live && liveConnected) {
      const bridgeType = type === 'distill' ? 'distill_dna' : type === 'generate' ? 'generate_draft' : 'score_fit'
      const input = type === 'distill'
        ? { samples }
        : type === 'generate'
          ? { styleId: chosen.id, topic: inputs.topic, audience: inputs.audience, length: inputs.length }
          : { styleId: chosen.id, draft }
      const job: Job = { type, id, percent: 0, count: type === 'distill' ? samples.length : undefined }
      setJobs((old) => [job, ...old.slice(0, 4)])
      void liveClient.current.createJob(bridgeType, input).then(({ job: remote }) => {
        bridgeIds.current.set(id, remote.id)
        liveCleanup.current?.()
        liveCleanup.current = liveClient.current.events(remote.id, (event: BridgeEvent) => {
          const progress = Number(event.data.progress ?? (event.data.job as { progress?: number } | undefined)?.progress ?? 0)
          if (event.event === 'progress') setJobs((old) => [{ ...job, percent: Math.min(100, progress) }, ...old.slice(1)])
          if (event.event === 'cancelled') setJobs((old) => [{ ...job, cancelled: true }, ...old.slice(1)])
          if (event.event === 'completed') {
            setJobs((old) => [{ ...job, percent: 100 }, ...old.slice(1)])
            const result: Result = type === 'distill'
              ? { type, card: { ...presets[kind], id: 'result', name: edits ? t('我的文风', 'My style') : presets[kind].name + t(' · 蒸馏', ' · Extracted'), metrics: analyze(samples) } }
              : { type, card: chosen, draft: type === 'generate' ? generate(chosen, inputs.topic.trim(), inputs.audience.trim(), inputs.length * (english ? 3 : 1), t) : draft }
            if (result.type === 'distill') setOutput(result.card)
            if (result.type !== 'distill') setDraft(result.draft)
            history.current.set(id, result)
            notify(t('任务已完成', 'Job complete'))
          }
        }, () => notify(t('实时事件流已断开', 'Live event stream disconnected')))
      }).catch(() => { setLiveConnected(false); setLive(false); notify(t('实时服务不可用，已切换演示模式。', 'Live service unavailable; switched to demo mode.')) })
      return
    }
    const job: Job = { type, id, percent: 4, count: type === 'distill' ? samples.length : undefined }
    setJobs((old) => [job, ...old.slice(0, 4)])
    const start = Date.now()
    timer.current = window.setInterval(() => {
      const percent = Math.min(100, 4 + Math.floor((Date.now() - start) / 25))
      setJobs((old) => [{ ...job, percent }, ...old.slice(1)])
      if (percent < 100) return
      window.clearInterval(timer.current)
      let result: Result
      if (type === 'distill') {
        const card = {
          ...presets[kind],
          id: 'result',
          name: edits ? t('我的文风', 'My style') : presets[kind].name + t(' · 蒸馏', ' · Extracted'),
          metrics: analyze(samples),
        }
        result = { type, card }
        setDirty(false)
        setOutput(card)
        choose(card.id)
      } else {
        const text =
          type === 'generate'
            ? generate(
                chosen,
                inputs.topic.trim(),
                inputs.audience.trim(),
                inputs.length * (english ? 3 : 1),
                t,
              )
            : draft
        setDraft(text)
        result = { type, card: chosen, draft: text }
        if (type === 'compare') page(3)
      }
      history.current.set(id, result)
      history.current.delete(id - 5)
      notify(t('任务已完成', 'Job complete'))
    }, 100)
  }
  function inspect(card: Card) {
    show({ type: 'inspect', card })
  }
  const close = () => show(null)
  const create = () => newCard(profile)
  const settingsButton = () => show({ type: 'settings' })
  const popupTitle =
    popup?.type === 'settings'
      ? t('设置', 'Settings')
      : popup?.type === 'sample'
        ? t('参考文章', 'Reference article')
        : popup?.type === 'inspect'
          ? popup.card.name
          : popup?.type === 'edit'
            ? t('编辑风格卡片', 'Edit style card')
            : popup?.type === 'delete'
              ? t('删除风格卡片？', 'Delete style card?')
              : t('加载示例', 'Load example')
  const presetButtons = presets.map((c, i) => {
    const Icon = icons[i]
    return (
      <button className="presetItem" key={c.id} disabled={busy} onClick={() => selectDemo(i)}>
        <span className={'preset p' + i}>
          <Icon />
        </span>
        {c.name}
        {view === 0 && kind === i && !edits ? (
          <Check className="ml-auto lime" />
        ) : (
          <ChevronRight className="ml-auto" />
        )}
      </button>
    )
  })
  return (
    <div className="app">
      <header>
        <div className="brand">
          <Mark />
          <span>{product}</span>
        </div>
        <div className="controls">
          <div className="mode" role="group" aria-label={t('运行模式', 'Mode')}>
            <button aria-pressed={!live} disabled={busy} onClick={() => setLive(false)}>
              <i className="dot" />
              {t('演示', 'Demo')}
            </button>
            <button disabled={busy} aria-pressed={live} onClick={() => setLive(true)}>
              {t('实时', 'Live')}
            </button>
          </div>
          <span className="divider" />
          <button
            className="language"
            aria-label="中文 / EN"
            aria-pressed={english}
            disabled={busy}
            onClick={() => {
              setLanguage(!english)
              notify('')
            }}
          >
            <Globe2 />
            <span className={!english ? 'active' : ''}>中文</span>/
            <span className={english ? 'active' : ''}>EN</span>
          </button>
          <button className="settings" aria-label={t('设置', 'Settings')} onClick={settingsButton}>
            <Settings2 />
            <span>{t('设置', 'Settings')}</span>
          </button>
        </div>
      </header>
      <div className="shell">
        <aside>
          <h3>{t('工作流程', 'Workflow')}</h3>
          <nav aria-label={t('工作流程', 'Workflow')}>
            {[Dna, FolderHeart, PenTool, Scale].map((Icon, i) => (
              <button key={i} aria-current={i === view ? 'page' : undefined} onClick={() => navigate(i)}>
                <Icon />
                {titles[i]}
                {i === view && <ChevronRight className="ml-auto" />}
              </button>
            ))}
          </nav>
          <div className="sidePresets">
            <h3>
              {t('示例风格', 'Example styles')}
              <button className="icon" title={t('新建风格', 'New style')} onClick={create}>
                <Plus />
              </button>
            </h3>
            {presetButtons}
          </div>
          <div className="privacy">
            <ShieldCheck />
            <div>
              <b>{t('本地隐私保护', 'Local privacy')}</b>
              <p>{t('样本仅在本地处理', 'Samples stay on device')}</p>
            </div>
          </div>
        </aside>
        <main>
          <div className="content">
            <section className="hero">
              <Helix />
              <div>
                <h1>{titles[view]}</h1>
                <p>{captions[view]}</p>
              </div>
            </section>
            {live && (
              <div className="banner">
                <Unplug />
                {liveConnected
                  ? t('实时桥接已连接，任务将通过 SSE 返回进度。', 'Live bridge connected; progress arrives over SSE.')
                  : t('实时服务未连接，可继续使用离线演示。', 'Live service disconnected; offline demo remains available.')}
                <button onClick={() => setLive(false)}>{t('返回演示', 'Use demo')}</button>
              </div>
            )}
            {view === 0 && (
              <>
                <button className="mobilePresets secondary" onClick={() => show({ type: 'presets' })}>
                  <SlidersHorizontal />
                  {t('加载示例', 'Load example')}
                </button>
                <div className="workgrid">
                  <Importer
                    t={t}
                    samples={samples}
                    busy={!!busy}
                    setSamples={(s) => {
                      edit(s)
                      setDirty(true)
                    }}
                    edit={(index) => show({ type: 'sample', index })}
                    run={() => run('distill')}
                  />
                  <Profile
                    dirty={dirty}
                    card={profile}
                    t={t}
                    inspect={() => inspect(profile)}
                    save={create}
                  />
                </div>
              </>
            )}
            {view === 1 && (
              <Library
                cards={[...presets, ...custom]}
                t={t}
                select={(c) => {
                  choose(c.id)
                  navigate(2)
                }}
                inspect={inspect}
                create={create}
                edit={(card) => show({ type: 'edit', card })}
                copy={newCard}
                remove={(card) => show({ type: 'delete', card })}
              />
            )}
            {view === 2 && (
              <Writer
                t={t}
                cards={options}
                chosen={chosen}
                choose={choose}
                inputs={inputs}
                change={change}
                draft={draft}
                setDraft={setDraft}
                run={() => run('generate')}
                score={() => run('compare')}
                busy={!!busy}
              />
            )}
            {view === 3 && (
              <>
                <div className="workgrid compare">
                  <section className="panel fields">
                    <h2>{t('原文风格', 'Original style')}</h2>
                    <select
                      aria-label={t('风格', 'Style')}
                      value={chosen.id}
                      onChange={(e) => choose(e.target.value)}
                    >
                      {options.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <p
                      className="excerpt"
                      tabIndex={0}
                      role="region"
                      aria-label={t('原文摘录', 'Source excerpt')}
                    >
                      {chosen.id.startsWith('demo')
                        ? examples(t, chosen.kind)[0].body
                        : chosen.id === 'result'
                          ? samples[0]?.body
                          : chosen.rule ||
                            t(
                              '按已保存的特征进行评分，不存储原文。',
                              'Using saved style features. Source text is not stored.',
                            )}
                    </p>
                  </section>
                  <section className="panel fields">
                    <h2>{t('仿写文本', 'Draft text')}</h2>
                    <textarea
                      aria-label={t('仿写文本', 'Draft text')}
                      value={draft}
                      placeholder={t(
                        '粘贴文本进行实时评分，或前往仿写生成初稿。',
                        'Paste text for instant scoring or open the draft studio.',
                      )}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                    <button className="secondary" onClick={() => navigate(2)}>
                      {t('前往仿写生成', 'Open draft studio')}
                    </button>
                  </section>
                </div>
                {draft.trim() && (
                  <Score t={t} card={chosen} doc={analyze([{ body: draft, title: '' }])} />
                )}
              </>
            )}
            <Queue
              t={t}
              jobs={jobs}
              cancel={() => {
                window.clearInterval(timer.current)
                const localId = jobs[0]?.id
                const remoteId = bridgeIds.current.get(localId)
                if (liveConnected && remoteId) void liveClient.current.cancel(remoteId).catch(() => undefined)
                setJobs((old) => [{ ...old[0], cancelled: true }, ...old.slice(1)])
              }}
              open={(j) => {
                const r = history.current.get(j.id)
                if (r) display(r)
                else inspect(presets[0])
              }}
            />
            <footer>
              <span>
                <LockKeyhole />
                {live
                  ? liveConnected
                    ? t('已连接 · 仅发送当前任务', 'Connected · Current task only')
                    : t('未连接 · 数据不上传', 'Disconnected · No uploads')
                  : t('离线演示 · 数据不上传', 'Offline demo · No uploads')}
              </span>
              <span>{t('开源驱动：', 'Powered by ')}SuperAI Original (MIT)</span>
            </footer>
          </div>
        </main>
      </div>
      {popup && (
        <Modal title={popupTitle} t={t} close={close}>
          {popup.type === 'settings' && (
            <Preferences
              initial={settings}
              t={t}
              save={(value) => {
                configure(value)
                close()
                notify(t('设置已保存', 'Settings saved'))
              }}
            />
          )}
          {popup.type === 'sample' && (
            <SampleForm
              t={t}
              initial={samples[popup.index] ?? { title: '', body: '' }}
              save={(s) => {
                const next = samples.slice()
                next[popup.index] = s
                edit(next)
                setDirty(true)
                close()
              }}
            />
          )}
          {popup.type === 'inspect' && <Inspect t={t} card={popup.card} />}
          {popup.type === 'edit' && (
            <CardForm
              t={t}
              initial={popup.card}
              save={(card) => persist([card, ...custom.filter((c) => c.id !== card.id)])}
            />
          )}
          {popup.type === 'delete' && (
            <div className="actions">
              <button className="secondary" onClick={close}>
                {t('取消', 'Cancel')}
              </button>
              <button
                className="primary"
                onClick={() => persist(custom.filter((c) => c.id !== popup.card.id))}
              >
                {t('确认删除', 'Delete')}
              </button>
            </div>
          )}
          {popup.type === 'presets' && presetButtons}
        </Modal>
      )}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </div>
  )
}
