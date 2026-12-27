/**
 * HeiMiao 全部功能开关的运行状态，持久化到 data/state.json
 *
 * data/ 已写进 .gitignore，不会进仓库；
 * 状态文件丢失时回落到默认值（全部功能默认开启）。
 * 锅巴网页设置、#黑猫设置 与主人命令都通过这里读写同一份状态。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_STATE } from './features.js'
import {
  HEADER_SOURCE_DEFAULT,
  isHeaderSource,
  normalizeHeaderCustomUrl,
} from './header-source.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const FILE = path.join(ROOT, 'data/state.json')

const DEFAULT_HEADER_SETTINGS = {
  headerSource: HEADER_SOURCE_DEFAULT,
  headerCustomUrl: '',
}

let state = { ...DEFAULT_STATE, ...DEFAULT_HEADER_SETTINGS }

try {
  const saved = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    for (const key of Object.keys(DEFAULT_STATE)) {
      if (typeof saved[key] === 'boolean') state[key] = saved[key]
    }
    if (isHeaderSource(saved.headerSource)) state.headerSource = saved.headerSource
    if (typeof saved.headerCustomUrl === 'string') {
      const checked = normalizeHeaderCustomUrl(saved.headerCustomUrl)
      state.headerCustomUrl = checked.ok ? checked.url : ''
    }
  }
} catch {}

function persist (next) {
  const dir = path.dirname(FILE)
  const temp = `${FILE}.${process.pid}.tmp`
  fs.mkdirSync(dir, { recursive: true })
  try {
    fs.writeFileSync(temp, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
    fs.renameSync(temp, FILE)
  } finally {
    try { fs.rmSync(temp, { force: true }) } catch {}
  }
}

export function getState () {
  return { ...state }
}

export function isOn (key) {
  return state[key] !== false
}

export function setState (patch) {
  const next = { ...state }
  if (patch && typeof patch === 'object' && !Array.isArray(patch)) {
    for (const key of Object.keys(DEFAULT_STATE)) {
      if (typeof patch[key] === 'boolean') next[key] = patch[key]
    }
    if (isHeaderSource(patch.headerSource)) next.headerSource = patch.headerSource
    if (typeof patch.headerCustomUrl === 'string') {
      const raw = patch.headerCustomUrl.trim()
      if (!raw) {
        next.headerCustomUrl = ''
      } else {
        const checked = normalizeHeaderCustomUrl(raw)
        if (!checked.ok) throw new Error(checked.error)
        next.headerCustomUrl = checked.url
      }
    }
  }
  // 先写盘成功再切换内存状态，避免写盘失败却让调用方误以为已保存。
  persist(next)
  state = next
  return getState()
}
