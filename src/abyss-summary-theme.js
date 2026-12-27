/**
 * 深渊黑夜战报主题：接管 miao 的 stat/abyss-summary（#深渊 / #上传深渊 返回图）。
 * 数据沿用 miao 的 abyss / avatars / stat / uid；异常自动降级原模板。
 */
import { installReportTheme } from './report-theme-common.js'

const FLAG = '__miaoAbyssSummaryTheme'

function num (value, fallback = 0) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function formatGain (msg) {
  if (!msg) return ''
  if (msg.txt) return String(msg.txt)
  const value = num(msg.value, null)
  if (value == null) return ''
  const pct = Number.isInteger(value) ? String(value) : value.toFixed(1)
  return `${msg.title || ''}${pct}%${msg.name ? '的' + msg.name : ''}`
}

export function makeAbyssView (data = {}) {
  const abyss = data.abyss || {}
  const avatars = data.avatars || {}
  const floors = Object.values(abyss.floors || {})
    .filter(Boolean)
    .map((floor) => {
      const levels = Object.values(floor.levels || {})
        .filter(Boolean)
        .sort((a, b) => num(a.index) - num(b.index))
      return { ...floor, levels, star: num(floor.star) }
    })
    .sort((a, b) => num(a.index) - num(b.index))

  const totalStar = floors.reduce((sum, floor) => sum + num(floor.star), 0)
  const maxStar = floors.length * 9

  const highlights = (Array.isArray(data.stat) ? data.stat : [])
    .map((ds) => {
      const avatar = ds?.id != null ? avatars[ds.id] : null
      if (!ds?.title || !avatar) return null
      return {
        ...ds,
        avatar,
        msgList: (Array.isArray(ds.msg) ? ds.msg : []).map(formatGain).filter(Boolean),
      }
    })
    .filter(Boolean)

  const dmg = highlights.find((item) => item.title === '最强一击') || highlights[0]
  const maxFloor = abyss.maxFloor != null ? abyss.maxFloor : floors.reduce((m, f) => Math.max(m, num(f.index)), 0)

  return {
    chip: '深渊战报',
    title: '深境螺旋',
    badge: maxFloor ? `${maxFloor}层` : '深渊',
    heroIcon: dmg?.avatar?.face || '',
    periodLabel: abyss.schedule || '本期',
    total: abyss.total != null ? abyss.total : 0,
    schedule: abyss.schedule || '',
    time: abyss.time || '',
    maxFloor,
    totalStar,
    maxStar,
    floors,
    highlights,
    totalCount: data.totalCount || 0,
  }
}

export async function installAbyssSummaryTheme ({ findMiaoRoot, isEnabled } = {}) {
  return installReportTheme({
    flag: FLAG,
    tplPath: 'stat/abyss-summary',
    templateName: 'abyss-summary',
    logTag: '深渊战报主题',
    buildView: makeAbyssView,
    findMiaoRoot,
    isEnabled,
  })
}
