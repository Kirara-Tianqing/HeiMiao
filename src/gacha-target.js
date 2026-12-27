/**
 * 「@某人 + #抽卡统计 / #抽卡记录」补丁。
 *
 * miao 的 Gacha.stat / Gacha.detail 用 e.user.qq（发送者 QQ）去读
 * data/gachaJson/<QQ>/<UID>/<卡池>.json，但 UID 已经由 @ 解析成了对方的 UID；
 * 结果拿「发送者 QQ + 对方 UID」去查，永远查不到，只回一句「本地暂无抽卡信息」。
 *
 * 这里只在 @ 了别人（不是自己、不是机器人）时，临时把 e.user / e.user_id /
 * e.sender 切到被 @ 的人，让数据查找、标题昵称和头像都指向对方，调用结束立即还原。
 * 不改 miao 任何文件，出错时直接走原逻辑。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const FLAG = '__miaoGachaTargetAt'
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

/** 临时切到被 @ 的人执行 fn，结束后（无论成功失败）原样还原 e 上的字段 */
export async function runAsAtTarget (e, fn) {
  const backup = { user_id: e.user_id, user: e.user, uid: e.uid, sender: e.sender }
  const at = String(e.at)
  let member = null
  try {
    member = await e.group?.pickMember?.(at)
  } catch {}

  try {
    let targetUser = null
    try {
      targetUser = await e.runtime?.NoteUser?.create?.(at)
    } catch {}
    if (targetUser) {
      e.user = targetUser
    } else if (backup.user) {
      // 兜底：只覆盖 miao 读取记录用到的 .qq
      e.user = new Proxy(backup.user, {
        get (target, key, receiver) {
          return key === 'qq' ? at : Reflect.get(target, key, receiver)
        },
      })
    } else {
      e.user = { qq: at }
    }
    e.user_id = at
    // 标题昵称/头像取 e.sender；换成被 @ 人的群名片（取不到就交给 resolveQQName 自己查）
    e.sender = member || null
    // 清掉可能残留的 UID，让 getTargetUid 重新按 @ 解析对方 UID
    e.uid = undefined
    return await fn()
  } finally {
    e.user_id = backup.user_id
    e.user = backup.user
    e.uid = backup.uid
    e.sender = backup.sender
  }
}

export async function installGachaTarget ({ findMiaoRoot: resolver, isEnabled = () => true } = {}) {
  try {
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) return false
    const appFile = path.join(miaoRoot, 'apps', 'gacha.js')
    if (!fs.existsSync(appFile)) return false

    const mod = await import(pathToFileURL(appFile).href)
    const app = mod.default || mod
    const apps = app?.apps
    if (!apps) return false

    let patched = 0
    for (const key of ['stat', 'detail']) {
      const entry = apps[key]
      if (!entry || typeof entry.fn !== 'function' || entry.fn[FLAG]) continue
      const orig = entry.fn
      const wrapped = async function (e) {
        if (!isEnabled()) return orig.call(this, e)
        const at = e?.at ? String(e.at) : ''
        const selfId = String(e?.self_id || e?.bot?.uin || globalThis.Bot?.uin || '')
        const senderId = String(e?.user_id || '')
        if (!at || !/^\d+$/.test(at) || at === selfId || at === senderId) return orig.call(this, e)
        // 注意：被包装函数里闭包引用的是 app.apps[key].fn，因此这里改 entry.fn 即可生效
        return runAsAtTarget(e, () => orig.call(this, e))
      }
      wrapped[FLAG] = true
      entry.fn = wrapped
      patched++
    }

    if (patched) log('info', '[抽卡@对象] 已接管 miao gacha 的 @ 目标数据查找（stat / detail）')
    return patched > 0
  } catch (err) {
    log('error', `[抽卡@对象] 装载失败：${err?.message || err}`)
    return false
  }
}
