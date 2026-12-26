import { useRef, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  ClipboardPaste,
  FileText,
  Files,
  FlaskConical,
  ListTodo,
  LoaderCircle,
  Pencil,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react'
import { Cover } from './Art'
import type { Sample, T } from './samples'
import { size } from './engine'

export function Importer({
  samples,
  t,
  setSamples,
  edit,
  run,
  busy,
}: {
  samples: Sample[]
  t: T
  setSamples: (s: Sample[]) => void
  edit: (i: number) => void
  run: () => void
  busy: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, showError] = useState<'format' | 'size' | 'read' | null>(null)
  const [loading, load] = useState(false)
  async function upload(files: File[]) {
    if (!files.length) return
    if (files.length + samples.length > 10 || files.some((f) => f.size > 500000))
      return showError('size')
    if (files.some((f) => !/\.(txt|md)$/i.test(f.name))) return showError('format')
    load(true)
    try {
      const added = await Promise.all(
        files.map(async (f) => ({
          title: f.name.replace(/\.[^.]+$/, ''),
          body: (await f.text()).trim(),
        })),
      )
      if (added.some((s) => !s.body)) throw Error()
      setSamples([...samples, ...added])
      showError(null)
    } catch {
      showError('read')
    } finally {
      load(false)
    }
  }
  return (
    <section
      className="panel importer"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        if (!busy && !loading) void upload([...e.dataTransfer.files])
      }}
    >
      <div className="sectionHead">
        <Files className="lime" />
        <h2>{t('参考样本', 'Reference samples')}</h2>
        <span className="count">
          {samples.length} <i>/ 10</i>
        </span>
        <button
          className="textBtn ml-auto"
          disabled={!samples.length || busy || loading}
          onClick={() => {
            setSamples([])
            showError(null)
          }}
        >
          <Trash2 />
          {t('清空', 'Clear')}
        </button>
      </div>
      <div className="sampleList">
        {samples.map(({ title, body }, i) => (
          <article className="sample" key={i}>
            <button className="sampleOpen" disabled={busy || loading} onClick={() => edit(i)}>
              {i < 3 ? (
                <Cover index={i} />
              ) : (
                <span className="cover file">
                  <FileText />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <strong>{title}</strong>
                <span className="snippet">{body}</span>
              </span>
              <small>
                {size(body).toLocaleString('en')} {t('字', 'chars')}
              </small>
              <Pencil className="editIcon" />
            </button>
            <button
              className="icon delete"
              title={t('移除', 'Remove') + ' ' + title}
              disabled={busy || loading}
              onClick={() => {
                setSamples(samples.filter((_, j) => i !== j))
                showError(null)
              }}
            >
              <X />
            </button>
          </article>
        ))}
        {samples.length === 0 && (
          <div className="empty">
            <Files />
            {t('粘贴文本或拖入 3–10 篇自有文章', 'Paste or drop 3–10 articles you own')}
            <small>.txt / .md · ≤ 500 KB</small>
          </div>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error === 'size'
            ? t('最多 10 篇，单篇不超过 500 KB', 'Max 10 samples, 500 KB each')
            : error === 'format'
              ? t('仅支持 .txt 和 .md 文件', 'Only .txt and .md files are supported')
              : t('文件为空或读取失败', 'Empty or unreadable file')}
        </p>
      )}
      <div className="addActions">
        <button disabled={samples.length >= 10 || busy || loading} onClick={() => edit(samples.length)}>
          <ClipboardPaste />
          {t('粘贴文本', 'Paste text')}
        </button>
        <button
          disabled={samples.length >= 10 || busy || loading}
          onClick={() => input.current?.click()}
        >
          <Upload />
          {t('上传文件', 'Upload')} <small>.txt / .md</small>
        </button>
        <input
          ref={input}
          hidden
          type="file"
          accept=".txt,.md"
          multiple
          onChange={(e) => {
            void upload(Array.from(e.target.files ?? []))
            e.target.value = ''
          }}
        />
      </div>
      <button className="primary wide" disabled={samples.length < 3 || busy || loading} onClick={run}>
        {busy ? <LoaderCircle className="animate-spin" /> : <FlaskConical />}
        {busy ? t('蒸馏中…', 'Distilling…') : t('开始蒸馏', 'Start distillation')}
        <ArrowRight className="end" />
      </button>
    </section>
  )
}

export type Job = {
  id: number
  type: 'distill' | 'generate' | 'compare'
  percent: number
  count?: number
  cancelled?: boolean
}
export function Queue({
  jobs,
  t,
  cancel,
  open,
}: {
  jobs: Job[]
  t: T
  cancel: () => void
  open: (j: Job) => void
}) {
  const [expanded, expand] = useState(true)
  const running = jobs.some((j) => j.percent < 100 && !j.cancelled)
  return (
    <section className="panel queue">
      <h2>
        <button
          className="sectionHead"
          onClick={() => expand(!expanded)}
          aria-expanded={expanded}
          aria-controls="queue-jobs"
        >
          <ListTodo className="lime" />
          <span className="queueTitle">{t('任务队列', 'Task queue')}</span>
          <span className="count">{jobs.length}</span>
          <span className="queueStatus ml-auto">
            <i className="dot" />
            {running ? t('运行中', 'Running') : t('引擎就绪', 'Engine ready')}
          </span>
          <ChevronDown className={expanded ? '' : '-rotate-90'} />
        </button>
      </h2>
      {!expanded && <div id="queue-jobs" hidden />}
      {expanded && (
        <div id="queue-jobs" className="jobs">
          {jobs.map((job) => {
            const done = job.percent === 100,
              stopped = job.cancelled
            const title =
              job.type === 'distill'
                ? t('文风 DNA 蒸馏', 'DNA distillation')
                : job.type === 'compare'
                  ? t('贴合度评分', 'Style comparison')
                  : t('仿写生成', 'Draft generation')
            const stages =
              job.type === 'distill'
                ? [
                    t('解析样本', 'Parsing'),
                    t('统计句式', 'Analyzing'),
                    t('提炼特征', 'Profiling'),
                    t('生成卡片', 'Building card'),
                  ]
                : [
                    t('读取风格', 'Reading style'),
                    t('分析节奏', 'Cadence'),
                    t('处理文本', 'Processing'),
                    t('计算贴合度', 'Scoring'),
                  ]
            return (
              <div key={job.id} className="job">
                <span className="jobIcon">
                  {done ? (
                    <CheckCircle2 />
                  ) : stopped ? (
                    <XCircle />
                  ) : (
                    <CircleDashed className="animate-spin" />
                  )}
                </span>
                <strong>{title}</strong>
                {job.count && (
                  <small>
                    {job.count} {t('篇样本', 'samples')}
                  </small>
                )}
                <div
                  className="progress"
                  role="progressbar"
                  aria-label={title}
                  aria-valuenow={job.percent}
                >
                  <div style={{ width: job.percent + '%' }} />
                </div>
                <code aria-hidden="true">{job.percent}%</code>
                <span role="status" className={done ? 'done' : ''}>
                  {done
                    ? t('已完成', 'Complete')
                    : stopped
                      ? t('已取消', 'Cancelled')
                      : stages[Math.floor(job.percent / 25)]}
                </span>
                <button
                  className="icon"
                  title={done ? t('查看结果', 'View result') : t('取消', 'Cancel')}
                  disabled={stopped}
                  onClick={() => (done ? open(job) : cancel())}
                >
                  {done ? <ChevronRight /> : <X />}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
