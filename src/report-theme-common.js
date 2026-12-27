/**
 * 深渊 / 剧诗 / 深渊配队 等战报类主题的公共接管器。
 *
 * 不改 miao 任何文件：按模板路径包裹 Common.render，命中后交给本插件自己的黑夜主题模板。
 * 统一使用 600 CSS px 版心、1040px 输出宽度，和 #更新面板 / #幽境危战 主题保持同宽。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { prepareNightAssets } from './night-assets.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const COMMON_CSS_FILE = path.join(ROOT, 'resources', 'battle-common.css')
const TEMPLATE_WIDTH = 600
const TARGET_OUTPUT_WIDTH = 1040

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

function readVersion (file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')).version || ''
  } catch {
    return ''
  }
}

function readMiaoVersion (miaoRoot) {
  try {
    const text = fs.readFileSync(path.join(miaoRoot, 'CHANGELOG.md'), 'utf8')
    const m = text.match(/^#\s*([^\s]+)/m)
    if (m) return m[1]
  } catch {}
  return readVersion(path.join(miaoRoot, 'package.json'))
}

function resolveRenderScale () {
  // 忽略各模板原始 scale 的差异，统一输出 1040px；用户配置的 renderScale 仍由 Cfg.scale 叠加。
  return TARGET_OUTPUT_WIDTH / TEMPLATE_WIDTH
}

/**
 * @param {object} opts
 * @param {string} opts.flag        挂在 Common 上的防重复标记
 * @param {string} opts.tplPath     miao 原模板路径，如 stat/abyss-summary
 * @param {string} opts.templateName 本插件模板名，如 abyss-summary
 * @param {string} opts.logTag      日志前缀，如 深渊战报主题
 * @param {Function} opts.buildView 将 miao 数据转成 view（可读 e）
 * @param {Function} [opts.isEnabled] 当前主题是否启用，关闭时直接走 miao 原逻辑
 * @param {Function} [opts.findMiaoRoot]
 */
export async function installReportTheme ({ flag, tplPath, templateName, logTag, buildView, findMiaoRoot: resolver, isEnabled = () => true } = {}) {
  try {
    const tplFile = path.join(ROOT, 'resources', `${templateName}.html`)
    if (!fs.existsSync(tplFile)) {
      log('error', `[${logTag}] 缺少 resources/${templateName}.html，跳过`)
      return false
    }
    if (!fs.existsSync(COMMON_CSS_FILE)) {
      log('error', `[${logTag}] 缺少 resources/battle-common.css，跳过`)
      return false
    }
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) {
      log('error', `[${logTag}] 未定位到 miao-plugin 目录，跳过`)
      return false
    }
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) {
      log('error', `[${logTag}] 未找到 miao Common.js，跳过`)
      return false
    }

    const { default: Common } = await import(pathToFileURL(commonFile).href)
    if (!Common || typeof Common.render !== 'function' || Common[flag]) return false

    let Cfg = null
    try {
      const mod = await import(pathToFileURL(path.join(miaoRoot, 'components', 'Cfg.js')).href)
      Cfg = mod.default || mod
    } catch {}

    const resPath = path.join(miaoRoot, 'resources') + '/'
    const layoutPath = resPath + 'common/layout/'
    const imgUrl = img => (/^[a-z][a-z0-9+.-]*:/i.test(img) ? img : `${resPath}${img}`)
    const yunzaiVersion = readVersion(path.join(process.cwd(), 'package.json'))
    const miaoVersion = readMiaoVersion(miaoRoot)
    const commonCss = fs.readFileSync(COMMON_CSS_FILE, 'utf8')
    const original = Common.render

    Common.render = async function (arg1, arg2, arg3, arg4) {
      if (!isEnabled()) return original.apply(this, arguments)
      try {
        const is4 = arguments.length === 4 && typeof arg2 === 'string'
        const plugin = is4 ? String(arg1) : 'miao-plugin'
        const currentTpl = is4 ? arg2 : arg1
        const data = is4 ? arg3 : arg2
        const cfg = (is4 ? arg4 : arg3) || {}
        if (plugin === 'miao-plugin' && currentTpl === tplPath && cfg.e?.runtime?.render) {
          const view = buildView(data || {}, cfg.e)
          view.yunzaiVersion = yunzaiVersion
          view.miaoVersion = miaoVersion
          const assets = await prepareNightAssets()
          const scaleValue = resolveRenderScale(cfg.scale)
          const scale = Cfg && typeof Cfg.scale === 'function'
            ? Cfg.scale(scaleValue)
            : `style=transform:scale(${scaleValue})`
          const ret = await cfg.e.runtime.render(
            'HeiMiao',
            templateName,
            {
              ...data,
              view,
              commonCss,
              backgroundDataUrl: assets.backgroundDataUrl,
              fontFaces: assets.fontFaces,
              pawUri: assets.pawUri,
              _res_path: resPath,
              _miao_path: resPath,
              _imgUrl: imgUrl,
              _layout_path: layoutPath,
              _tpl_path: resPath + 'common/tpl/',
              sys: { scale },
            },
            {
              // 保持与 miao Render.render 相同：未指定 retType 时自动 e.reply。
              retType: cfg.retType || (cfg.retMsgId ? 'msgId' : 'default'),
              recallMsg: cfg.recallMsg,
            }
          )
          if (ret) return ret
          log('debug', `[${logTag}] 自定义模板渲染为空，改用 miao 原模板`)
        }
      } catch (err) {
        log('error', `[${logTag}] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[flag] = true
    log('info', `[${logTag}] 已接管 miao ${tplPath}（黑夜战报主题）`)
    return true
  } catch (err) {
    log('error', `[${logTag}] 装载失败：${err?.message || err}`)
    return false
  }
}

export { TARGET_OUTPUT_WIDTH, TEMPLATE_WIDTH, resolveRenderScale, readVersion, readMiaoVersion }
