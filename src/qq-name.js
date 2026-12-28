/**
 * 卡片标题用的 QQ 昵称与字号工具。
 *
 * 群内优先显示群名片，其次 QQ 昵称；查询 @ 的目标时先读群成员缓存，
 * 再回退 OneBot 接口。任何一步失败都退回 QQ 号，保证渲染不中断。
 */
function pickName (info) {
  if (!info) return ''
  return String(info.card || '').trim() || String(info.nickname || '').trim()
}

/**
 * 返回图顶部 QQ 身份区应展示的 QQ：
 * 群内 @ 他人时取被 @ 人，否则取发指令者（@机器人、@全体不算）。
 */
export function getIdentityQQ (e) {
  const at = String(e?.at || '').trim()
  const selfId = String(e?.self_id || e?.bot?.uin || globalThis.Bot?.uin || '')
  if (/^\d+$/.test(at) && !e?.atBot && at !== selfId) return at
  return String(e?.user_id || '').trim()
}

export async function resolveQQName (e, qq) {
  const id = String(qq || '').trim()
  if (!id) return ''
  if (id === String(e?.user_id || '')) {
    const name = pickName(e?.sender)
    if (name) return name
  }
  const groupId = e?.group_id ? String(e.group_id) : ''
  if (groupId) {
    try {
      const member = await e.group?.pickMember?.(id)
      const name = pickName(member)
      if (name) return name
    } catch {}
    try {
      const bot = e.bot || globalThis.Bot
      let info = null
      if (typeof bot?.getGroupMemberInfo === 'function') {
        info = await bot.getGroupMemberInfo(groupId, id)
      } else if (typeof bot?.sendApi === 'function') {
        const res = await bot.sendApi('get_group_member_info', { group_id: groupId, user_id: id })
        info = res?.data || res
      }
      const name = pickName(info)
      if (name) return name
    } catch {}
  }
  return id
}

/** 根据昵称的估算宽度收一点字号，避免长名字顶出标题区 */
export function fitTitleSize (text, maxWidth = 360, max = 40, min = 24) {
  let width = 0
  for (const ch of Array.from(String(text || ''))) {
    width += /[\u2E80-\uFFEF]/u.test(ch) ? 1 : 0.58
  }
  if (!width) return max
  return Math.max(min, Math.min(max, Math.floor(maxWidth / width)))
}
