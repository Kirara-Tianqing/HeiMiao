/**
 * 头图来源设置：插件本地 / 默认网站 / 自定义网站
 *
 * 纯函数与选项定义集中在这里，state、#黑猫设置 命令与锅巴设置共用。
 */

export const HEADER_SOURCE_DEFAULT = 'local'

export const HEADER_SOURCE_OPTIONS = [
  {
    value: 'local',
    label: '插件本地',
    desc: '使用 data/headers 里的本地缓存，不发起网络请求',
  },
  {
    value: 'default',
    label: '默认网站',
    desc: '沿用 #状态 配置的 headimg_url（默认 t.alcy.cc）',
  },
  {
    value: 'custom',
    label: '自定义网站',
    desc: '使用自行填写的 http(s) 图源网址',
  },
]

const SOURCE_VALUES = new Set(HEADER_SOURCE_OPTIONS.map((item) => item.value))

const SOURCE_ALIASES = new Map([
  ['local', 'local'],
  ['本地', 'local'],
  ['本地缓存', 'local'],
  ['插件本地', 'local'],
  ['插件本地缓存', 'local'],
  ['default', 'default'],
  ['默认', 'default'],
  ['默认网站', 'default'],
  ['默认图源', 'default'],
  ['默认来源', 'default'],
  ['custom', 'custom'],
  ['自定义', 'custom'],
  ['自定义网站', 'custom'],
  ['自定义图源', 'custom'],
  ['自定义来源', 'custom'],
])

export function isHeaderSource (value) {
  return SOURCE_VALUES.has(value)
}

export function normalizeHeaderSource (value) {
  const text = String(value ?? '').trim().toLowerCase()
  return SOURCE_ALIASES.get(text) || ''
}

export function headerSourceLabel (value) {
  return HEADER_SOURCE_OPTIONS.find((item) => item.value === value)?.label || '插件本地'
}

/** 校验自定义头图网址：只接受 http(s)，去掉首尾空白与包裹用的尖括号 / 引号。 */
export function normalizeHeaderCustomUrl (value) {
  const raw = String(value ?? '')
    .trim()
    .replace(/^[<'"“”]+|[>'"“”]+$/g, '')
    .trim()
  if (!raw) return { ok: false, url: '', error: '请填写 http(s) 头图网址' }
  if (raw.length > 2048) return { ok: false, url: '', error: '头图网址过长（最多 2048 字符）' }
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    return { ok: false, url: '', error: '头图网址格式不正确' }
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, url: '', error: '头图网址只支持 http:// 或 https://' }
  }
  return { ok: true, url: raw, error: '' }
}
