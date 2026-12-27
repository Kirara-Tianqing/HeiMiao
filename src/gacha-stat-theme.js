/**
 * 「#角色统计 / #武器统计 / #全部统计」黑夜主题：接管 miao 的 gacha/gacha-stat 返图。
 *
 * 不改 miao 任何文件：沿用 GachaData.stat 的 versionData / totalStat / itemMap。
 * 原版的「顶部六项总览 + 每个版本一张卡池卡片（版本、UP 名、时间、统计、4/5 星物品）」全部保留，
 * 视觉换成黑夜风格，并统一使用 QQ 昵称 + 同用户的圆角方形 QQ 头像。
 * 模板缺失或渲染异常自动退回 miao 原模板。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { prepareNightAssets, avatarUrlForQQ } from './night-assets.js'
import { resolveQQName, fitTitleSize } from './qq-name.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const TPL_FILE = path.join(ROOT, 'resources', 'gacha-stat.html')
const FLAG = '__miaoGachaStatTheme'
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

const TOTAL_LABELS = { totalNum: '抽卡总数', star5Num: '金卡', c5UpNum: 'UP角色', w5UpNum: 'UP武器', star4Num: '紫卡', avgUpNum: '平均UP抽' }
const TOTAL_TONES = { totalNum: 'blue', star5Num: 'gold', c5UpNum: 'pink', w5UpNum: 'peach', star4Num: 'purple', avgUpNum: 'cyan' }
const VERSION_LABELS = { totalNum: '总抽卡', star5Num: '金卡', upNum: 'UP金卡', c4Num: '紫角色', w4Num: '紫武器' }
const VERSION_ACCENTS = [
  { accent: '#7ac7ff', soft: 'rgba(122,199,255,.11)', line: 'rgba(122,199,255,.30)' },
  { accent: '#ffb1d1', soft: 'rgba(255,173,208,.11)', line: 'rgba(255,173,208,.30)' },
  { accent: '#ffb09a', soft: 'rgba(255,169,143,.11)', line: 'rgba(255,169,143,.30)' },
  { accent: '#d1b9ee', soft: 'rgba(190,167,224,.11)', line: 'rgba(190,167,224,.30)' },
  { accent: '#93d9ab', soft: 'rgba(139,212,163,.11)', line: 'rgba(139,212,163,.30)' },
  { accent: '#9fd7e5', soft: 'rgba(159,215,229,.11)', line: 'rgba(159,215,229,.30)' },
]

function makeView (data, e = {}, resolvedName = '') {
  const gacha = data?.gacha || {}
  const totals = gacha.totalStat || {}
  const itemMap = gacha.itemMap || {}
  const game = data?.game === 'sr' ? 'sr' : 'gs'
  const poolName = String(data?.poolName || '抽卡')
  const uid = String(data?.uid || '')
  const qq = String(e?.user_id || '').trim()
  const senderName = String(e?.sender?.card || e?.sender?.nickname || '').trim()
  const userName = String(resolvedName || '').trim() || senderName || qq || '旅行者'
  const gameName = String(data?.face?.name || '').trim()

  const totalStats = Object.entries(TOTAL_LABELS)
    .filter(([key]) => totals[key])
    .map(([key, label]) => ({ key, label, value: totals[key], tone: TOTAL_TONES[key] || 'blue' }))

  const versions = (Array.isArray(gacha.versionData) ? gacha.versionData : []).map((v, vi) => {
    const accent = VERSION_ACCENTS[vi % VERSION_ACCENTS.length]
    const vs = v?.stats || {}
    const stats = Object.entries(VERSION_LABELS)
      .filter(([key]) => Number(vs[key]) > 0)
      .map(([key, label]) => ({ key, label, value: Number(vs[key]) || 0 }))
    const items = (Array.isArray(v?.items) ? v.items : [])
      .map((ds) => {
        const item = itemMap[ds.id] || {}
        const star = Number(item.star) || 0
        if (star !== 4 && star !== 5) return null
        const name = String(item.name || '')
        return {
          id: ds.id,
          name,
          displayName: name.length > 4 ? (item.abbr || name) : name,
          img: String(item.img || ''),
          kind: item.type === 'weapon' ? 'weapon' : 'char',
          star,
          num: Number(ds.num) || 0,
          isUp: !!ds.isUp,
        }
      })
      .filter(Boolean)
    return {
      version: String(v?.version || ''),
      half: String(v?.half || ''),
      from: String(v?.from || ''),
      to: String(v?.to || ''),
      name: String(v?.name || ''),
      stats,
      items,
      ...accent,
    }
  })

  return {
    uid,
    qq,
    userName,
    nameSize: fitTitleSize(userName, 350, 34, 24),
    game,
    gameLabel: game === 'sr' ? '星铁' : '原神',
    gameHash: game === 'sr' ? '*' : '#',
    gameName,
    poolName,
    isMix: !!gacha.isMix,
    total: { ...totals },
    totalStats,
    versions,
    isContinuation: Number(data?.pageInfo?.page) > 1,
    hiddenNum: Number(gacha.hiddenNum) || 0,
    shownNum: Number(gacha.shownNum) || 0,
    pageInfo: data?.pageInfo || null,
    yunzaiVersion: '',
    miaoVersion: '',
  }
}

export async function installGachaStatTheme ({ findMiaoRoot: resolver, isEnabled = () => true } = {}) {
  try {
    if (!fs.existsSync(TPL_FILE)) {
      log('error', '[抽卡统计主题] 缺少 resources/gacha-stat.html，跳过')
      return false
    }
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) {
      log('error', '[抽卡统计主题] 未定位到 miao-plugin 目录，跳过')
      return false
    }
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) {
      log('error', '[抽卡统计主题] 未找到 miao Common.js，跳过')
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
    // 读取 original 必须紧挨着赋值；此前不要有 await，避免和其他主题并发装载时互相覆盖。
    const original = Common.render

    Common.render = async function (arg1, arg2, arg3, arg4) {
      if (!isEnabled()) return original.apply(this, arguments)
      try {
        const is4 = arguments.length === 4 && typeof arg2 === 'string'
        const plugin = is4 ? String(arg1) : 'miao-plugin'
        const tplPath = is4 ? arg2 : arg1
        const data = is4 ? arg3 : arg2
        const cfg = (is4 ? arg4 : arg3) || {}
        if (plugin === 'miao-plugin' && tplPath === 'gacha/gacha-stat' && cfg.e?.runtime?.render && data?.gacha) {
          const e = cfg.e
          const view = makeView(data, e)
          view.userName = (await resolveQQName(e, view.qq)) || view.userName
          view.nameSize = fitTitleSize(view.userName, 350, 34, 24)
          view.yunzaiVersion = yunzaiVersion
          view.miaoVersion = miaoVersion
          const assets = await prepareNightAssets({ avatar: avatarUrlForQQ(view.qq) })
          const scaleValue = resolveRenderScale(cfg.scale)
          const scale = Cfg && typeof Cfg.scale === 'function'
            ? Cfg.scale(scaleValue)
            : `style=transform:scale(${scaleValue})`
          const ret = await e.runtime.render(
            'HeiMiao',
            'gacha-stat',
            {
              ...data,
              view,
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
          log('debug', '[抽卡统计主题] 自定义模板渲染为空，改用 miao 原模板')
        }
      } catch (err) {
        log('error', `[抽卡统计主题] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[FLAG] = true
    log('info', '[抽卡统计主题] 已接管 miao gacha/gacha-stat（黑夜卡池统计主题）')
    return true
  } catch (err) {
    log('error', `[抽卡统计主题] 装载失败：${err?.message || err}`)
    return false
  }
}

export { makeView, resolveRenderScale }
