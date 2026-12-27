/**
 * 黑夜主题共用素材：背景头图、QQ 头像、字体与爪印
 *
 * 数据源与 #状态（neko-status-plugin）保持一致：headimg_url 取它的配置，
 * 字体也复用其已安装的字体文件；任一项加载失败都只缺省该素材，不影响渲染。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const HEADER_CACHE_DIR = path.join(PLUGIN_ROOT, 'data', 'header-cache')
const HEADER_FETCH_TIMEOUT_MS = 6000

const PAW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="currentColor"><ellipse cx="32" cy="43" rx="14" ry="11"/><ellipse cx="11" cy="27" rx="6.5" ry="8.5" transform="rotate(-26 11 27)"/><ellipse cx="23" cy="15" rx="6.8" ry="9" transform="rotate(-10 23 15)"/><ellipse cx="41" cy="15" rx="6.8" ry="9" transform="rotate(10 41 15)"/><ellipse cx="53" cy="27" rx="6.5" ry="8.5" transform="rotate(26 53 27)"/></g></svg>`
export const PAW_URI = `data:image/svg+xml,${encodeURIComponent(PAW_SVG)}`

let fontsPromise = null

function fileToDataUri (file, fallbackMime = 'application/octet-stream') {
  try {
    const buf = fs.readFileSync(file)
    if (!buf.length) return null
    const ext = path.extname(file).toLowerCase()
    const mime = ext === '.ttf' ? 'font/ttf'
      : ext === '.otf' ? 'font/otf'
        : ext === '.png' ? 'image/png'
          : ext === '.webp' ? 'image/webp'
            : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg'
              : fallbackMime
    return `data:${mime};base64,${buf.toString('base64')}`
  } catch {
    return null
  }
}

function readHeaderCache (dir) {
  try {
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'header.json'), 'utf8'))
    if (meta?.file) {
      const buf = fs.readFileSync(path.join(dir, path.basename(meta.file)))
      if (buf.length) return `data:${meta.mime || 'image/jpeg'};base64,${buf.toString('base64')}`
    }
  } catch {}
  try {
    const files = fs.readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isFile() && /^header\.(webp|jpg|jpeg|png|gif)$/i.test(d.name))
      .map((d) => ({ file: path.join(dir, d.name), mtime: fs.statSync(path.join(dir, d.name)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime)
    for (const f of files) {
      const uri = fileToDataUri(f.file, 'image/jpeg')
      if (uri) return uri
    }
  } catch {}
  return null
}

function saveHeaderCache (dir, buf, mime, url) {
  try {
    fs.mkdirSync(dir, { recursive: true })
    const ext = mime === 'image/png' ? 'png' : mime === 'image/gif' ? 'gif' : mime === 'image/webp' ? 'webp' : 'jpg'
    const name = `header.${ext}`
    const file = path.join(dir, name)
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
    fs.writeFileSync(tmp, buf)
    fs.renameSync(tmp, file)
    fs.writeFileSync(path.join(dir, 'header.json'), JSON.stringify({ file: name, mime, source: url, savedAt: new Date().toISOString() }, null, 2))
    try {
      for (const old of fs.readdirSync(dir)) {
        if (old !== name && old !== 'header.json' && /^header\.(webp|jpg|jpeg|png|gif)(\.|$)/i.test(old)) fs.rmSync(path.join(dir, old), { force: true })
      }
    } catch {}
  } catch {}
}

/** 头图获取：6 秒超时/失败 → 本插件 data/header-cache 里的最近成功缓存 */
export async function fetchHeaderImageWithCache (url, opts = {}) {
  const cacheDir = opts.cacheDir || HEADER_CACHE_DIR
  const timeoutMs = Number(opts.timeoutMs) || HEADER_FETCH_TIMEOUT_MS
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'user-agent': 'Mozilla/5.0 (Yunzai HeiMiao night theme)' },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const buf = Buffer.from(await res.arrayBuffer())
    if (!buf.length) throw new Error('empty response')
    const mime = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase() || 'image/jpeg'
    if (!mime.startsWith('image/')) throw new Error(`not an image: ${mime}`)
    saveHeaderCache(cacheDir, buf, mime, url)
    return `data:${mime};base64,${buf.toString('base64')}`
  } catch {
    const cached = readHeaderCache(cacheDir)
    if (cached) {
      try { globalThis.logger?.warn?.('[面板列表主题] 头图获取超时/失败，使用本地缓存') } catch {}
      return cached
    }
    return null
  }
}

async function fetchDataUri (url, timeoutMs = 8000) {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'user-agent': 'Mozilla/5.0 (Yunzai HeiMiao night theme)' },
    })
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    if (!buf.length) return null
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase() || 'image/jpeg'
    return `data:${type};base64,${buf.toString('base64')}`
  } catch {
    return null
  }
}

async function loadImageData (source, timeoutMs = 8000) {
  if (!source) return null
  source = String(source).trim()
  if (!source) return null
  if (source === 'off' || source === 'none' || source === 'false') return null
  if (source.startsWith('data:')) return source
  if (/^https?:\/\//i.test(source)) return fetchDataUri(source, timeoutMs)
  const file = source.startsWith('file://') ? source.slice(7) : source
  return fileToDataUri(path.resolve(process.cwd(), file)) || null
}

function readNightHeadImageUrl () {
  try {
    const file = path.join(process.cwd(), 'plugins/neko-status-plugin/config/config/config.yaml')
    const text = fs.readFileSync(file, 'utf8')
    const m = text.match(/^\s*headimg_url\s*:\s*['"]?([^'"\n]+)['"]?\s*$/m)
    if (m && m[1]) return m[1].trim()
  } catch {}
  return 'https://t.alcy.cc/ysz'
}

/** 懒加载 #状态 正在用的同款字体（Gugi / HachiMaruPop / Hinted） */
export function loadNightFontFaces () {
  if (!fontsPromise) {
    fontsPromise = (async () => {
      const base = path.join(process.cwd(), 'plugins/neko-status-plugin/resources/template/default/assets/font')
      const wanted = [
        ['Gugi', 'Gugi-Regular.ttf'],
        ['HachiMaruPop', 'HachiMaruPop-Regular.ttf'],
        ['Hinted', 'hinted-RosaSans-Bold.ttf'],
      ]
      let css = ''
      for (const [family, name] of wanted) {
        const uri = fileToDataUri(path.join(base, name), 'font/ttf')
        if (uri) css += `@font-face{font-family:"${family}";src:url("${uri}") format("truetype");font-display:block}\n`
      }
      return css
    })()
  }
  return fontsPromise
}

/** 返回 { backgroundDataUrl, avatarDataUrl, fontFaces, pawUri }；任何素材失败都是 null */
export async function prepareNightAssets ({ avatar = '', headerCacheDir = HEADER_CACHE_DIR } = {}) {
  const headerSource = String(readNightHeadImageUrl() || '').trim()
  const headerPromise = /^https?:\/\//i.test(headerSource)
    ? fetchHeaderImageWithCache(headerSource, { cacheDir: headerCacheDir, timeoutMs: HEADER_FETCH_TIMEOUT_MS })
    : loadImageData(headerSource, 10000)
  const [backgroundDataUrl, avatarDataUrl, fontFaces] = await Promise.all([
    headerPromise,
    loadImageData(avatar, 5000),
    loadNightFontFaces(),
  ])
  return { backgroundDataUrl, avatarDataUrl, fontFaces, pawUri: PAW_URI }
}

export function avatarUrlForQQ (qq) {
  const id = String(qq || '').trim()
  if (!id) return ''
  return `https://q1.qlogo.cn/g?b=qq&s=640&nk=${encodeURIComponent(id)}`
}
