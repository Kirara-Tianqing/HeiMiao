/**
 * 接管 miao 的「练度统计」模板（character/profile-stat）
 *
 * 不改 miao 任何文件：包一层 miao 的 Common.render，
 * 命中 character/profile-stat 时改用本插件 resources/profile-stat.html（深色护眼主题）渲染，
 * 数据原样透传（avatars/info/updateTime/face/mode/week/game/uid）。
 *
 * 开关关闭或渲染失败时，自动降级为 miao 原模板。
 * miao 的路径由外部传入的 findMiaoRoot 动态定位，不写死相对层级。
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const FLAG = '__miaoPanelStatTheme'
const log = (level, msg) => {
  try { globalThis.logger?.[level]?.(msg) } catch {}
}

/**
 * 为练度统计补充群排行（与 #面板 / profile-list 头像左上角的 char.groupRank 同源）。
 *
 * 完全复用 miao 的 ProfileRank：
 * - 只有群聊、排名开关开启且当前 UID 满足参与条件时才展示；
 * - 与 #面板 一样遍历该玩家的全部面板角色调用 getRank(profile, false)，
 *   这样 Redis 中的排名数据与 #面板 保持一致；
 * - 把同一个 groupRank（rank / rankType 等）挂回练度统计的 avatar 上，供模板渲染。
 * 任何异常都只影响群排行列，不影响练度统计本身。
 */
export async function augmentStatGroupRank ({ data, e, Player, ProfileRank, Data } = {}) {
  const avatars = Array.isArray(data?.avatars) ? data.avatars : []
  const clear = () => {
    for (const avatar of avatars) {
      if (avatar && typeof avatar === 'object') avatar.groupRank = false
    }
    if (data && typeof data === 'object') {
      data.groupRank = false
      data.allowRank = false
      data.rankCfg = null
    }
  }
  clear()
  if (!data || !e || data.mode === 'talent' || !e.group_id || !data.uid) return false
  if (!Player || !ProfileRank || !Data) return false

  try {
    const uid = String(data.uid)
    const game = data.game === 'sr' ? 'sr' : 'gs'
    const groupId = e.group_id
    const player = Player.create(uid, game)
    const profiles = player?.getProfiles ? player.getProfiles() : {}
    // 与 #面板 完全相同的 UID 信息登记，保证后面的参与条件判断一致
    let isSelfUid = false
    try {
      if (e.runtime?.user) {
        const user = e.runtime.user
        const uids = typeof user.getCkUidList === 'function'
          ? (user.getCkUidList(game) || []).map(ds => ds.uid)
          : (user.ckUids || [])
        isSelfUid = uids.some(ds => ds === uid)
      }
    } catch {}
    if (typeof ProfileRank.setUidInfo === 'function') {
      const qq = (e.at && !e.atBot) ? e.at : e.user_id
      await ProfileRank.setUidInfo({ uid, profiles, qq, uidType: isSelfUid ? 'ck' : 'bind' })
    }
    const rank = await ProfileRank.create({ groupId, uid, qq: e.user_id })
    if (!rank) return false
    const [cfg, rankCfg] = await Promise.all([
      Data.importCfg('cfg'),
      ProfileRank.getGroupCfg(groupId),
    ])
    data.allowRank = !!rank.allowRank
    data.rankCfg = rankCfg || null
    data.groupRank = !!(rank && (cfg?.diyCfg?.groupRank || false) && rankCfg?.status !== 1)
    if (!data.groupRank || !rank.allowRank) return false

    const rankById = new Map()
    for (const profile of Object.values(profiles)) {
      try {
        const rankData = await rank.getRank(profile, false)
        if (rankData) rankById.set(String(profile.id), rankData)
      } catch (err) {
        log('warn', `[练度统计主题] 群排行读取失败（${profile?.name || profile?.id || '未知角色'}）：${err?.message || err}`)
      }
    }
    for (const avatar of avatars) {
      if (!avatar) continue
      const profile = player?.getAvatar ? player.getAvatar(avatar.id) : null
      avatar.groupRank = profile ? (rankById.get(String(profile.id)) || false) : false
    }
    return true
  } catch (err) {
    log('error', `[练度统计主题] 群排行获取失败：${err?.message || err}`)
    clear()
    return false
  }
}

/** 默认的 miao 根目录探测（外部未传时使用） */
function defaultFindMiaoRoot(baseDir) {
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

export async function installStatTheme ({ isEnabled = () => true, findMiaoRoot } = {}) {
  try {
    const root = typeof findMiaoRoot === 'function' ? findMiaoRoot() : ''
    const miaoRoot = root || defaultFindMiaoRoot(process.cwd())
    if (!miaoRoot) {
      log('error', '[练度统计主题] 未定位到 miao-plugin 目录，跳过')
      return false
    }
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) {
      log('error', '[练度统计主题] 未找到 miao Common.js，跳过')
      return false
    }
    const mod = await import(pathToFileURL(commonFile).href)
    const Common = mod.default || mod
    if (!Common || typeof Common.render !== 'function' || Common[FLAG]) return false

    let Player = null
    let ProfileRank = null
    let Data = null
    try {
      Player = (await import(pathToFileURL(path.join(miaoRoot, 'models', 'Player.js')).href)).default
      ProfileRank = (await import(pathToFileURL(path.join(miaoRoot, 'models', 'ProfileRank.js')).href)).default
      Data = (await import(pathToFileURL(path.join(miaoRoot, 'components', 'Data.js')).href)).default
    } catch (err) {
      log('error', `[练度统计主题] 群排行模块加载失败，将不显示群排行列：${err?.message || err}`)
    }

    // 必须在所有 await 之后再取上一次包装，避免并发装载时覆盖其它主题的 Common.render
    const original = Common.render
    Common.render = async function (arg1, arg2, arg3, arg4) {
      if (!isEnabled()) return original.apply(this, arguments)
      try {
        const is4 = arguments.length === 4 && typeof arg2 === 'string'
        const plugin = is4 ? String(arg1) : 'miao-plugin'
        const tplPath = is4 ? arg2 : arg1
        const data = is4 ? arg3 : arg2
        const cfg = (is4 ? arg4 : arg3) || {}
        if (plugin === 'miao-plugin' && tplPath === 'character/profile-stat' && cfg.e?.runtime?.render) {
          if (data && typeof data === 'object') {
            await augmentStatGroupRank({ data, e: cfg.e, Player, ProfileRank, Data })
          }
          const ret = await cfg.e.runtime.render('HeiMiao', 'profile-stat', data, {
            retType: cfg.retType || 'base64',
            recallMsg: cfg.recallMsg,
          })
          if (ret) return ret
          log('debug', '[练度统计主题] 自定义模板渲染为空，改用 miao 原模板')
        }
      } catch (err) {
        log('error', `[练度统计主题] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[FLAG] = true
    log('info', '[练度统计主题] 已接管 miao character/profile-stat（深色护眼）')
    return true
  } catch (err) {
    log('error', `[练度统计主题] 装载失败：${err?.message || err}`)
    return false
  }
}
