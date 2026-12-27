/**
 * 「#抽卡记录」黑夜主题：接管 miao 的 gacha/gacha-detail 返图。
 *
 * 不改 miao 任何文件：沿用原版的 GachaData（gacha.stat / luck / fiveLog / items）
 * 与分页信息，只把视觉替换为黑夜风格，并保留原版最核心的
 * 「日期 — 角色 — 图标 — 出金抽数条形图」时间轴。
 * 标题与头像遵循 QQ 用户身份： QQ 昵称 + 同一用户的圆角方形 QQ 头像。
 * 模板缺失或渲染异常时自动退回 miao 原模板。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { prepareNightAssets, avatarUrlForQQ } from './night-assets.js'
import { resolveQQName, fitTitleSize } from './qq-name.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const TPL_FILE = path.join(ROOT, 'resources', 'gacha-detail.html')
const FLAG = '__miaoGachaDetailTheme'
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

/** 原神 miao 的默认输出为 740 × 1.4；本主题版心 540px，用等效 scale 得到 864px 输出宽度。 */
function resolveRenderScale (cfgScale) {
  const miaoScale = Number(cfgScale) > 0 ? Number(cfgScale) : MIAO_DEFAULT_SCALE
  return (miaoScale / MIAO_DEFAULT_SCALE) * TARGET_OUTPUT_WIDTH / TEMPLATE_WIDTH
}

const STAT_LABELS = {
  gs: { allNum: '抽卡总数', fiveNum: '金卡数', wai: '歪 T.T', fourNum: '紫卡数', fiveAvg: '平均出金', upYs: 'UP原石' },
  sr: { allNum: '抽卡总数', fiveNum: '金卡数', wai: '歪 T.T', fourNum: '紫卡数', fiveAvg: '平均出金', upYs: 'UP星琼' },
}
const STAT_TONES = { allNum: 'blue', fiveNum: 'gold', wai: 'pink', fourNum: 'purple', fiveAvg: 'cyan', upYs: 'peach' }

function makeView (data, e = {}, resolvedName = '') {
  const gacha = data?.gacha || {}
  const stat = gacha.stat || {}
  const game = data?.game === 'sr' ? 'sr' : 'gs'
  const rawType = data?.type
  const isWeapon = rawType === 'weapon' || rawType === 302 || rawType === 12 || rawType === 22
  const max = isWeapon ? 80 : 90
  const poolName = String(data?.poolName || '角色')
  const uid = String(data?.uid || '')
  const qq = String(e?.user_id || '').trim()
  const senderName = String(e?.sender?.card || e?.sender?.nickname || '').trim()
  const userName = String(resolvedName || '').trim() || senderName || qq || '旅行者'
  const gameName = String(data?.face?.name || '').trim()
  const statMap = STAT_LABELS[game]
  const statItems = Object.entries(statMap)
    .filter(([key]) => stat[key])
    .map(([key, label]) => ({ key, label, value: stat[key], tone: STAT_TONES[key] || 'blue' }))

  const items = gacha.items || {}
  const fiveLog = Array.isArray(gacha.fiveLog) ? gacha.fiveLog : []
  const rows = fiveLog.map((ds, index) => {
    const item = items[ds.id] || {}
    const count = Number(ds.count) || 0
    const tier = count <= 10 ? 'gold' : count < max * 0.5 ? 'good' : count < max * 0.83 ? 'normal' : 'bad'
    const isPity = ds.id === 888 || item.abbr === '已抽' || item.name === '已抽'
    const isUp = !!ds.isUp && !isPity
    return {
      date: ds.date || '',
      showDate: index === 0 || fiveLog[index - 1]?.date !== ds.date,
      name: item.abbr || item.name || '未知',
      star: Number(item.star) || 5,
      kind: item.type === 'weapon' ? 'weapon' : 'char',
      img: String(item.img || ''),
      count,
      percent: Math.max(0, Math.min(100, count / max * 100)).toFixed(2),
      tier,
      isUp,
      // 短柱放不下柱内 UP 标签时，沿用原版把标签挂在柱尾外侧
      upOutside: isUp && count / max < 0.28,
      isPity,
      isBig: !!ds.isBig,
    }
  })

  const rawLuck = gacha.luck || null
  const luck = rawLuck ? {
    ...rawLuck,
    lineLabel: rawLuck.isUpPool ? 'UP平均' : '平均出金',
    lineValue: rawLuck.isUpPool ? rawLuck.upAvg : rawLuck.fiveAvg,
    lineExpectText: rawLuck.isUpPool
      ? `期望 ${rawLuck.upExpect} 抽（含歪）`
      : `期望 ${rawLuck.fiveExpect} 抽`,
    compareText: Number(rawLuck.fiveAvg) <= Number(rawLuck.fiveExpect) ? '出金快于理论期望' : '出金慢于理论期望',
  } : null

  return {
    uid,
    qq,
    userName,
    nameSize: fitTitleSize(userName, 350, 34, 24),
    gameName,
    game,
    gameLabel: game === 'sr' ? '星铁' : '原神',
    gameHash: game === 'sr' ? '*' : '#',
    poolName,
    max,
    isContinuation: Number(data?.pageInfo?.page) > 1,
    stat: { ...stat },
    statItems,
    luck,
    luckColor: luck?.color || '#e4c46a',
    rows,
    hiddenNum: Number(gacha.hiddenNum) || 0,
    shownNum: Number(gacha.shownNum) || 0,
    pageInfo: data?.pageInfo || null,
    yunzaiVersion: '',
    miaoVersion: '',
  }
}

export async function installGachaDetailTheme ({ findMiaoRoot: resolver, isEnabled = () => true } = {}) {
  try {
    if (!fs.existsSync(TPL_FILE)) {
      log('error', '[抽卡记录主题] 缺少 resources/gacha-detail.html，跳过')
      return false
    }
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) {
      log('error', '[抽卡记录主题] 未定位到 miao-plugin 目录，跳过')
      return false
    }
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) {
      log('error', '[抽卡记录主题] 未找到 miao Common.js，跳过')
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
        if (plugin === 'miao-plugin' && tplPath === 'gacha/gacha-detail' && cfg.e?.runtime?.render && data?.gacha) {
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
            'gacha-detail',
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
          log('debug', '[抽卡记录主题] 自定义模板渲染为空，改用 miao 原模板')
        }
      } catch (err) {
        log('error', `[抽卡记录主题] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[FLAG] = true
    log('info', '[抽卡记录主题] 已接管 miao gacha/gacha-detail（黑夜柱形图主题）')
    return true
  } catch (err) {
    log('error', `[抽卡记录主题] 装载失败：${err?.message || err}`)
    return false
  }
}

export { makeView, resolveRenderScale }
