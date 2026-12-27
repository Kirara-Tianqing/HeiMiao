/**
 * 面板列表黑夜主题：接管 miao 的 character/profile-list（#更新面板 返回图）
 *
 * 不改 miao 任何文件：包一层 miao 的 Common.render，命中 profile-list 时改用
 * 本插件自己的黑夜主题模板（暗色底、粉蓝强调色、#状态 同源头图）。
 * 数据完全沿用 miao 传入的 chars/uid/rankCfg/updateTime/servName/groupRank/allowRank/msg 等。
 * 模板缺失或渲染异常时自动退回 miao 原模板。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { prepareNightAssets, avatarUrlForQQ } from './night-assets.js'
import { resolveQQName, fitTitleSize } from './qq-name.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const TPL_FILE = path.join(ROOT, 'resources', 'profile-list.html')
const FLAG = '__miaoProfileListTheme'
// miao 原版输出：650px 版心 × scale 1.6 = 1040px 宽。
// 本主题版心 540px，用等效 scale 得到同样的 1040px 输出宽度（提高清晰度）。
const MIAO_BASE_WIDTH = 650
const MIAO_DEFAULT_SCALE = 1.6
const TEMPLATE_WIDTH = 540
function resolveRenderScale (cfgScale) {
  const miaoScale = Number(cfgScale) || MIAO_DEFAULT_SCALE
  return miaoScale * MIAO_BASE_WIDTH / TEMPLATE_WIDTH
}
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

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

function makeView (data, e, resolvedName = '') {
  const chars = Array.isArray(data?.chars) ? data.chars : []
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const nowText = `${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  const updateText = data?.updateTime?.profile || data?.updateTime?.mys || ''
  const qq = e?.at && !e?.atBot ? String(e.at) : String(e?.user_id || '')
  const senderName = qq === String(e?.user_id || '') ? String(e?.sender?.card || e?.sender?.nickname || '').trim() : ''
  const userName = String(resolvedName || '').trim() || senderName || qq || '旅行者'
  return {
    total: chars.length,
    newCount: chars.filter((c) => c?.isNew).length,
    star5: chars.filter((c) => Number(c?.star) === 5).length,
    star4: chars.filter((c) => Number(c?.star) === 4).length,
    qq,
    userName,
    nameSize: fitTitleSize(userName, 360, 34, 24),
    nowText,
    week: WEEK[now.getDay()],
    updateText,
    timeLabel: updateText ? `更新于 ${updateText}` : `生成于 ${nowText}`,
  }
}

export async function installProfileListTheme ({ findMiaoRoot: resolver, isEnabled = () => true } = {}) {
  try {
    if (!fs.existsSync(TPL_FILE)) {
      log('error', '[面板列表主题] 缺少 resources/profile-list.html，跳过')
      return false
    }
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) {
      log('error', '[面板列表主题] 未定位到 miao-plugin 目录，跳过')
      return false
    }
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) {
      log('error', '[面板列表主题] 未找到 miao Common.js，跳过')
      return false
    }

    const { default: Common } = await import(pathToFileURL(commonFile).href)
    if (!Common || typeof Common.render !== 'function' || Common[FLAG]) return false

    const resPath = path.join(miaoRoot, 'resources') + '/'
    const layoutPath = resPath + 'common/layout/'
    const imgUrl = img => (/^[a-z][a-z0-9+.-]*:/i.test(img) ? img : `${resPath}${img}`)

    let Cfg = null
    try {
      const mod = await import(pathToFileURL(path.join(miaoRoot, 'components', 'Cfg.js')).href)
      Cfg = mod.default || mod
    } catch {}

    const yunzaiVersion = readVersion(path.join(process.cwd(), 'package.json'))
    let miaoVersion = ''
    try {
      const log = fs.readFileSync(path.join(miaoRoot, 'CHANGELOG.md'), 'utf8')
      const m = log.match(/^#\s*([^\s]+)/m)
      if (m) miaoVersion = m[1]
    } catch {}
    if (!miaoVersion) miaoVersion = readVersion(path.join(miaoRoot, 'package.json'))

    const original = Common.render
    Common.render = async function (arg1, arg2, arg3, arg4) {
      if (!isEnabled()) return original.apply(this, arguments)
      try {
        const is4 = arguments.length === 4 && typeof arg2 === 'string'
        const plugin = is4 ? String(arg1) : 'miao-plugin'
        const tplPath = is4 ? arg2 : arg1
        const data = is4 ? arg3 : arg2
        const cfg = (is4 ? arg4 : arg3) || {}
        if (plugin === 'miao-plugin' && tplPath === 'character/profile-list' && cfg.e?.runtime?.render) {
          const e = cfg.e
          const view = makeView(data, e)
          view.userName = (await resolveQQName(e, view.qq)) || view.userName
          view.nameSize = fitTitleSize(view.userName, 360, 34, 24)
          const assets = await prepareNightAssets({ avatar: avatarUrlForQQ(view.qq) })
          const scaleValue = resolveRenderScale(cfg.scale)
          const scale = Cfg && typeof Cfg.scale === 'function'
            ? Cfg.scale(scaleValue)
            : `style=transform:scale(${scaleValue})`
          const ret = await e.runtime.render(
            'HeiMiao',
            'profile-list',
            {
              ...data,
              view: {
                ...view,
                yunzaiVersion,
                miaoVersion,
              },
              backgroundDataUrl: assets.backgroundDataUrl,
              avatarDataUrl: assets.avatarDataUrl,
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
              retType: cfg.retType || 'base64',
              recallMsg: cfg.recallMsg,
            }
          )
          if (ret) return ret
          log('debug', '[面板列表主题] 自定义模板渲染为空，改用 miao 原模板')
        }
      } catch (err) {
        log('error', `[面板列表主题] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[FLAG] = true
    log('info', '[面板列表主题] 已接管 miao character/profile-list（黑夜主题）')
    return true
  } catch (err) {
    log('error', `[面板列表主题] 装载失败：${err?.message || err}`)
    return false
  }
}

export { makeView, resolveRenderScale }
