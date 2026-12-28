/**
 * 角色面板美化：接管 miao 的 character/profile-detail 渲染
 *
 * 做法与 stat-theme 一致：包一层 miao 的 Common.render，命中角色面板时改用本插件的
 * 模板副本（内容与 miao 完全一致，只在 CSS 块后追加主题样式），数据原样透传。
 * 因此字段、循环、判断与 miao 原版逐一对应，只是视觉换成「深空」主题。
 * 顶部额外加一块 QQ 身份区（圆角方形头像 + QQ 昵称 + 游戏 UID），
 * 样式与 #面板（character/profile-list）的黑夜主题同源。
 *
 * 关闭 / 渲染失败 / 模板被删时自动退回 miao 原模板。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { prepareNightAssets, avatarUrlForQQ } from './night-assets.js'
import { getIdentityQQ, resolveQQName, fitTitleSize } from './qq-name.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const CSS_FILE = path.join(ROOT, 'resources', 'profile-detail-theme.css')
const TPL_FILE = path.join(ROOT, 'resources', 'profile-detail.html')
const FLAG = '__miaoPanelDetailTheme'

const log = (level, msg) => {
  try {
    globalThis.logger?.[level]?.(msg)
  } catch {}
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

const pad2 = (n) => String(n).padStart(2, '0')

/**
 * 顶部 QQ 身份区数据（与 #面板 主题保持同一套字段名：qq / userName / nameSize / timeLabel）。
 * 群内 @ 他人时显示被 @ 人的 QQ 头像与昵称，否则显示发指令者；与 miao 传入的面板数据无关。
 */
function makeHeaderView (data, e, resolvedName = '') {
  const qq = getIdentityQQ(e)
  const senderName = qq === String(e?.user_id || '') ? String(e?.sender?.card || e?.sender?.nickname || '').trim() : ''
  const userName = String(resolvedName || '').trim() || senderName || qq || '旅行者'
  const now = new Date()
  const nowText = `${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`
  const updateText = String(data?.data?.updateTime || data?.updateTime || '').trim()
  return {
    qq,
    userName,
    nameSize: fitTitleSize(userName, 360, 34, 24),
    timeLabel: updateText ? `更新于 ${updateText}` : `生成于 ${nowText}`,
    charName: String(data?.data?.name || '').trim(),
    gameLabel: data?.game === 'sr' ? '星铁' : '原神',
  }
}

export async function installPanelTheme ({ isEnabled = () => true, findMiaoRoot: resolver } = {}) {
  try {
    if (!fs.existsSync(TPL_FILE) || !fs.existsSync(CSS_FILE)) {
      log('error', '[面板主题] 缺少模板或样式文件，跳过')
      return false
    }
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) {
      log('error', '[面板主题] 未定位到 miao-plugin 目录，跳过')
      return false
    }
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) {
      log('error', '[面板主题] 未找到 miao Common.js，跳过')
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

    const original = Common.render

    Common.render = async function (arg1, arg2, arg3, arg4) {
      if (!isEnabled()) return original.apply(this, arguments)
      try {
        const is4 = arguments.length === 4 && typeof arg2 === 'string'
        const plugin = is4 ? String(arg1) : 'miao-plugin'
        const tplPath = is4 ? arg2 : arg1
        const data = is4 ? arg3 : arg2
        const cfg = (is4 ? arg4 : arg3) || {}
        if (plugin === 'miao-plugin' && tplPath === 'character/profile-detail' && cfg.e?.runtime?.render) {
          const themeCss = fs.readFileSync(CSS_FILE, 'utf8')
          const scale = Cfg && typeof Cfg.scale === 'function' ? Cfg.scale(cfg.scale || 1.6) : ''
          const e = cfg.e
          const view = makeHeaderView(data, e)
          view.userName = (await resolveQQName(e, view.qq)) || view.userName
          view.nameSize = fitTitleSize(view.userName, 360, 34, 24)
          const assets = await prepareNightAssets({ avatar: avatarUrlForQQ(view.qq) })
          const ret = await cfg.e.runtime.render(
            'HeiMiao',
            'profile-detail',
            {
              ...data,
              themeCss,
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
              defaultLayout: layoutPath + 'default.html',
              elemLayout: layoutPath + 'elem.html',
              sys: { scale }
            },
            {
              retType: cfg.retType || 'base64',
              recallMsg: cfg.recallMsg
            }
          )
          if (ret) return ret
          log('debug', '[面板主题] 自定义模板渲染为空，改用 miao 原模板')
        }
      } catch (err) {
        log('error', `[面板主题] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[FLAG] = true
    log('info', '[面板主题] 已接管 character/profile-detail（深空主题）')
    return true
  } catch (err) {
    log('error', `[面板主题] 装载失败：${err?.message || err}`)
    return false
  }
}

export { makeHeaderView }
