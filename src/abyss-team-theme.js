/**
 * 深渊配队黑夜主题：接管 miao 的 stat/abyss-team（#深渊配队 返回图）。
 * 数据沿用 miao 的 teams / avatars；上下半阵容、持有状态与记录次数全部保留。
 */
import { installReportTheme } from './report-theme-common.js'

const FLAG = '__miaoAbyssTeamTheme'

function countLabel (value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '0'
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '')
}

function withCount (half, fallback) {
  const source = half || {}
  return { ...source, countLabel: countLabel(source.count != null ? source.count : fallback) }
}

export function makeAbyssTeamView (data = {}, e) {
  const avatars = data.avatars || {}
  const entries = Object.entries(data.teams || {})
    .filter(([, list]) => Array.isArray(list) && list.length)
    .map(([key, list]) => ({
      key,
      teams: list.map((team) => ({
        ...team,
        up: withCount(team.up, team.count),
        down: withCount(team.down, team.count),
      })),
    }))
    .sort((a, b) => {
      const na = Number(a.key)
      const nb = Number(b.key)
      if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb
      return String(a.key).localeCompare(String(b.key), 'zh-CN')
    })

  const floors = entries.map((floor) => {
    for (const team of floor.teams) {
      team.up.teamArr = Array.isArray(team.up.teamArr) ? team.up.teamArr : []
      team.down.teamArr = Array.isArray(team.down.teamArr) ? team.down.teamArr : []
    }
    return floor
  })

  const teamCount = floors.reduce((sum, floor) => sum + floor.teams.length, 0)
  const charSet = new Set()
  let heroIcon = ''
  let maxFloor = null
  for (const floor of floors) {
    const n = Number(floor.key)
    if (Number.isFinite(n)) maxFloor = maxFloor == null ? n : Math.max(maxFloor, n)
    for (const team of floor.teams) {
      for (const id of [...team.up.teamArr, ...team.down.teamArr]) {
        if (id != null) charSet.add(String(id))
        const avatar = avatars[id]
        if (!heroIcon && avatar?.face) heroIcon = avatar.face
      }
    }
  }

  return {
    chip: '深渊配队',
    title: '深渊配队',
    badge: maxFloor != null ? `${maxFloor}层` : '配队',
    heroIcon,
    uid: String(data.uid || e?.uid || ''),
    floors,
    floorCount: floors.length,
    teamCount,
    charCount: charSet.size,
    maxFloor,
  }
}

export async function installAbyssTeamTheme ({ findMiaoRoot, isEnabled } = {}) {
  return installReportTheme({
    flag: FLAG,
    tplPath: 'stat/abyss-team',
    templateName: 'abyss-team',
    logTag: '深渊配队主题',
    buildView: makeAbyssTeamView,
    findMiaoRoot,
    isEnabled,
  })
}
