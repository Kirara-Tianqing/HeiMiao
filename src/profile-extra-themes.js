/**
 * 角色面板扩展主题（8 个 miao 模板）：
 * - character/avatar-list            #角色查询 / #喵喵角色
 * - character/character-list         #喵喵角色 + 筛选条件
 * - character/character-filter-help  #角色筛选帮助
 * - character/artis-mark             #刻晴圣遗物
 * - character/artis-list             #圣遗物列表 / #遗器列表
 * - character/rank-profile-list      #刻晴排行 / #群内最强刻晴
 * - character/character-card         #喵喵角色卡片
 * - wiki/character-grow              #养成计算
 *
 * 只包裹 Common.render，不改 miao 原文件；每个模板的异常都会降级回 miao 原模板。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { prepareNightAssets, avatarUrlForQQ } from './night-assets.js'
import { getIdentityQQ, resolveQQName, fitTitleSize } from './qq-name.js'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const FLAG = '__miaoProfileExtraThemes'
const GROW_PATCH_FLAG = '__miaoOptimizeGrowPunctuation'
const TEMPLATE_WIDTH = 540
const OUTPUT_WIDTH = 864
const RENDER_SCALE = OUTPUT_WIDTH / TEMPLATE_WIDTH
const COMMON_CSS_FILE = path.join(ROOT, 'resources', 'profile-extra-common.css')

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
  try { return JSON.parse(fs.readFileSync(file, 'utf8')).version || '' } catch { return '' }
}

function readMiaoVersion (miaoRoot) {
  try {
    const text = fs.readFileSync(path.join(miaoRoot, 'CHANGELOG.md'), 'utf8')
    const m = text.match(/^#\s*([^\s]+)/m)
    if (m) return m[1]
  } catch {}
  return readVersion(path.join(miaoRoot, 'package.json'))
}

function baseView (data, e, resolvedName = '') {
  const qq = getIdentityQQ(e)
  const senderName = qq === String(e?.user_id || '') ? String(e?.sender?.card || e?.sender?.nickname || '').trim() : ''
  const userName = String(resolvedName || '').trim() || senderName || qq || '旅行者'
  const game = data?.game === 'sr' ? 'sr' : 'gs'
  return {
    qq,
    userName,
    nameSize: fitTitleSize(userName, 350, 34, 24),
    game,
    gameLabel: game === 'sr' ? '星铁' : '原神',
    gameHash: game === 'sr' ? '*' : '#',
    uid: String(data?.uid || e?.uid || ''),
    yunzaiVersion: '',
    miaoVersion: '',
  }
}

function normalizeAvatars (avatars) {
  return (Array.isArray(avatars) ? avatars : []).map((avatar) => {
    const weapon = avatar?.weapon
    return {
      face: String(avatar?.face || avatar?.qFace || avatar?.imgs?.face || ''),
      name: String(avatar?.abbr || avatar?.name || ''),
      fullName: String(avatar?.name || ''),
      star: Number(avatar?.star) === 4 ? 4 : 5,
      level: avatar?.level ?? '',
      cons: Number(avatar?.cons) || 0,
      isUnowned: !!avatar?.isUnowned,
      weapon: weapon
        ? { img: String(weapon.img || ''), star: Number(weapon.star) || 5, affix: Number(weapon.affix) || 1 }
        : null,
      artisImg: String(avatar?.artisSet?.imgs?.[0] || ''),
      artisStar: Number(avatar?.artisSet?.star) || 5,
      talent: avatar?.talent || null,
    }
  })
}

function buildAvatarListView (data, _e, base) {
  const info = data?.info || {}
  const stats = info.stats || {}
  const statMap = info.statMap || { achievement: '成就', wayPoint: '锚点', avatar: '角色', avatar5: '五星角色', goldCount: '金卡总数' }
  const tones = { achievement: 'gold', wayPoint: 'cyan', avatar: 'blue', avatar5: 'peach', goldCount: 'pink' }
  const summary = Object.entries(statMap)
    .filter(([key]) => stats[key])
    .map(([key, label]) => ({ label, value: stats[key], tone: tones[key] || 'blue' }))
  const cities = ['蒙德', '龙脊雪山', '璃月', '层岩巨渊', '稻妻', '渊下宫', '须弥', '枫丹']
  const exploration = info.exploration && info.exploration['蒙德']
    ? cities.map((name, i) => ({ name, value: Number((Number(info.exploration[name] || 0) / 10).toFixed(1)), tone: ['blue', 'cyan', 'green', 'gold'][i % 4] }))
    : []
  const chests = stats.commonChest
    ? (info.chestMap || []).map((cfg) => {
        const value = Number(stats[cfg.key]) || 0
        const max = Math.max(Number(cfg.max) || 0, value)
        return { title: cfg.title || '', value, max, percent: max > 0 ? Math.min(100, Math.round(value / max * 100)) : 0 }
      })
    : []
  const ut = data?.updateTime || {}
  const updateItems = []
  if (ut.profile) updateItems.push({ label: '#更新面板', value: ut.profile })
  if (ut.mys) updateItems.push({ label: '米游社', value: ut.mys })
  return {
    ...base,
    gameName: String(data?.face?.name || ''),
    faceLevel: Number(data?.face?.level) || 0,
    activeDay: String(info.activeDay || ''),
    isSelfCookie: !!data?.isSelfCookie,
    summary,
    exploration,
    chests,
    updateItems,
    avatars: normalizeAvatars(data?.avatars),
    title: '角色列表',
  }
}

function buildCharacterListView (data, _e, base) {
  return {
    ...base,
    pageTitle: String(data?.pageTitle || '#角色'),
    filterTitle: String(data?.filterTitle || ''),
    filterHint: String(data?.filterHint || ''),
    hasArtiFilter: !!data?.hasArtiFilter,
    hasRoleFilter: !!data?.hasRoleFilter,
    updateText: String(data?.updateText || '暂无'),
    summary: [
      { label: '筛选结果', value: `${Number(data?.totalCount) || 0}名`, tone: 'blue' },
      { label: '已拥有', value: Number(data?.ownedCount) || 0, tone: 'cyan' },
      { label: '金数', value: Number(data?.goldCount) || 0, tone: 'gold' },
      { label: '限定金', value: Number(data?.limitedGoldCount) || 0, tone: 'pink' },
    ],
    avatars: normalizeAvatars(data?.avatars),
  }
}

function buildFilterHelpView (data, _e, base) {
  return { ...base, entries: data?.entries || [], dimensions: data?.dimensions || [], examples: data?.examples || [] }
}

function markText (w) {
  return w > 0 ? (46.6 * w / 100).toFixed(1) : '-'
}

function buildArtisMarkView (data, _e, base) {
  const ad = data?.artisDetail || {}
  const char = data?.data || {}
  const cfg = data?.charCfg || {}
  const keyTitle = data?.artisKeyTitle || {}
  const weightMap = ad.charWeight || {}
  const artisKeys = Object.keys(ad.artis || {}).filter((k) => /^\d+$/.test(k)).sort((a, b) => Number(a) - Number(b))
  const artifacts = artisKeys.map((idx) => {
    const ds = ad.artis[idx] || {}
    const main = ds.main || {}
    const attrs = (Array.isArray(ds.attrs) ? ds.attrs : []).filter((a) => a?.key).map((a) => {
      const w = Number(weightMap[a.key]) || 0
      return {
        ...a,
        title: keyTitle[a.key] || a.key,
        grade: w > 79.9 ? 'great' : w > 0 ? 'useful' : 'nouse',
        score: (46.6 / 6 / 100 * (Number(a._mark) || 0)).toFixed(1),
      }
    })
    const mainW = Number(main.mark) || 0
    return {
      idx,
      name: String(ds.name || ''),
      img: String(ds.img || ''),
      level: Number(ds.level) || 0,
      mark: String(ds.mark || ''),
      markClass: String(ds.markClass || 'D'),
      main: { ...main, title: keyTitle[main.key] || main.key || '', score: idx > 1 && mainW > 0 ? (46.6 * mainW / 100).toFixed(1) : '-' },
      attrs,
    }
  })
  const attrRules = Object.entries(cfg.attrs || {})
    .filter(([, ds]) => Number(ds?.weight) > 0)
    .map(([key, ds]) => ({
      title: String(ds.title || key),
      weight: ds.weight,
      growth: String(ds.text || ''),
      each: ds.mark > 0 ? (46.6 / 6 / 100 * ds.mark).toFixed(2) : '-',
      subMax: markText(Number(ds.weight) || 0),
      mainMax: markText((Number(ds.weight) || 0) / 3),
    }))
  const positions = Object.entries(cfg.posMaxMark || {})
    .filter(([key]) => key.length === 1)
    .map(([key, m]) => ({
      key,
      before: markText(Number(m) / 6),
      align: m > 0 ? (66 / (46.6 / 6 / 100 * m) * 100).toFixed(1) : '-',
    }))
  return {
    ...base,
    uid: String(data?.uid || base.uid || ''),
    title: String(char.displayName || char.name || '圣遗物评分'),
    face: String(data?.imgs?.face || char.face || data?.data?.face || ''),
    level: char.level ?? '',
    cons: char.cons ?? '',
    exCons: !!char.exCons,
    classTitle: String(cfg.classTitle || ad.classTitle || ''),
    markClass: String(ad.markClass || ''),
    mark: String(ad.mark || ''),
    artifacts,
    attrRules,
    positions,
    hasRules: attrRules.length > 0 || positions.length > 0,
    changeProfile: String(data?.changeProfile || ''),
    game: data?.game === 'sr' ? 'sr' : 'gs',
  }
}

function buildArtisListView (data, _e, base) {
  const keyTitle = data?.artisKeyTitle || {}
  const items = (Array.isArray(data?.artis) ? data.artis : [])
    .filter((ds) => ds && ds.name && ds.main?.key)
    .map((ds) => ({
      name: String(ds.name || ''),
      img: String(ds.img || ''),
      mark: String(ds.mark || ''),
      markClass: String(ds.markClass || 'D'),
      charName: String(ds.avatar || ''),
      mainTitle: keyTitle[ds.main?.key] || ds.main?.key || '',
      mainValue: String(ds.main?.value ?? ''),
      attrs: (Array.isArray(ds.attrs) ? ds.attrs : []).filter((a) => a?.key).map((a) => {
        const w = Number(ds.charWeight?.[a.key]) || 0
        return { title: keyTitle[a.key] || a.key, value: String(a.value ?? ''), grade: w > 79.9 ? 'great' : w > 0 ? 'useful' : 'nouse', eff: a.eff || '', upNum: Number(a.upNum) || 0 }
      }),
    }))
  return { ...base, items, title: '圣遗物列表', game: data?.game === 'sr' ? 'sr' : 'gs' }
}

function buildRankView (data, _e, base) {
  const game = data?.game === 'sr' ? 'sr' : 'gs'
  const isMemosprite = !!data?.isMemosprite
  const isJoy = !!data?.isJoy
  const talentMap = game === 'sr'
    ? (isMemosprite
        ? { a: '普攻', e: '战技', t: '天赋', q: '爆发', me: '忆灵技', mt: '忆灵天赋' }
        : isJoy ? { a: '普攻', e: '战技', t: '天赋', q: '爆发', xe: '欢愉技' } : { a: '普攻', e: '战技', t: '天赋', q: '爆发' })
    : { a: '普攻', e: '战技', q: '爆发' }
  const list = (Array.isArray(data?.list) ? data.list : []).map((ds, i) => {
    const w = ds.weapon || null
    return {
      index: i + 1,
      isMax: !!ds.isMax,
      face: String(ds.qqFace || ds.imgs?.face || ''),
      star: Number(ds.star) || 5,
      name: String(ds.sName || ds.name || '未知'),
      nickname: String(ds.sName || ds.name || '未知'),
      cons: ds.cons ?? 0,
      exCons: !!ds.exCons,
      uid: String(ds.uid || ''),
      elem: String(ds.elem || ''),
      talents: Object.keys(talentMap).map((key) => {
        const t = ds.talent?.[key] || {}
        return { key, label: talentMap[key], level: t.level ?? '', icon: ds.imgs?.[key] || '', plus: Number(t.level) > Number(t.original), crown: Number(t.original) >= 10 }
      }).filter((t) => t.level !== ''),
      weapon: w ? { img: String(w.img || ''), star: Number(w.star) || 5, name: String(w.name || ''), displayName: String(w.name || '').length > 4 ? (w.abbr || w.name || '') : String(w.name || ''), affix: Number(w.affix) || 1, level: w.leve || w.level || '' } : null,
      artisImgs: (ds.artisSet?.imgs || []).slice(0, 4).map((x) => String(x || '')),
      artisName: String(ds.artisSet?.name || ds.artisSet?.sName || ''),
      markClass: String(ds.artisMark?.markClass || 'D'),
      marks: ds._formatmark != null && Number.isFinite(Number(ds._formatmark))
        ? String(Number(Number(ds._formatmark).toFixed(2)))
        : String(ds._formatmark || ''),
      dmgTitle: String(ds.dmg?.title || ''),
      dmgAvg: String(ds.dmg?.avg || ''),
    }
  })
  const rc = data?.rankCfg || {}
  const limitText = String(rc.limitTxt || '')
  return {
    ...base,
    game,
    title: String(data?.title || '角色排行'),
    mode: String(data?.mode || ''),
    groupRank: !!data?.groupRank,
    rankTime: String(rc.time || ''),
    rankLimit: limitText && limitText !== '无限制' ? limitText : '',
    rankNumber: Number(rc.number) || 0,
    list,
  }
}

/**
 * 排行里命座后面的名字改为该 UID 绑定用户的 QQ 昵称。
 * miao 的排行数据只带 UID 与群头像，这里通过 ProfileRank 的 UID 信息取 QQ，
 * 再复用 resolveQQName（优先群名片，其次 QQ 昵称）；任何一步失败都保留角色名。
 */
export async function fillRankNicknames (view, e, ProfileRank) {
  const list = Array.isArray(view?.list) ? view.list : []
  for (const item of list) {
    try {
      const uid = String(item?.uid || '').trim()
      if (!uid || typeof ProfileRank?.getUidInfo !== 'function') continue
      const info = await ProfileRank.getUidInfo(uid)
      const qq = String(info?.qq || '').trim()
      if (!qq) continue
      const name = String(await resolveQQName(e, qq) || '').trim()
      if (name) item.nickname = name
    } catch {}
  }
  return view
}

function buildCharacterCardView (data, _e, base) {
  const d = data?.data || {}
  const srcMap = { miao: '喵喵API', enka: 'Enka.Network', mgg: 'MiniGG-API', mys: '米游社', hutao: 'Hutao-Enka', homo: 'Mihomo' }
  const hasInfo = !!d.level
  const w = d.weapon || null
  const talentKeys = ['a', 'e', 'q']
  const talents = talentKeys.map((key) => {
    const t = d.talent?.[key] || {}
    return { key, level: t.level ?? '', original: t.original ?? '', icon: d.imgs?.[key] || '', plus: Number(t.level) > Number(t.original), crown: Number(t.original) >= 10 }
  }).filter((t) => t.level !== '')
  const artis = [1, 2, 3, 4, 5].map((idx) => {
    const a = d.artis?.[idx]
    return a ? { img: String(a.img || ''), level: a.level ?? '' } : null
  })
  let noInfo = ''
  if (!hasInfo) {
    if (data?.custom) noInfo = '自定义角色暂无角色信息'
    else if (data?.isRelease === false) noInfo = '角色尚未实装，暂无信息'
    else noInfo = '未能获取到角色信息，请将角色放置在米游社角色展柜中'
  }
  return {
    ...base,
    title: String(data?.title || d.sName || d.name || '角色卡片'),
    name: String(d.sName || d.name || ''),
    level: d.level ?? '',
    cons: d.cons ?? '',
    exCons: !!d.exCons,
    fetter: Number(d.fetter) || 0,
    hasInfo,
    noInfo,
    bg: String(data?.bg?.img || ''),
    sourceText: srcMap[d.source] || String(d.source || ''),
    updateTime: String(d.updateTime || ''),
    weapon: w ? { name: String(w.name || ''), displayName: String(w.name || '').length > 4 ? (w.abbr || w.name || '') : String(w.name || ''), img: String(w.img || ''), star: Number(w.star) || 5, affix: Number(w.affix) || 1, level: w.leve || w.level || '' } : null,
    talents,
    artis,
    artisSetName: String(d.artisSet?.sName || d.artisSet?.name || '圣遗物'),
    hasData: Boolean(data?.data),
  }
}

function buildGrowView (data, _e, base) {
  const lackItems = Array.isArray(data?.lack?.items) ? data.lack.items : []
  const groups = (Array.isArray(data?.groups) ? data.groups : []).map((g) => ({ title: g.title || '', desc: g.desc || '', items: g.items || [] }))
  return {
    ...base,
    title: String(data?.title || '养成计算'),
    isWeapon: !!data?.isWeapon,
    star: Number(data?.star) || 5,
    icon: String(data?.img || ''),
    uid: String(data?.uid || ''),
    rows: Array.isArray(data?.rows) ? data.rows : [],
    moraTotal: data?.moraTotal || '',
    moraLack: !!data?.moraLack,
    hasLack: !!data?.lack,
    lackItems,
    groups,
    notice: Array.isArray(data?.notice) ? data.notice : [],
  }
}

const THEMES = {
  'character/avatar-list': { key: 'roleQueryTheme', tpl: 'avatar-list', build: buildAvatarListView, user: true },
  'character/character-list': { key: 'roleQueryTheme', tpl: 'character-list', build: buildCharacterListView, user: true },
  'character/character-filter-help': { key: 'roleQueryTheme', tpl: 'character-filter-help', build: buildFilterHelpView, user: false },
  'character/artis-mark': { key: 'artisTheme', tpl: 'artis-mark', build: buildArtisMarkView, user: false },
  'character/artis-list': { key: 'artisTheme', tpl: 'artis-list', build: buildArtisListView, user: true },
  'character/rank-profile-list': { key: 'rankTheme', tpl: 'rank-profile-list', build: buildRankView, user: false },
  'character/character-card': { key: 'characterCardTheme', tpl: 'character-card', build: buildCharacterCardView, user: false },
  'wiki/character-grow': { key: 'growTheme', tpl: 'character-grow', build: buildGrowView, user: false },
}

export async function installProfileExtraThemes ({ findMiaoRoot: resolver, isEnabled = () => true } = {}) {
  try {
    for (const theme of Object.values(THEMES)) {
      if (!fs.existsSync(path.join(ROOT, 'resources', `${theme.tpl}.html`))) {
        log('error', `[角色扩展主题] 缺少 resources/${theme.tpl}.html，跳过`)
        return false
      }
    }
    if (!fs.existsSync(COMMON_CSS_FILE)) {
      log('error', '[角色扩展主题] 缺少 resources/profile-extra-common.css，跳过')
      return false
    }
    const miaoRoot = (typeof resolver === 'function' && resolver()) || findMiaoRoot(process.cwd())
    if (!miaoRoot) {
      log('error', '[角色扩展主题] 未定位到 miao-plugin 目录，跳过')
      return false
    }
    const commonFile = path.join(miaoRoot, 'components', 'Common.js')
    if (!fs.existsSync(commonFile)) {
      log('error', '[角色扩展主题] 未找到 miao Common.js，跳过')
      return false
    }
    const { default: Common } = await import(pathToFileURL(commonFile).href)
    if (!Common || typeof Common.render !== 'function' || Common[FLAG]) return false

    let Cfg = null
    try {
      const mod = await import(pathToFileURL(path.join(miaoRoot, 'components', 'Cfg.js')).href)
      Cfg = mod.default || mod
    } catch {}
    let ProfileRank = null
    try {
      const mod = await import(pathToFileURL(path.join(miaoRoot, 'models', 'ProfileRank.js')).href)
      ProfileRank = mod.default || mod
    } catch (err) {
      log('warn', `[角色扩展主题] 排行昵称模块加载失败，将保留角色名：${err?.message || err}`)
    }

    const resPath = path.join(miaoRoot, 'resources') + '/'
    const imgUrl = img => (/^[a-z][a-z0-9+.-]*:/i.test(img) ? img : `${resPath}${String(img || '').replace(/^\/+/, '')}`)
    const commonCss = fs.readFileSync(COMMON_CSS_FILE, 'utf8')
    const yunzaiVersion = readVersion(path.join(process.cwd(), 'package.json'))
    const miaoVersion = readMiaoVersion(miaoRoot)
    // miao 原版帮助里写的是「刻晴：等级90、天赋10/10/10」，但 parseMsg 不接受全角冒号/顿号。
    // 在解析入口做无侵入的标点归一，让帮助里的自然写法与常见分隔符都能直接出图。
    try {
      const growMod = await import(pathToFileURL(path.join(miaoRoot, 'apps', 'profile', 'ProfileGrow.js')).href)
      const Grow = growMod.default || growMod
      if (Grow && typeof Grow.parseMsg === 'function' && !Grow[GROW_PATCH_FLAG]) {
        const originalParse = Grow.parseMsg
        Grow.parseMsg = function (msg) {
          if (!isEnabled('growTheme')) return originalParse.call(this, msg)
          let text = String(msg || '')
            .replace(/[：:；;、。]/g, ' ')
            .replace(/(天赋\s*)(\d+)\s*[-~到至]\s*(\d+)(?:\s*[-~到至]\s*(\d+))?/g, (m, p, a, b, c) => `${p}${a} ${b}${c ? ` ${c}` : ''}`)
            .replace(/\s+/g, ' ').trim()
          return originalParse.call(this, text)
        }
        Grow[GROW_PATCH_FLAG] = true
        log('info', '[角色扩展主题] 已兼容养成计算的中文标点写法')
      }
    } catch (err) {
      log('warn', `[角色扩展主题] 养成计算标点兼容未装载：${err?.message || err}`)
    }

    // 必须等所有 await 完成后，在赋值前一刻捕获当前包装链，避免覆盖其它主题的包装。
    const original = Common.render

    Common.render = async function (arg1, arg2, arg3, arg4) {
      try {
        const is4 = arguments.length === 4 && typeof arg2 === 'string'
        const plugin = is4 ? String(arg1) : 'miao-plugin'
        const tplPath = is4 ? arg2 : arg1
        const data = is4 ? arg3 : arg2
        const cfg = (is4 ? arg4 : arg3) || {}
        const theme = THEMES[tplPath]
        if (plugin === 'miao-plugin' && theme && isEnabled(theme.key) && cfg.e?.runtime?.render) {
          const e = cfg.e
          const bv = baseView(data, e)
          if (theme.user) bv.userName = (await resolveQQName(e, bv.qq)) || bv.userName
          bv.nameSize = fitTitleSize(bv.userName, 350, 34, 24)
          bv.yunzaiVersion = yunzaiVersion
          bv.miaoVersion = miaoVersion
          const view = await theme.build(data, e, bv)
          if (theme.tpl === 'rank-profile-list') await fillRankNicknames(view, e, ProfileRank)
          const assets = await prepareNightAssets(theme.user ? { avatar: avatarUrlForQQ(bv.qq) } : {})
          // 每次渲染读取磁盘上的公共 CSS，后续调色/样式改动无需重启即可生效。
          const freshCommonCss = fs.readFileSync(COMMON_CSS_FILE, 'utf8')
          const css = `${assets.fontFaces}\n${freshCommonCss.replaceAll('{{@ pawUri}}', assets.pawUri || '')}`
          const scaleValue = RENDER_SCALE
          const scale = Cfg && typeof Cfg.scale === 'function'
            ? Cfg.scale(scaleValue)
            : `style=transform:scale(${scaleValue})`
          const ret = await e.runtime.render('HeiMiao', theme.tpl, {
            ...data,
            view,
            commonCss: css,
            backgroundDataUrl: assets.backgroundDataUrl,
            avatarDataUrl: assets.avatarDataUrl || '',
            fontFaces: assets.fontFaces,
            pawUri: assets.pawUri,
            _res_path: resPath,
            _miao_path: resPath,
            _imgUrl: imgUrl,
            sys: { scale },
          }, {
            retType: cfg.retType || (cfg.retMsgId ? 'msgId' : 'default'),
            recallMsg: cfg.recallMsg,
          })
          if (ret) return ret
          log('debug', `[角色扩展主题] ${theme.tpl} 渲染为空，改用 miao 原模板`)
        }
      } catch (err) {
        log('error', `[角色扩展主题] 渲染失败，降级为 miao 原模板：${err?.name || 'Error'}`)
      }
      return original.apply(this, arguments)
    }

    Common[FLAG] = true
    log('info', '[角色扩展主题] 已接管 8 个 miao 角色查询/面板扩展模板')
    return true
  } catch (err) {
    log('error', `[角色扩展主题] 装载失败：${err?.message || err}`)
    return false
  }
}

export {
  THEMES, buildAvatarListView, buildCharacterListView, buildFilterHelpView,
  buildArtisMarkView, buildArtisListView, buildRankView, buildCharacterCardView, buildGrowView,
}
