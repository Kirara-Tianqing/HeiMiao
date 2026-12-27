/**
 * 幻想真境剧诗黑夜战报主题：接管 miao 的 stat/role-summary
 * （#幻想 / #幻想真境剧诗 / #上期幻想 等返回图）。
 */
import { installReportTheme } from './report-theme-common.js'

const FLAG = '__miaoRoleSummaryTheme'
const DIFFICULTY = { 1: '简单', 2: '普通', 3: '困难', 4: '卓越', 5: '月谕' }

function toNumber (value, fallback = 0) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function makeRoleView (data = {}) {
  const role = data.role || {}
  const stat = role.stat || {}
  const rawRounds = Array.isArray(role.rounds) ? role.rounds : []
  const rawMedals = Array.isArray(stat.get_medal_round_list) ? stat.get_medal_round_list : []
  const difficultyId = toNumber(stat.difficulty_id, 0)
  const difficultyName = DIFFICULTY[difficultyId] || '未知'
  const maxRound = stat.max_round_id != null ? stat.max_round_id : '—'
  const heraldry = [0, 1, 2, 3, 4, 5, 6].includes(toNumber(stat.heraldry, 0)) ? toNumber(stat.heraldry, 0) : 0

  const medals = rawMedals.map((value) => ({
    ok: !!value,
    icon: value ? '/stat/imgs/medal.png' : '/stat/imgs/nomedal.png',
  }))

  const rounds = rawRounds.map((round) => ({
    ...round,
    medalIcon: round.is_get_medal ? '/stat/imgs/medal.png' : '/stat/imgs/nomedal.png',
    totalBuffLevel: toNumber(round?.splendour_buff?.summary?.total_level, 0),
    buffList: Array.isArray(round?.splendour_buff?.buffs) ? round.splendour_buff.buffs : [],
    enemy: Array.isArray(round?.enemies) && round.enemies.length ? round.enemies[0] : null,
    harvest: Array.isArray(round?.choice_cards) ? round.choice_cards : [],
  }))

  return {
    chip: '幻想真境剧诗',
    title: '幻想真境剧诗',
    badge: maxRound !== '—' ? `第${maxRound}幕` : '剧诗',
    heroIcon: `/stat/imgs/role-record-heraldry-${heraldry}.png`,
    periodLabel: role.month ? `${role.month}月` : '本期',
    difficultyName,
    maxRound,
    totalUseTime: toNumber(stat.total_use_time, 0),
    coinNum: toNumber(stat.coin_num, 0),
    avatarBonusNum: toNumber(stat.avatar_bonus_num, 0),
    rentCnt: toNumber(stat.rent_cnt, 0),
    tarotFinishedCnt: stat.tarot_finished_cnt != null ? stat.tarot_finished_cnt : null,
    coinsLabel: '幻剧之花',
    medals,
    medalCount: medals.filter((m) => m.ok).length,
    medalTotal: medals.length,
    roundCount: rounds.length,
    rounds,
  }
}

export async function installRoleSummaryTheme ({ findMiaoRoot, isEnabled } = {}) {
  return installReportTheme({
    flag: FLAG,
    tplPath: 'stat/role-summary',
    templateName: 'role-summary',
    logTag: '剧诗战报主题',
    buildView: makeRoleView,
    findMiaoRoot,
    isEnabled,
  })
}
