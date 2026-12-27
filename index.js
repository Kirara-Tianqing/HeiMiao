/**
 * HeiMiao · miao-plugin 外部增强（入口）
 *
 * 所有增强都在运行时挂钩，不修改 miao-plugin 的任何文件。
 * 每项功能都有独立开关，可在 #黑猫设置 或锅巴网页设置中即时切换；
 * 状态持久化在 data/state.json，关闭或渲染失败时自动恢复 miao 原行为。
 *
 * 注意：本插件对 miao-plugin 的引用一律走「运行时动态定位」，
 * 不写死相对层级，因此本插件放在 plugins/ 或 plugins-self/ 等任意目录都能正常工作。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createPanelSwitch } from './src/panel-switch.js'
import { isOn } from './src/state.js'
import { miaoOptimizeCommand } from './src/command.js'
import { miaoHelpCommand } from './src/miao-help.js'

const FLAG = '__miaoPanelSwitch'
const log = (level, msg) => {
  try { globalThis.logger?.[level]?.(msg) } catch {}
}

const HERE = path.dirname(fileURLToPath(import.meta.url))

/**
 * 找到 miao-plugin 根目录。
 * 直接在本插件同级目录下查找 miao-plugin。
 */
function findMiaoRoot() {
  const p = path.join(path.dirname(HERE), 'miao-plugin')
  try {
    if (fs.existsSync(path.join(p, 'components', 'Common.js'))) return p
  } catch {}
  return ''
}

/** 安全地把文件路径转成 import 用的 URL */
function toUrl(p) {
  return pathToFileURL(p).href
}

async function loadServ() {
  const root = findMiaoRoot()
  if (!root) return null
  const file = path.join(root, 'models', 'serv', 'Serv.js')
  if (!fs.existsSync(file)) return null
  try {
    const mod = await import(toUrl(file))
    return mod.default || mod
  } catch (err) {
    log('error', `[面板切换] 加载 miao Serv 失败：${err?.message || err}`)
    return null
  }
}

/** 统一装载错误日志，任何单个模块失败都不影响其他功能。 */
function loadFeature(file, installer, options, label) {
  import(file)
    .then((mod) => mod[installer](options))
    .catch((err) => log('error', `[HeiMiao] 装载 ${label} 失败：${err?.message || err}`))
}

const Serv = await loadServ()

export function install () {
  if (Serv?.[FLAG]) return false
  const original = Serv?.req
  if (typeof original !== 'function' || typeof Serv?.getServ !== 'function') {
    log('error', '[面板切换] 未找到 miao Serv.req，补丁跳过（版本可能已变化）')
    return false
  }
  Serv.req = createPanelSwitch({
    original,
    getServ: (uid, game, fromMys) => Serv.getServ(uid, game, fromMys),
    log,
    isEnabled: () => isOn('panelSwitch'),
  })
  Serv[FLAG] = true
  log('info', '[面板切换] 面板服务失败自动切换米游社接口已装载（原神/星铁）')
  return true
}

install()

// 接管 miao 练度统计模板（深色护眼主题）
loadFeature('./src/stat-theme.js', 'installStatTheme', {
  isEnabled: () => isOn('statTheme'),
  findMiaoRoot,
}, '练度统计主题')

// 角色面板「深空」主题（接管 miao character/profile-detail 的样式）
loadFeature('./src/panel-theme.js', 'installPanelTheme', {
  isEnabled: () => isOn('panelTheme'),
  findMiaoRoot,
}, '角色面板主题')

// 面板列表黑夜主题（接管 #更新面板 返回的 character/profile-list 图）
loadFeature('./src/profile-list-theme.js', 'installProfileListTheme', {
  isEnabled: () => isOn('profileListTheme'),
  findMiaoRoot,
}, '面板列表主题')

// 抽卡记录黑夜主题（接管 #抽卡记录 / #角色记录 等 gacha/gacha-detail 图）
loadFeature('./src/gacha-detail-theme.js', 'installGachaDetailTheme', {
  isEnabled: () => isOn('gachaDetailTheme'),
  findMiaoRoot,
}, '抽卡记录主题')

// 抽卡统计黑夜主题（接管 #角色统计 / #武器统计 / #全部统计 等 gacha/gacha-stat 图）
loadFeature('./src/gacha-stat-theme.js', 'installGachaStatTheme', {
  isEnabled: () => isOn('gachaStatTheme'),
  findMiaoRoot,
}, '抽卡统计主题')

// 卡池信息黑夜主题（接管 #版本卡池 / #角色名卡池 等 gacha/gacha-info 图）
loadFeature('./src/gacha-info-theme.js', 'installGachaInfoTheme', {
  isEnabled: () => isOn('gachaInfoTheme'),
  findMiaoRoot,
}, '卡池信息主题')

// 角色面板扩展主题（按子功能独立开关）
loadFeature('./src/profile-extra-themes.js', 'installProfileExtraThemes', {
  isEnabled: (key) => isOn(key),
  findMiaoRoot,
}, '角色扩展主题')

// 幽境危战黑夜战报主题（接管 #幽境危战 返回的 stat/hard-summary 图）
loadFeature('./src/hard-summary-theme.js', 'installHardSummaryTheme', {
  isEnabled: () => isOn('hardSummaryTheme'),
  findMiaoRoot,
}, '幽境危战主题')

// 深渊黑夜战报主题（接管 #深渊 / #上传深渊 返回的 stat/abyss-summary 图）
loadFeature('./src/abyss-summary-theme.js', 'installAbyssSummaryTheme', {
  isEnabled: () => isOn('abyssSummaryTheme'),
  findMiaoRoot,
}, '深渊战报主题')

// 幻想真境剧诗黑夜战报主题（接管 #幻想 / #幻想真境剧诗 返回的 stat/role-summary 图）
loadFeature('./src/role-summary-theme.js', 'installRoleSummaryTheme', {
  isEnabled: () => isOn('roleSummaryTheme'),
  findMiaoRoot,
}, '幻想真境剧诗主题')

// 深渊配队黑夜主题（接管 #深渊配队 返回的 stat/abyss-team 图）
loadFeature('./src/abyss-team-theme.js', 'installAbyssTeamTheme', {
  isEnabled: () => isOn('abyssTeamTheme'),
  findMiaoRoot,
}, '深渊配队主题')

// WIKI 扩展主题（日历 / 今日素材 / 角色图鉴 / 角色材料 / 角色天赋，独立开关）
loadFeature('./src/wiki-extra-themes.js', 'installWikiExtraThemes', {
  isEnabled: (key) => isOn(key),
  findMiaoRoot,
}, 'WIKI 扩展主题')

// @ 对象抽卡统计（仅在 @ 他人时切换查询目标，调用结束立即还原）
loadFeature('./src/gacha-target.js', 'installGachaTarget', {
  isEnabled: () => isOn('gachaTarget'),
  findMiaoRoot,
}, '@ 对象抽卡统计')

// 黑猫设置与喵指令命令
export const apps = { miaoOptimizeCommand, miaoHelpCommand }
