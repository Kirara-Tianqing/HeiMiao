/**
 * 「#6.7卡池 / #刻晴卡池详情」黑夜主题：接管 miao 的 gacha/gacha-info 返图。
 *
 * 不改 miao 任何文件：沿用 GachaPool 的 pools / groups / rows / reprint。
 * 保留每个卡池的版本、上下半、起止时间、集录标记，以及五星/四星角色与武器分组；
 * 视觉换成黑夜风格，物品图标统一为圆角方形。异常时自动退回 miao 原模板。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { prepareNightAssets } from './night-assets.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const TPL_FILE = path.join(ROOT, 'resources', 'gacha-info.html')
const FLAG = '__miaoGachaInfoTheme'
const TEMPLATE_WIDTH = 540
const TARGET_OUTPUT_WIDTH = 864
const MIAO_DEFAULT_SCALE = 1.4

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
  try { return JSON.parse(fs.readFileSync(file, 'utf8')).version || '' } catch { return '' }
}

function readMiaoVersion (miaoRoot) {
  try {
    const text = fs.readFileSync(path.join(miaoRoot, 'CHANGELOG.md'), 'utf8')
    const m = text.match(/^#\s*([^\s]+)/m)
    if (m) return m[1]
  } catch {}
  return readVersion(path.join(miaoRoot, 'package.json'))
}

function resolveRenderScale (cfgScale) {
  const miaoScale = Number(cfgScale) > 0 ? Number(cfgScale) : MIAO_DEFAULT_SCALE
  return (miaoScale / MIAO_DEFAULT_SCALE) * TARGET_OUTPUT_WIDTH / TEMPLATE_WIDTH
}

const ACCENTS = [
  { accent: '#7ac7ff', soft: 'rgba(122,199,255,.11)', line: 'rgba(122,199,255,.30)' },
  { accent: '#ffb1d1', soft: 'rgba(255,173,208,.11)', line: 'rgba(255,173,208,.30)' },
  { accent: '#ffb09a', soft: 'rgba(255,169,143,.11)', line: 'rgba(255,169,143,.30)' },
  { accent: '#d1b9ee', soft: 'rgba(190,167,224,.11)', line: 'rgba(190,167,224,.30)' },
  { accent: '#93d9ab', soft: 'rgba(139,212,163,.11)', line: 'rgba(139,212,163,.30)' },
  { accent: '#9fd7e5', soft: 'rgba(159,215,229,.11)', line: 'rgba(159,215,229,.30)' },
]

function makeView (data) {
  const game = data?.game === 'sr' ? 'sr' : 'gs'
  const rawPools = Array.isArray(data?.pools) ? data.pools : []
  const pools = rawPools.map((pool, pi) => {
    const accent = ACCENTS[pi % ACCENTS.length]
    const groups = (Array.isArray(pool?.groups) ? pool.groups : []).map((group) => {
      const rawTitle = String(group?.title || '')
      const kind = /武器|光锥/.test(rawTitle) ? 'weapon' : 'char'
      const title = game === 'sr' ? rawTitle.replace(/武器/g, '光锥') : rawTitle
      const star = Number(group?.star) || 5
      let count = 0
      const rows = (Array.isArray(group?.rows) ? group.rows : []).map((row) => (Array.isArray(row) ? row : []).map((item) => {
        const name = String(item?.name || '')
        count++
        return {
          name,
          displayName: name.length > 4 ? (item?.abbr || name) : name,
          img: String(item?.img || ''),
          star: Number(item?.star) || star,
        }
      }))
      return { title, kind, star, count, rows }
    })
    return {
      version: String(pool?.version || ''),
      half: String(pool?.half || ''),
      from: String(pool?.from || ''),
      to: String(pool?.to || ''),
      isMix: !!pool?.isMix,
      groups,
      ...accent,
    }
  })
  const reprint = rawPools.reprint || data?.reprint || null
  const versions = [...new Set(pools.map((p) => p.version).filter(Boolean))]
  const halves = [...new Set(pools.map((p) => p.half).filter(Boolean))]
  let heading = '卡池信息'
  if (versions.length === 1) {
    heading = `${versions[0]}${halves.length === 1 ? ` ${halves[0]}` : ''} 卡池`
  } else if (versions.length > 1) {
    heading = '历期卡池'
  }
  return {
    pools,
    reprint,
    game,
    gameLabel: game === 'sr' ? '星铁' : '原神',
    heading,
    subheading: `${game === 'sr' ? '星铁' : '原神'} · 共 ${pools.length} 期卡池`,
    yunzaiVersion: '',
    miaoVersion: '',
  }
}

export async function installGachaInfoTheme ({ findMiaoRoot: resolver, isEnabled = () => true } = {}) {
  try {
    if (!fs.existsSync(TPL_FILE)) {
      log('error', '[卡池信息主题] 缺少 resources/gacha-info.html，跳过')
      return false
    }
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) {
      log('error', '[卡池信息主题] 未定位到 miao-plugin 目录，跳过')
      return false
    }
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) {
      log('error', '[卡池信息主题] 未找到 miao Common.js，跳过')
      return false
    }

    const { default: Common } = await import(pathToFileURL(commonFile).href)
    if (!Common || typeof Common.render !== 'function' || Common[FLAG]) return false

    let Cfg = null
    try {
      const mod = await import(pathToFileURL(path.join(miaoRoot, 'components', 'Cfg.js')).href)
      Cfg = mod.default || mod
    } catch {}

    const resPath = path.join(miaoRoot, 'resources') + '/'
    const layoutPath = resPath + 'common/layout/'
    const imgUrl = img => (/^[a-z][a-z0-9+.-]*:/i.test(img) ? img : `${resPath}${String(img || '').replace(/^\/+/, '')}`)
    const yunzaiVersion = readVersion(path.join(process.cwd(), 'package.json'))
    const miaoVersion = readMiaoVersion(miaoRoot)
    const original = Common.render

    Common.render = async function (arg1, arg2, arg3, arg4) {
      if (!isEnabled()) return original.apply(this, arguments)
      try {
        const is4 = arguments.length === 4 && typeof arg2 === 'string'
        const plugin = is4 ? String(arg1) : 'miao-plugin'
        const tplPath = is4 ? arg2 : arg1
        const data = is4 ? arg3 : arg2
        const cfg = (is4 ? arg4 : arg3) || {}
        if (plugin === 'miao-plugin' && tplPath === 'gacha/gacha-info' && cfg.e?.runtime?.render && Array.isArray(data?.pools)) {
          const view = makeView(data)
          view.yunzaiVersion = yunzaiVersion
          view.miaoVersion = miaoVersion
          const assets = await prepareNightAssets()
          const scaleValue = resolveRenderScale(cfg.scale)
          const scale = Cfg && typeof Cfg.scale === 'function'
            ? Cfg.scale(scaleValue)
            : `style=transform:scale(${scaleValue})`
          const ret = await cfg.e.runtime.render(
            'HeiMiao',
            'gacha-info',
            {
              ...data,
              view,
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
              // Gacha.info 不传 retType，原版是自动 reply 图片，不能强行改成 base64。
              retType: cfg.retType || 'default',
              recallMsg: cfg.recallMsg,
            }
          )
          if (ret) return ret
          log('debug', '[卡池信息主题] 自定义模板渲染为空，改用 miao 原模板')
        }
      } catch (err) {
        log('error', `[卡池信息主题] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[FLAG] = true
    log('info', '[卡池信息主题] 已接管 miao gacha/gacha-info（黑夜卡池信息主题）')
    return true
  } catch (err) {
    log('error', `[卡池信息主题] 装载失败：${err?.message || err}`)
    return false
  }
}

export { makeView, resolveRenderScale }
