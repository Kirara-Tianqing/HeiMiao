#!/usr/bin/env node
/**
 * 从默认头图来源网站（t.alcy.cc）礼貌地缓存一批头图到 plugins/HeiMiao/data/headers。
 *
 * 遵守的限速策略：
 *   - 一次只下载 1 张（没有并发）
 *   - 两次网络请求之间至少间隔 --delay 毫秒（默认 1200ms，并附带随机抖动）
 *   - 使用网站公开的 JSON 接口一次取链接，分类最多取 50 条；默认 ys + pc 共 100 张
 *   - 使用网站支持的 w=960 缩略尺寸，单张约 60~200KB，远小于原图
 *   - 遇到 429 / 5xx 会按 Retry-After 或指数退避重试，不反复硬刷
 *   - 支持 manifest 断点续传：已下载的文件不会重复下载
 *
 * 用法：node tools/cache-headers.mjs [--count=100] [--width=960] [--delay=1200] [--categories=ys,pc]
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = path.join(ROOT, 'data', 'headers')
const MANIFEST_FILE = path.join(OUT_DIR, 'manifest.json')
const ORIGIN = 'https://t.alcy.cc'
const API_URL = `${ORIGIN}/json`
const USER_AGENT = 'HeiMiao-HeaderCache/1.0 (Yunzai plugin; polite sequential download)'

const rawArgs = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, ...rest] = arg.replace(/^--/, '').split('=')
  return [key, rest.length ? rest.join('=') : '1']
}))
const count = Math.max(1, Math.min(500, Number(rawArgs.count) || 100))
const width = Math.max(320, Math.min(2048, Number(rawArgs.width) || 960))
const delayMs = Math.max(600, Number(rawArgs.delay) || 1200)
const categories = String(rawArgs.categories || 'ys,pc')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter((s) => /^[a-z0-9_-]+$/.test(s))
if (!categories.length) categories.push('ys', 'pc')

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const politeDelay = () => sleep(delayMs + Math.floor(Math.random() * 350))

function readManifest () {
  try {
    const parsed = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'))
    if (parsed && Array.isArray(parsed.items)) return parsed
  } catch {}
  return { version: 1, origin: ORIGIN, items: [] }
}

function writeManifest (manifest) {
  const text = `${JSON.stringify(manifest, null, 2)}\n`
  const temp = `${MANIFEST_FILE}.${process.pid}.tmp`
  fs.writeFileSync(temp, text, 'utf8')
  fs.renameSync(temp, MANIFEST_FILE)
}

function retryAfterMs (res, attempt) {
  const header = res.headers.get('retry-after')
  if (header) {
    const seconds = Number(header)
    if (Number.isFinite(seconds) && seconds > 0) return Math.min(120000, seconds * 1000)
    const date = Date.parse(header)
    if (Number.isFinite(date)) return Math.min(120000, Math.max(1000, date - Date.now()))
  }
  return 5000 * (attempt + 1)
}

async function request (url, timeoutMs = 30000) {
  let lastError = null
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
        headers: { 'user-agent': USER_AGENT, 'accept': '*/*' },
      })
      if (res.status === 429 || res.status >= 500) {
        const wait = retryAfterMs(res, attempt)
        console.warn(`[cache-headers] HTTP ${res.status}，等待 ${Math.round(wait / 1000)}s 后重试：${url}`)
        await sleep(wait)
        continue
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res
    } catch (err) {
      lastError = err
      if (attempt < 2) {
        const wait = 4000 * (attempt + 1)
        console.warn(`[cache-headers] 请求失败（${err?.message || err}），${wait / 1000}s 后重试：${url}`)
        await sleep(wait)
      }
    }
  }
  throw lastError || new Error(`请求失败：${url}`)
}

function imageType (buf) {
  if (!buf || buf.length < 12) return ''
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp'
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png'
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg'
  if (buf.subarray(0, 4).toString('latin1') === 'GIF8') return 'gif'
  if (buf.subarray(4, 8).toString('latin1') === 'ftyp') return 'avif'
  return ''
}

async function fetchCandidates (category, want) {
  const url = new URL(API_URL)
  url.searchParams.set(category, String(want))
  url.searchParams.set('w', String(width))
  const res = await request(url.href)
  const data = await res.json()
  if (!Array.isArray(data?.data)) throw new Error(`接口返回格式异常：${category}`)
  return data.data
    .filter((item) => item && typeof item.link === 'string' && /^https?:\/\//i.test(item.link))
    .map((item) => ({ id: String(item.id || item.link), link: item.link, category }))
}

async function downloadCandidate (candidate) {
  const res = await request(candidate.link, 60000)
  const contentType = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
  const buf = Buffer.from(await res.arrayBuffer())
  const ext = imageType(buf)
  if (!ext) throw new Error(`不是图片（content-type: ${contentType || 'unknown'}）`)
  if (buf.length > 4 * 1024 * 1024) throw new Error(`图片过大：${buf.length} bytes`)
  if (contentType.startsWith('image/') === false) console.warn(`[cache-headers] 警告：content-type 非 image：${contentType || 'unknown'}`)
  if (contentType.includes('svg')) throw new Error('拒绝 SVG，只缓存位图')
  const base = candidate.id.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_') || `img-${Date.now()}`
  const file = `${candidate.category}-${base}.${ext}`
  const target = path.join(OUT_DIR, file)
  if (fs.existsSync(target)) return null
  const temp = `${target}.${process.pid}.tmp`
  fs.writeFileSync(temp, buf)
  fs.renameSync(temp, target)
  return {
    file,
    id: `${candidate.category}/${candidate.id}`,
    category: candidate.category,
    link: candidate.link,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  }
}

async function main () {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  const manifest = readManifest()
  const previousItems = Array.isArray(manifest.items) ? manifest.items : []
  const items = previousItems.filter((item) => item?.file && fs.existsSync(path.join(OUT_DIR, path.basename(item.file))))
  const seenKeys = new Set(items.map((item) => item.id).filter(Boolean))
  const seenHashes = new Set(items.map((item) => item.sha256).filter(Boolean))
  manifest.version = 1
  manifest.origin = ORIGIN
  manifest.width = width
  manifest.items = items

  if (items.length >= count) {
    console.log(`[cache-headers] 本地已有 ${items.length} 张，已达到目标 ${count} 张，无需再请求来源网站。`)
    return
  }
  console.log(`[cache-headers] 现有 ${items.length} 张，目标 ${count} 张；来源 ${ORIGIN}；分类 ${categories.join(' + ')}；宽度 ${width}px；请求间隔 ≥${delayMs}ms（串行）`)

  let requests = 0
  let stagnantRounds = 0
  while (items.length < count && stagnantRounds < 3) {
    let addedThisRound = 0
    for (const category of categories) {
      if (items.length >= count) break
      const want = Math.min(50, count - items.length)
      if (requests > 0) await politeDelay()
      requests++
      let candidates = []
      try {
        candidates = await fetchCandidates(category, want)
      } catch (err) {
        console.warn(`[cache-headers] 获取 ${category} 链接失败：${err?.message || err}`)
        continue
      }
      for (const candidate of candidates) {
        if (items.length >= count) break
        const key = `${candidate.category}/${candidate.id}`
        if (seenKeys.has(key)) continue
        await politeDelay()
        try {
          const entry = await downloadCandidate(candidate)
          if (!entry) continue
          if (seenHashes.has(entry.sha256)) {
            fs.rmSync(path.join(OUT_DIR, entry.file), { force: true })
            continue
          }
          seenKeys.add(key)
          seenHashes.add(entry.sha256)
          items.push(entry)
          addedThisRound++
          manifest.items = items
          manifest.count = items.length
          manifest.updatedAt = new Date().toISOString()
          writeManifest(manifest)
          console.log(`[cache-headers] ${items.length}/${count} ${entry.file} ${(entry.bytes / 1024).toFixed(1)}KB`)
        } catch (err) {
          console.warn(`[cache-headers] 下载失败 ${candidate.link}：${err?.message || err}`)
        }
      }
    }
    stagnantRounds = addedThisRound ? 0 : stagnantRounds + 1
  }

  manifest.count = items.length
  manifest.updatedAt = new Date().toISOString()
  writeManifest(manifest)
  console.log(`[cache-headers] 完成：${items.length}/${count} 张，目录 ${OUT_DIR}`)
  if (items.length < count) process.exitCode = 1
}

await main()
