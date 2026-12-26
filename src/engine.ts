import type { Sample, T } from './samples'

export const hooks = (t: T) => [
  t('悬念提问', 'Question'),
  t('反常识金句', 'Contrarian'),
  t('痛点场景', 'Pain point'),
  t('数据冲击', 'Statistic'),
]
export const dimensions = (t: T) => [
  t('句式节奏', 'Rhythm'),
  t('情绪张力', 'Emotion'),
  t('专业深度', 'Depth'),
  t('互动钩子', 'Hooks'),
  t('口语亲和力', 'Rapport'),
]
export const size = (s: string) => s.replace(/\s/g, '').length
const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)))
const mean = (a: number[]) => a.reduce((a, b) => a + b, 0) / Math.max(1, a.length)
function hook(s: string) {
  const first = s.trim().split(/[。！!\n.]/)[0]
  if (/^\D{0,4}\d+/.test(first)) return 3
  if (/[？?]/.test(first)) return 0
  if (/不是|反而|越.+越|并非|其实|\b(not|but|instead)\b/i.test(first)) return 1
  return 2
}
function phrases(text: string) {
  const freq = new Map<string, number>()
  const words =
    typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter('zh', { granularity: 'word' }).segment(text), (x) => x.segment)
      : (text.match(/[a-z]+|[\u4e00-\u9fff]{2}/gi) ?? [])
  for (const w of words) {
    if (
      !/^(?:[\p{Script=Han}]{2,}|[a-z]{4,})$/iu.test(w) ||
      /^(?:自己|不是|一个|没有|我们|你的|that|this|with|your|from|have|more|what|than|when)$/i.test(w)
    )
      continue
    freq.set(w, (freq.get(w) ?? 0) + 1)
  }
  return [...freq].sort((a, b) => b[1] - a[1]).slice(0, 6)
}
export function analyze(samples: Sample[]) {
  const text = samples
    .map((s) => s.body)
    .join('\n')
    .toLowerCase()
  const paragraphs = text.split(/\n+/).filter((s) => s.trim())
  const lengths = text
    .split(/[。？！.!?;；\n]+/)
    .map(size)
    .filter(Boolean)
  const avg = mean(lengths),
    spread = Math.sqrt(mean(lengths.map((n) => (n - avg) ** 2)))
  const ratio = (test: (n: number) => boolean) => clamp(100 * mean(lengths.map((n) => +test(n))))
  const short = ratio((n) => n <= 12),
    long = ratio((n) => n > 25)
  const count = (re: RegExp) => (text.match(re)?.length ?? 0) / samples.length
  const openings = samples.map((s) => hook(s.body))
  const opening =
    [...openings].sort(
      (a, b) => openings.filter((x) => x === b).length - openings.filter((x) => x === a).length,
    )[0] ?? 0
  const warmth = clamp(35 + count(/我们|你|温暖|一起|轻轻|安心|\b(you|we|warm\w*|together)\b/g) * 9)
  const sharpness = clamp(30 + short * 0.4 + count(/不要|别|真正|不是|[！!]|\b(not|never|real)\b/g) * 10)
  const profile = [
    clamp(48 + (spread / Math.max(1, avg)) * 67),
    clamp(24 + count(/[!?！？]|疲惫|烦恼|累|温暖|miss|tired|comfort/g) * 17 + sharpness * 0.18),
    clamp(
      38 + Math.min(31, avg) + count(/成本|分析|例如|关键|策略|因为|\d+|cost|strategy|because/g) * 13,
    ),
    clamp(42 + count(/[?？]|试试|收藏|try|notice/g) * 17 + (opening === 0 ? 18 : 0)),
    clamp(warmth * 0.68 + short * 0.37 + 14),
  ]
  return {
    avg: +avg.toFixed(1),
    short,
    long,
    opening,
    warmth,
    sharpness,
    profile,
    phrases: phrases(text),
    cadence: paragraphs.map(size),
    perParagraph: +(lengths.length / paragraphs.length).toFixed(1),
  }
}
export type Metrics = ReturnType<typeof analyze>
export type Card = { id: string; name: string; kind: number; metrics: Metrics; rule?: string }
export function blueprint(m: Metrics, t: T) {
  const h = hooks(t)[m.opening]
  return t(
    `以${h}开篇，平均句长控制在 ${m.avg} 字左右，短句占比 ${m.short}%。每段约 ${Math.max(1, Math.round(m.perParagraph))} 句，${m.warmth > m.sharpness ? '用亲和的语气与读者对话' : '用鲜明观点推进论述'}，结尾给出具体行动。`,
    `Open with a ${h.toLowerCase()}. Aim for ${m.avg} characters per sentence, ${m.short}% short sentences and about ${Math.max(1, Math.round(m.perParagraph))} sentences per paragraph. ${m.warmth > m.sharpness ? 'Address readers warmly' : 'Make a clear argument'}. Close with an action.`,
  )
}
export function compare(ref: Metrics, draft: Metrics) {
  const delta = draft.short - ref.short,
    longDelta = draft.long - ref.long
  const distribution = 100 - (Math.abs(delta) + Math.abs(longDelta) + Math.abs(delta + longDelta)) / 2
  const alignment = ref.opening === draft.opening
  const rhythm = clamp(
    100 -
      Math.abs(ref.profile[0] - draft.profile[0]) -
      Math.abs(ref.perParagraph - draft.perParagraph) * 10,
  )
  const length = clamp(100 - (100 * Math.abs(ref.avg - draft.avg)) / Math.max(ref.avg, 1))
  return {
    delta,
    longDelta,
    alignment,
    rhythm,
    score: clamp(distribution * 0.3 + Number(alignment) * 20 + rhythm * 0.25 + length * 0.25),
  }
}

export function generate(card: Card, topic: string, audience: string, limit: number, t: T) {
  const { metrics: m, kind } = card
  const start = [
    t(`为什么越想做好「${topic}」，越容易卡在第一步？`, `Why does ${topic} get harder the more we try?`),
    t(`${topic}，不是做得越多越好。`, `${topic} is not about doing more.`),
    t(`忙了一整天，回到桌前，${topic}又被搁置了。`, `After a long day, ${topic} gets put off again.`),
    t(`3 个细节，改变你看待${topic}的方式。`, `3 details change how you approach ${topic}.`),
  ][m.opening]
  const intro = [
    t(
      `对${audience}而言，理解背后的机制比照搬答案更重要。`,
      `For ${audience}, understanding the mechanism matters more than copying an answer.`,
    ),
    t(`${audience}，请收好这份清单！`, `${audience}, keep this checklist handy!`),
    t(
      `我想把那段慢慢摸索的日子，讲给${audience}听。`,
      `I want to tell ${audience} about the quiet days I spent learning.`,
    ),
    t(`${audience}，先别划走！`, `${audience}, stay with me!`),
  ][kind]
  const tips = [
    [
      t('看清起点', 'Find a baseline'),
      t(
        '记录你上一次尝试的过程，圈出最难开始的那个瞬间',
        'Write down your last attempt and circle the moment that felt hardest',
      ),
    ],
    [
      t('缩小范围', 'Narrow the scope'),
      t(
        '把模糊的愿望变成一个今天能完成的小动作，比如先写下一个具体问题',
        'Replace a vague wish with one small step, like writing down a single question',
      ),
    ],
    [
      t('借助环境', 'Change your surroundings'),
      t(
        '把用得到的工具放在手边，让下一次开始不需要任何额外的准备',
        'Keep your tools within reach so starting requires no preparation',
      ),
    ],
    [
      t('留出空白', 'Make room'),
      t(
        '关掉打断思考的提醒，留出一段不用回应任何人的时间',
        'Turn off alerts and set aside time when nobody needs a reply',
      ),
    ],
    [
      t('建立反馈', 'Get feedback'),
      t(
        '请一位朋友看看你的进展，只问哪一个细节最值得保留',
        'Show a friend your progress and ask which detail is worth keeping',
      ),
    ],
    [
      t('观察变化', 'Notice the change'),
      t(
        '对照最初的记录，看看过去反复卡住的地方是否已经变得轻松',
        'Look at the original notes and see if the hardest part feels easier',
      ),
    ],
    [
      t('允许调整', 'Adapt'),
      t(
        '如果中途停下来，就从最轻松的部分重新开始，不必急着补齐进度',
        'After a break start with the easiest part rather than catching up all at once',
      ),
    ],
    [
      t('形成习惯', 'Make it stick'),
      t(
        '为下一次行动约好时间，把偶然的灵感变成可以重复的节奏',
        'Schedule the next action so inspiration becomes a repeatable rhythm',
      ),
    ],
  ]
  const ending = [
    t(
      `回到${topic}本身。今天就选一个变量，明天看看它带来的改变。`,
      `Back to ${topic}: change one variable today and check the result tomorrow.`,
    ),
    t('勾掉第一项，就从今天开始。', 'Check off item one today.'),
    t('慢一点也没关系。今晚，给自己一点鼓励吧。', 'Take your time. Give yourself some credit tonight.'),
    t('学会了吗？马上收藏，今天就试！', 'Got it? Save this and try it today!'),
  ][kind]
  let text = start + t('', ' ') + intro
  for (const [i, [label, detail]] of tips.entries()) {
    const prefix = [
      t(`第${i + 1}个关键是${label}`, `Principle ${i + 1}: ${label}`),
      `${i + 1}. ${label}`,
      t(`后来，我慢慢学会了${label}`, `In time I learned to ${label.toLowerCase()}`),
      t(`记住第${i + 1}招：${label}`, `Tip ${i + 1}: ${label}`),
    ][kind]
    const line =
      prefix +
      (m.short >= 30 ? t('。', '. ') : t('：', ': ')) +
      detail +
      t(kind === 3 ? '！' : '。', kind === 3 ? '!' : '.')
    if (i && size(text + ending + line) > limit + size(line) / 2) break
    text += (i % Math.max(1, Math.round(m.perParagraph / 2)) === 0 ? '\n\n' : t('', ' ')) + line
  }
  return text + '\n\n' + ending
}
