/**
 * 实验性 WIKI 扩展主题（未接入 index.js，不使用功能开关）。
 * 当前 WIKI 指令继续使用 miao 原版图片；保留此模块便于以后独立维护。
 * - wiki/calendar              #日历 / #星铁日历 / #绝区零日历
 * - wiki/today-material        #今日素材 / #明日天赋
 * - wiki/character-wiki        #刻晴图鉴 / #刻晴资料
 * - wiki/character-material    #刻晴材料
 * - wiki/character-talent      #刻晴天赋 / #刻晴命座 / #星铁流萤行迹
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const FLAG = '__miaoWikiExtraThemes'
const CSS_FILE = path.join(ROOT, 'resources', 'wiki-extra-common.css')
const ELEM_CLASS = { 火: 'pyro', 冰: 'cryo', 风: 'anemo', 雷: 'electro', 量子: 'quantum', 虚数: 'geo', 物理: 'sr' }

const WIKI_THEMES = {
  'wiki/calendar': { key: 'wikiCalendarTheme', tpl: 'wiki-calendar' },
  'wiki/today-material': { key: 'wikiTodayTheme', tpl: 'wiki-today-material' },
  'wiki/character-wiki': { key: 'wikiCharacterWikiTheme', tpl: 'wiki-character-wiki' },
  'wiki/character-material': { key: 'wikiCharacterMaterialTheme', tpl: 'wiki-character-material' },
  'wiki/character-talent': { key: 'wikiCharacterTalentTheme', tpl: 'wiki-character-talent' },
}

const log = (level, msg) => {
  try { globalThis.logger?.[level]?.(msg) } catch {}
}

function findMiaoRoot (baseDir) {
  let dir = baseDir
  for (let i = 0; i < 6; i++) {
    for (const p of [path.join(dir, 'plugins', 'miao-plugin'), path.join(dir, 'miao-plugin')]) {
      try {
        if (fs.existsSync(path.join(p, 'components', 'Common.js'))) return p
      } catch {}
    }
    const parent = path.dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return ''
}

function readJsonVersion (file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')).version || '' } catch { return '' }
}

function readMiaoVersion (miaoRoot) {
  try {
    const m = fs.readFileSync(path.join(miaoRoot, 'CHANGELOG.md'), 'utf8').match(/^#\s*([^\s]+)/m)
    if (m) return m[1]
  } catch {}
  return readJsonVersion(path.join(miaoRoot, 'package.json'))
}

export async function installWikiExtraThemes ({ findMiaoRoot: resolver, isEnabled = () => true } = {}) {
  try {
    for (const { tpl } of Object.values(WIKI_THEMES)) {
      if (!fs.existsSync(path.join(ROOT, 'resources', `${tpl}.html`))) {
        log('error', `[Wiki扩展主题] 缺少 resources/${tpl}.html，跳过`)
        return false
      }
    }
    if (!fs.existsSync(CSS_FILE)) {
      log('error', '[Wiki扩展主题] 缺少 resources/wiki-extra-common.css，跳过')
      return false
    }
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) return false
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) return false
    const { default: Common } = await import(pathToFileURL(commonFile).href)
    if (!Common || typeof Common.render !== 'function' || Common[FLAG]) return false

    let Cfg = null
    try {
      const mod = await import(pathToFileURL(path.join(miaoRoot, 'components', 'Cfg.js')).href)
      Cfg = mod.default || mod
    } catch {}

    const resPath = path.join(miaoRoot, 'resources') + '/'
    const tplPath = path.join(miaoRoot, 'resources', 'common', 'tpl') + '/'
    const imgUrl = img => (/^[a-z][a-z0-9+.-]*:/i.test(img) ? img : `${resPath}${String(img || '').replace(/^\/+/, '')}`)
    const yunzaiVersion = readJsonVersion(path.join(process.cwd(), 'package.json'))
    const miaoVersion = readMiaoVersion(miaoRoot)
    const original = Common.render

    Common.render = async function (arg1, arg2, arg3, arg4) {
      try {
        const is4 = arguments.length === 4 && typeof arg2 === 'string'
        const plugin = is4 ? String(arg1) : 'miao-plugin'
        const sourceTpl = is4 ? arg2 : arg1
        const data = is4 ? arg3 : arg2
        const cfg = (is4 ? arg4 : arg3) || {}
        const theme = WIKI_THEMES[sourceTpl]
        const tpl = theme?.tpl
        if (plugin === 'miao-plugin' && theme && isEnabled(theme.key) && cfg.e?.runtime?.render) {
          const e = cfg.e
          const elemCls = ELEM_CLASS[data?.elem] || data?.elem || 'hydro'
          let scaleValue = cfg.scale || 1
          const scale = Cfg && typeof Cfg.scale === 'function'
            ? Cfg.scale(scaleValue)
            : `style=transform:scale(${scaleValue})`
          // 每次渲染都读取磁盘 CSS，调色后无需重启。
          const wikiCss = fs.readFileSync(CSS_FILE, 'utf8')
          const ret = await e.runtime.render('HeiMiao', tpl, {
            ...data,
            night: { yunzaiVersion, miaoVersion, elemCls },
            elemCls,
            wikiCss,
            _res_path: resPath,
            _miao_path: resPath,
            _tpl_path: tplPath,
            _imgUrl: imgUrl,
            sys: { scale },
          }, {
            retType: cfg.retType || (cfg.retMsgId ? 'msgId' : 'default'),
            recallMsg: cfg.recallMsg,
          })
          if (ret) return ret
          log('debug', `[Wiki扩展主题] ${tpl} 渲染为空，改用 miao 原模板`)
        }
      } catch (err) {
        log('error', `[Wiki扩展主题] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[FLAG] = true
    log('info', '[Wiki扩展主题] 已接管 5 个 miao WIKI 模板（保留原版排布）')
    return true
  } catch (err) {
    log('error', `[Wiki扩展主题] 装载失败：${err?.message || err}`)
    return false
  }
}
