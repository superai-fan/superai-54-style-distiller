import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { analyze, compare } from './engine'

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('StyleDNA Studio', () => {
  it('switches 中文 / EN across navigation, samples and settings', () => {
    render(<App />)
    click('中文 / EN')
    expect(screen.getByText('SuperAI StyleDNA Studio')).toBeTruthy()
    expect(screen.getByText('Why busy people need more blank space')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Style library' })).toBeTruthy()
    click('中文 / EN')
    expect(screen.getByText('SuperAI 爆款文风蒸馏器')).toBeTruthy()
  })
  it('switches workbenches and saves a reusable card', () => {
    const app = render(<App />)
    click('保存到风格库')
    click('保存卡片')
    app.unmount()
    render(<App />)
    click('风格库')
    expect(screen.getByText('深度专栏分析 · 副本')).toBeTruthy()
    click('仿写生成')
    expect(screen.getByLabelText('创作主题')).toBeTruthy()
    click('贴合度对比')
    expect(screen.getByRole('heading', { name: '原文风格' })).toBeTruthy()
    click('文风蒸馏')
    expect(screen.getByText('参考样本')).toBeTruthy()
  })
  it('runs local distillation, generation and comparison through the task queue', () => {
    vi.useFakeTimers()
    render(<App />)
    click('开始蒸馏')
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getAllByRole('progressbar')[0].getAttribute('aria-valuenow')).toBe('44')
    act(() => vi.advanceTimersByTime(1600))
    expect(screen.getAllByText('已完成')).toHaveLength(2)
    click('仿写生成')
    click('生成初稿')
    act(() => vi.advanceTimersByTime(2500))
    expect((screen.getByLabelText('初稿') as HTMLTextAreaElement).value).toContain('如何找回专注力')
    click('对比评分')
    act(() => vi.advanceTimersByTime(2500))
    expect(screen.getByText('风格贴合度')).toBeTruthy()
  })
  it('opens and saves settings without any credentials or URLs', () => {
    render(<App />)
    for (let i = 0; i < 2; i++) {
      click('设置')
      const modal = within(screen.getByRole('dialog'))
      for (const label of ['兼容接口地址', '接口密钥', '本地上游地址'])
        expect((modal.getByLabelText(label) as HTMLInputElement).value).toBe('')
      click('保存设置')
      expect(screen.queryByRole('dialog')).toBeNull()
    }
  })
  it('derives actual sentence and paragraph statistics', () => {
    const m = analyze([{ title: '', body: '有问题吗？\n短句。' }])
    expect(m).toMatchObject({ avg: 3, short: 100, opening: 0, perParagraph: 1 })
    expect(compare(m, m).score).toBe(100)
  })
  it('dismisses settings with Escape without saving input', () => {
    render(<App />)
    click('设置')
    const field = screen.getByLabelText('兼容接口地址')
    fireEvent.change(field, { target: { value: 'unsaved' } })
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    click('设置')
    expect((screen.getByLabelText('兼容接口地址') as HTMLInputElement).value).toBe('')
  })
  it('blocks distillation below the three-sample minimum', () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('button', { name: /^移除/ })[0])
    expect((screen.getByRole('button', { name: '开始蒸馏' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('keeps a cancelled job stopped past its completion time', () => {
    vi.useFakeTimers()
    render(<App />)
    click('开始蒸馏')
    act(() => vi.advanceTimersByTime(500))
    click('取消')
    act(() => vi.advanceTimersByTime(4000))
    expect(screen.getByText('已取消')).toBeTruthy()
  })
  it('localizes untouched defaults while retaining edited text', () => {
    render(<App />)
    click('仿写生成')
    fireEvent.change(screen.getByLabelText('创作主题'), { target: { value: '自选主题' } })
    click('中文 / EN')
    expect(
      ['Topic', 'Audience'].map((label) => (screen.getByLabelText(label) as HTMLInputElement).value),
    ).toEqual(['自选主题', 'Busy professionals'])
  })
})
