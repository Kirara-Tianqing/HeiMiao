/**
 * HeiMiao 黑猫设置（仅主人）
 *
 *   #黑猫设置                    查看全部功能开关（图片面板，失败退回文字）
 *   #黑猫设置 <功能名> 开 / 关   切换单个功能
 *   #黑猫设置 全部 开 / 关       一键开启或关闭全部功能
 *   #面板自动切换 开 / 关       旧命令保留，等价于对应功能开关
 *   #练度统计主题 开 / 关       旧命令保留，等价于对应功能开关
 *   #黑猫更新                    git 拉取更新并提交、推送到 GitHub（不更新 README）
 *
 * 所有开关即时生效，不需要重启；状态持久化在 data/state.json。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import plugin from '../../../lib/plugins/plugin.js'
import {
  FEATURE_GROUPS,
  FEATURE_LIST,
  FEATURE_COUNT,
  findFeature,
  normalizeFeatureQuery,
} from './features.js'
import { getState, setState } from './state.js'
import {
  HEADER_SOURCE_OPTIONS,
  normalizeHeaderSource,
  normalizeHeaderCustomUrl,
  headerSourceLabel,
} from './header-source.js'
import { countLocalHeaders } from './night-assets.js'
import { updatePlugin, formatUpdateResult } from './updater.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
let VERSION = '1.0.0'
try {
  VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version || VERSION
} catch {}

const ON_RE = /^(开|开启|打开|启用|on|true|1)$/i
const OFF_RE = /^(关|关闭|停用|禁用|off|false|0)$/i
const SWITCH_RE = '(开|开启|打开|启用|关|关闭|停用|禁用|on|off|true|false|1|0)?'
const TOGGLE_RE = /^(.+?)\s*(开启|打开|启用|关闭|停用|禁用|开|关|on|off|true|false|1|0)$/i
const VIEW_WORDS = /^(状态|列表|查看|帮助|help|\?)$/i
const ALL_WORDS = new Set(['全部', '所有', '所有功能', '全部功能'])

const isOn = (value) => value !== false
const onOff = (on) => (on ? '开启' : '关闭')

function parseSwitch (value) {
  const text = String(value || '').trim()
  if (ON_RE.test(text)) return true
  if (OFF_RE.test(text)) return false
  return null
}

function stamp () {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** 图片面板的数据 */
export function statusData (state = getState()) {
  let enabledCount = 0
  const localCount = countLocalHeaders()
  const headerSource = state.headerSource || 'local'
  const groups = FEATURE_GROUPS.map((group) => {
    const items = group.items.map((feature) => {
      const on = isOn(state[feature.key])
      if (on) enabledCount++
      return {
        key: feature.key,
        label: feature.label,
        desc: feature.desc,
        on,
      }
    })
    return {
      id: group.id,
      code: group.code,
      title: group.title,
      subtitle: group.subtitle,
      enabled: items.filter((item) => item.on).length,
      items,
    }
  })
  return {
    version: VERSION,
    updatedAt: stamp(),
    groups,
    totalCount: FEATURE_COUNT,
    enabledCount,
    header: {
      source: headerSource,
      label: headerSourceLabel(headerSource),
      customUrl: state.headerCustomUrl || '',
      localCount,
      options: HEADER_SOURCE_OPTIONS.map((item) => ({
        label: item.label,
        desc: item.desc,
        on: item.value === headerSource,
      })),
    },
    commands: [
      { cmd: '#黑猫设置', desc: '查看全部功能开关' },
      { cmd: '#黑猫设置 <功能名> 开 / 关', desc: '切换单个功能' },
      { cmd: '#黑猫设置 全部 开 / 关', desc: '一键开启或关闭全部' },
      { cmd: '#黑猫设置 头图来源 <来源>', desc: '插件本地 / 默认网站 / 自定义网站 + 网址' },
      { cmd: '#黑猫更新', desc: 'git 拉取插件更新并同步到 GitHub（不更新 README）' },
    ],
  }
}

/** 渲染不可用时的文字版 */
export function statusText (state = getState()) {
  const enabled = FEATURE_LIST.filter((feature) => isOn(state[feature.key])).length
  const lines = [
    '【HeiMiao · 黑猫设置】',
    `已开启 ${enabled} / ${FEATURE_COUNT} 项功能`,
    '',
  ]
  for (const group of FEATURE_GROUPS) {
    lines.push(`▍${group.title}`)
    for (const feature of group.items) {
      lines.push(`${isOn(state[feature.key]) ? '✓' : '✕'} ${feature.label}`)
    }
  }
  lines.push(
    '',
    '▍头图来源',
    `当前：${headerSourceLabel(state.headerSource)}${state.headerSource === 'custom' && state.headerCustomUrl ? ` · ${state.headerCustomUrl}` : ''}`,
    `插件本地缓存：${countLocalHeaders()} 张（data/headers）`,
    '',
    '头图来源命令：',
    '· #黑猫设置 头图来源',
    '· #黑猫设置 头图来源 本地',
    '· #黑猫设置 头图来源 默认网站',
    '· #黑猫设置 头图来源 自定义网站 <http(s) 网址>',
    '',
    '开关命令：',
    '· #黑猫设置 —— 查看全部开关',
    '· #黑猫设置 <功能名> 开 / 关 —— 切换单个功能',
    '· #黑猫设置 全部 开 / 关 —— 一键切换全部',
    '',
    '更新命令：',
    '· #黑猫更新 —— git 拉取插件更新并同步到 GitHub（不更新 README）',
  )
  return lines.join('\n')
}

function headerSourceText (state) {
  const options = HEADER_SOURCE_OPTIONS.map((item) => `· ${item.label}${item.value === state.headerSource ? '（当前）' : ''} — ${item.desc}`)
  return [
    '【HeiMiao · 头图来源】',
    `当前：${headerSourceLabel(state.headerSource)}`,
    `插件本地缓存：${countLocalHeaders()} 张（data/headers）`,
    state.headerSource === 'custom' && state.headerCustomUrl ? `自定义网址：${state.headerCustomUrl}` : '',
    '',
    '可选来源：',
    ...options,
    '',
    '切换命令：',
    '· #黑猫设置 头图来源 本地',
    '· #黑猫设置 头图来源 默认网站',
    '· #黑猫设置 头图来源 自定义网站 https://example.com/random-image',
  ].filter(Boolean).join('\n')
}

export class miaoOptimizeCommand extends plugin {
  constructor () {
    super({
      name: 'HeiMiao 黑猫设置',
      dsc: '查看与切换 HeiMiao 的全部功能开关；#黑猫更新 通过 git 更新并同步到 GitHub',
      event: 'message',
      priority: 5,
      rule: [
        { reg: /^#\s*黑猫设置(?:\s+.*)?$/i, fnc: 'settings', permission: 'master' },
        { reg: /^#\s*头图来源(?:\s+.*)?$/i, fnc: 'headerSourceCommand', permission: 'master' },
        { reg: /^#\s*黑猫更新\s*$/i, fnc: 'gitUpdate', permission: 'master' },
        { reg: new RegExp(`^#\\s*面板自动切换\\s*${SWITCH_RE}$`, 'i'), fnc: 'panel', permission: 'master' },
        { reg: new RegExp(`^#\\s*练度统计主题\\s*${SWITCH_RE}$`, 'i'), fnc: 'theme', permission: 'master' },
      ],
    })
  }

  async status () {
    const state = getState()

    const runtime = this.e?.runtime
    if (typeof runtime?.render === 'function') {
      try {
        const ret = await runtime.render('HeiMiao', 'op-settings', statusData(state))
        if (ret !== false) return true
      } catch (err) {
        try {
          globalThis.logger?.error?.(`[黑猫设置] 面板渲染失败，改用文字：${err?.message || err}`)
        } catch {}
      }
    }

    return this.reply(statusText(state))
  }

  async save (patch) {
    try {
      setState(patch)
      return true
    } catch (err) {
      try {
        globalThis.logger?.error?.(`[黑猫设置] 保存开关失败：${err?.message || err}`)
      } catch {}
      await this.reply('保存失败，请检查 HeiMiao/data/state.json 的写入权限')
      return false
    }
  }

  async toggleOne (feature, desired) {
    if (!await this.save({ [feature.key]: desired })) return
    return this.reply(`【HeiMiao】${feature.label}已${onOff(desired)}（即时生效）`)
  }

  async settings () {
    const arg = String(this.e?.msg || '').replace(/^#\s*黑猫设置\s*/i, '').trim()
    if (!arg || VIEW_WORDS.test(arg)) return this.status()

    const headerArg = arg.match(/^头图来源(?:\s+([\s\S]*))?$/i)
    if (headerArg) return this.setHeaderSource((headerArg[1] || '').trim())

    const match = arg.match(TOGGLE_RE)
    if (!match) {
      const feature = findFeature(arg)
      if (feature) {
        const state = getState()
        const stateText = isOn(state[feature.key]) ? '已开启' : '已关闭'
        return this.reply(`【HeiMiao】${feature.label}当前${stateText}\n发送 #黑猫设置 ${feature.aliases?.[0] || feature.label} 开 / 关 可切换（即时生效）`)
      }
      return this.reply(`未找到功能「${arg}」。\n发送 #黑猫设置 查看全部功能名称与用法。`)
    }

    const query = match[1].trim()
    const desired = parseSwitch(match[2])
    if (desired === null) return this.reply('开关状态只能是：开 / 关')

    if (ALL_WORDS.has(normalizeFeatureQuery(query))) {
      const patch = Object.fromEntries(FEATURE_LIST.map((feature) => [feature.key, desired]))
      if (!await this.save(patch)) return
      return this.reply(`【HeiMiao】已${onOff(desired)}全部 ${FEATURE_COUNT} 项功能（即时生效）`)
    }

    const feature = findFeature(query)
    if (!feature) {
      return this.reply(`未找到功能「${query}」。\n发送 #黑猫设置 查看全部功能名称与用法。`)
    }
    return this.toggleOne(feature, desired)
  }

  async panel () {
    const arg = String(this.e?.msg || '').replace(/^#\s*面板自动切换\s*/, '').trim()
    if (!arg) return this.status()
    const desired = parseSwitch(arg)
    if (desired === null) return this.reply('用法：#面板自动切换 开 / 关')
    return this.toggleOne(findFeature('panelSwitch'), desired)
  }

  async theme () {
    const arg = String(this.e?.msg || '').replace(/^#\s*练度统计主题\s*/, '').trim()
    if (!arg) return this.status()
    const desired = parseSwitch(arg)
    if (desired === null) return this.reply('用法：#练度统计主题 开 / 关')
    return this.toggleOne(findFeature('statTheme'), desired)
  }

  async headerSourceCommand () {
    const arg = String(this.e?.msg || '').replace(/^#\s*头图来源\s*/i, '').trim()
    return this.setHeaderSource(arg)
  }

  async setHeaderSource (arg) {
    const state = getState()
    if (!arg) return this.reply(headerSourceText(state))

    const match = arg.match(/^(\S+)(?:\s+([\s\S]+))?$/)
    const mode = normalizeHeaderSource(match?.[1] || '')
    if (!mode) {
      return this.reply('头图来源只能是：本地 / 默认网站 / 自定义网站\n例如：#黑猫设置 头图来源 本地')
    }

    if (mode === 'custom') {
      let url = state.headerCustomUrl || ''
      const raw = (match[2] || '').trim()
      if (raw) {
        const checked = normalizeHeaderCustomUrl(raw)
        if (!checked.ok) return this.reply(`自定义头图网址无效：${checked.error}`)
        url = checked.url
      }
      if (!url) {
        return this.reply('请同时填写自定义头图网址，例如：\n#黑猫设置 头图来源 自定义网站 https://example.com/random-image')
      }
      if (!await this.save({ headerSource: 'custom', headerCustomUrl: url })) return
      return this.reply(`【HeiMiao】头图来源已切换为「自定义网站」\n网址：${url}\n即时生效`)
    }

    if (!await this.save({ headerSource: mode })) return
    return this.reply(`【HeiMiao】头图来源已切换为「${headerSourceLabel(mode)}」（即时生效）`)
  }

  async gitUpdate () {
    await this.reply('【HeiMiao】开始更新：正在拉取 GitHub 更新并同步本地改动…')
    const result = await updatePlugin({ root: ROOT })
    try {
      const level = result.ok ? 'info' : 'error'
      globalThis.logger?.[level]?.(`[黑猫更新] ${result.ok ? '完成' : '失败'}：${JSON.stringify({ ...result, error: result.error || undefined })}`)
    } catch {}
    return this.reply(formatUpdateResult(result))
  }
}
