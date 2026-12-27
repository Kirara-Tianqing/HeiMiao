/**
 * 两个开关的运行状态，持久化到 data/state.json
 *
 * data/ 已写进 .gitignore，不会进仓库；
 * 状态文件丢失时回落到默认值（两个开关都开）。
 * 锅巴网页设置与主人命令都通过这里读写同一份状态。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const FILE = path.join(ROOT, 'data/state.json')

const DEFAULTS = {
  /** 面板服务失败时自动切换米游社接口 */
  panelSwitch: true,
  /** 练度统计深色主题 */
  statTheme: true,
}

let state = { ...DEFAULTS }

try {
  state = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }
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
  const next = { ...state, ...patch }
  // 先写盘成功再切换内存状态，避免写盘失败却让调用方误以为已保存。
  persist(next)
  state = next
  return getState()
}
