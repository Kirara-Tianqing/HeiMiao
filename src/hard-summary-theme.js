/**
 * 幽境危战黑夜战报主题：接管 miao 的 stat/hard-summary（#幽境危战 返回图）
 *
 * 不改 miao 任何文件：包一层 miao 的 Common.render，命中 stat/hard-summary 时改用
 * 本插件自己的黑夜主题模板（#状态 同源头图、#更新面板 同款配色与卡片语言）。
 * 数据完全沿用 miao 传入的 hard / avatars / uid，标题与头像改用发起查询的 QQ 用户：
 *   - hard.best 的难度、总用时；
 *   - hard.challs 的强敌、用时、队伍、最佳伤害与敌方特性；
 *   - avatars 的角色头像、等级、命座、天赋、武器、圣遗物与赋光标记。
 * 模板缺失或渲染异常时自动退回 miao 原模板。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { prepareNightAssets, avatarUrlForQQ } from './night-assets.js'
import { getIdentityQQ, resolveQQName, fitTitleSize } from './qq-name.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const TPL_FILE = path.join(ROOT, 'resources', 'hard-summary.html')
const FLAG = '__miaoHardSummaryTheme'
// 与 #更新面板 主题保持同样的 1040px 输出宽度；本主题版心 600px。
// 用等效 scale 并尊重 miao 传入的缩放系数，提高文字清晰度。
const TARGET_OUTPUT_WIDTH = 1040
const MIAO_DEFAULT_SCALE = 1.2
const TEMPLATE_WIDTH = 600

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

/** 把 miao 的 "MM-DD HH:mm:ss" 缩成 "MM.DD"，让顶部时间胶囊更紧凑 */
function shortDate (value) {
  const m = String(value || '').match(/(\d{1,2})-(\d{1,2})/)
  if (!m) return ''
  return `${m[1].padStart(2, '0')}.${m[2].padStart(2, '0')}`
}

function makeView (data, uid = '', e = {}, resolvedName = '') {
  const hard = data?.hard || {}
  const challs = Array.isArray(hard.challs) ? hard.challs : []
  const firstIcon = challs.find((c) => c?.monster?.icon)?.monster?.icon || ''
  const start = shortDate(hard.start_time)
  const end = shortDate(hard.end_time)
  const qq = getIdentityQQ(e)
  const senderName = qq === String(e?.user_id || '') ? String(e?.sender?.card || e?.sender?.nickname || '').trim() : ''
  const userName = String(resolvedName || '').trim() || senderName || qq || String(uid || '旅行者')
  return {
    uid: String(uid || data?.uid || ''),
    qq,
    userName,
    nameSize: fitTitleSize(userName, 360, 36, 24),
    period: start && end ? `${start} — ${end}` : '',
    versionLabel: hard.version ? `${hard.version}版本` : '版本未知',
    difficulty: hard.best?.difficulty != null ? `N${hard.best.difficulty}` : '—',
    totalSecond: hard.best?.second != null ? String(hard.best.second) : '—',
    challCount: challs.length,
    heroIcon: firstIcon,
    hasPopularity: Object.values(data?.avatars || {}).some((avatar) => avatar?.is_popularity),
    yunzaiVersion: '',
    miaoVersion: '',
  }
}

function resolveRenderScale (cfgScale) {
  const miaoScale = Number(cfgScale) > 0 ? Number(cfgScale) : MIAO_DEFAULT_SCALE
  return (miaoScale / MIAO_DEFAULT_SCALE) * TARGET_OUTPUT_WIDTH / TEMPLATE_WIDTH
}

export async function installHardSummaryTheme ({ findMiaoRoot: resolver, isEnabled = () => true } = {}) {
  try {
    if (!fs.existsSync(TPL_FILE)) {
      log('error', '[危战战报主题] 缺少 resources/hard-summary.html，跳过')
      return false
    }
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) {
      log('error', '[危战战报主题] 未定位到 miao-plugin 目录，跳过')
      return false
    }
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) {
      log('error', '[危战战报主题] 未找到 miao Common.js，跳过')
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
    const imgUrl = img => (/^[a-z][a-z0-9+.-]*:/i.test(img) ? img : `${resPath}${img}`)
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
        if (plugin === 'miao-plugin' && tplPath === 'stat/hard-summary' && cfg.e?.runtime?.render) {
          const e = cfg.e
          const view = makeView(data, data?.uid, e)
          view.userName = (await resolveQQName(e, view.qq)) || view.userName
          view.nameSize = fitTitleSize(view.userName, 360, 36, 24)
          view.yunzaiVersion = yunzaiVersion
          view.miaoVersion = miaoVersion
          const assets = await prepareNightAssets({ avatar: avatarUrlForQQ(view.qq) })
          const scaleValue = resolveRenderScale(cfg.scale)
          const scale = Cfg && typeof Cfg.scale === 'function'
            ? Cfg.scale(scaleValue)
            : `style=transform:scale(${scaleValue})`
          const ret = await cfg.e.runtime.render(
            'HeiMiao',
            'hard-summary',
            {
              ...data,
              uid: view.uid,
              view,
              talentKeys: ['a', 'e', 'q'],
              recordLabels: ['最强一击', '最高总伤害'],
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
              // 与 miao Render.render 的默认行为保持一致：未指定 retType 时自动 e.reply 图片。
              // HardChallengeSummary 直接 return Common.render(...)，不能强行改成 base64。
              retType: cfg.retType || (cfg.retMsgId ? 'msgId' : 'default'),
              recallMsg: cfg.recallMsg,
            }
          )
          if (ret) return ret
          log('debug', '[危战战报主题] 自定义模板渲染为空，改用 miao 原模板')
        }
      } catch (err) {
        log('error', `[危战战报主题] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[FLAG] = true
    log('info', '[危战战报主题] 已接管 miao stat/hard-summary（黑夜战报主题）')
    return true
  } catch (err) {
    log('error', `[危战战报主题] 装载失败：${err?.message || err}`)
    return false
  }
}

export { makeView, resolveRenderScale, shortDate }
