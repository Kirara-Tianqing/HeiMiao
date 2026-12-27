/**
 * miao-plugin 外部增强（入口）
 *
 * 两个功能：
 *   1. 面板服务失败自动切换接口：MiniGG / Mihomo 等失败时，自动改用米游社接口重试；
 *   2. 练度统计深色护眼主题：接管 miao 的 character/profile-stat 模板。
 *
 * 为什么单独做成插件：miao-plugin 更新（git pull / 重装）会覆盖自身文件，
 * 这些补丁放在独立插件里，更新 miao 不会丢；miao 内部结构变化时这里会降级并打日志。
 *
 * 两个功能都有命令开关（主人）：#面板自动切换 开/关、#练度统计主题 开/关，
 * 状态即时生效并持久化在 data/state.json。
 * 另有「深空」角色面板主题和 neko 面板列表主题（接管 character/profile-detail / profile-list）。
 * 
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
import('./src/stat-theme.js')
  .then(({ installStatTheme }) => installStatTheme({ isEnabled: () => isOn('statTheme'), findMiaoRoot }))
  .catch(() => {})

// 角色面板「深空」主题（接管 miao character/profile-detail 的样式）
import('./src/panel-theme.js')
  .then(({ installPanelTheme }) => installPanelTheme({ findMiaoRoot }))
  .catch(() => {})

// 面板列表 neko 主题（接管 #更新面板 返回的 character/profile-list 图）
import('./src/profile-list-theme.js')
  .then(({ installProfileListTheme }) => installProfileListTheme({ findMiaoRoot }))
  .catch(() => {})

// 抽卡记录 neko 柱形图主题（接管 #抽卡记录 / #角色记录 等 gacha/gacha-detail 图）
import('./src/gacha-detail-theme.js')
  .then(({ installGachaDetailTheme }) => installGachaDetailTheme({ findMiaoRoot }))
  .catch(() => {})

// 抽卡统计 neko 主题（接管 #角色统计 / #武器统计 / #全部统计 等 gacha/gacha-stat 图）
import('./src/gacha-stat-theme.js')
  .then(({ installGachaStatTheme }) => installGachaStatTheme({ findMiaoRoot }))
  .catch(() => {})

// 卡池信息 neko 主题（接管 #版本卡池 / #角色名卡池 等 gacha/gacha-info 图）
import('./src/gacha-info-theme.js')
  .then(({ installGachaInfoTheme }) => installGachaInfoTheme({ findMiaoRoot }))
  .catch(() => {})

// 角色面板扩展主题（角色查询/筛选/帮助、圣遗物评分/列表、群排行、角色卡片、养成计算）
import('./src/profile-extra-themes.js')
  .then(({ installProfileExtraThemes }) => installProfileExtraThemes({ findMiaoRoot }))
  .catch(() => {})

// 幽境危战 neko 战报主题（接管 #幽境危战 返回的 stat/hard-summary 图）
import('./src/hard-summary-theme.js')
  .then(({ installHardSummaryTheme }) => installHardSummaryTheme({ findMiaoRoot }))
  .catch(() => {})

// 深渊 neko 战报主题（接管 #深渊 / #上传深渊 返回的 stat/abyss-summary 图）
import('./src/abyss-summary-theme.js')
  .then(({ installAbyssSummaryTheme }) => installAbyssSummaryTheme({ findMiaoRoot }))
  .catch(() => {})

// 幻想真境剧诗 neko 战报主题（接管 #幻想 / #幻想真境剧诗 返回的 stat/role-summary 图）
import('./src/role-summary-theme.js')
  .then(({ installRoleSummaryTheme }) => installRoleSummaryTheme({ findMiaoRoot }))
  .catch(() => {})

// 深渊配队 neko 主题（接管 #深渊配队 返回的 stat/abyss-team 图）
import('./src/abyss-team-theme.js')
  .then(({ installAbyssTeamTheme }) => installAbyssTeamTheme({ findMiaoRoot }))
  .catch(() => {})

// 开关命令（#op设置 / #面板自动切换 / #练度统计主题）
export const apps = { miaoOptimizeCommand, miaoHelpCommand }
