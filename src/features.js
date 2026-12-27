/**
 * HeiMiao 功能注册表
 *
 * 这里集中维护所有用户可见功能及其开关。状态默认值、#黑猫设置 图片面板、
 * 聊天命令和锅巴网页开关都由这一份数据生成，新增功能时只需在这里登记。
 */

export const FEATURE_GROUPS = [
  {
    id: 'core',
    code: 'CORE',
    title: '核心功能',
    subtitle: '更新兜底、练度统计与交互增强',
    items: [
      {
        key: 'panelSwitch',
        label: '面板服务自动切换',
        desc: 'MiniGG / Mihomo 等失败时自动改用米游社接口重试',
        aliases: ['面板自动切换', '面板切换'],
      },
      {
        key: 'statTheme',
        label: '练度统计深色主题',
        desc: '接管练度统计与天赋统计图，含群排行增强',
        aliases: ['练度统计主题', '练度统计'],
      },
      {
        key: 'miaoHelp',
        label: '喵指令速查图',
        desc: '#喵指令 返回整理好的面板指令速查图',
        aliases: ['喵指令', '喵指令主题'],
      },
      {
        key: 'gachaTarget',
        label: '@ 对象抽卡统计',
        desc: '支持 @ 他人查询其已同步的抽卡记录',
        aliases: ['@对象抽卡', '@对象抽卡统计', '对象抽卡', '对象抽卡统计'],
      },
    ],
  },
  {
    id: 'role',
    code: 'ROLE',
    title: '角色与面板',
    subtitle: '角色查询、个人面板与扩展图片',
    items: [
      {
        key: 'panelTheme',
        label: '角色面板 · 深空',
        desc: '单人角色面板的深色卡片主题',
        aliases: ['深空', '深空主题', '角色面板', '角色面板主题'],
      },
      {
        key: 'profileListTheme',
        label: '面板列表 · 黑夜主题',
        desc: '#更新面板 返回的角色列表图',
        aliases: ['面板列表', '面板列表主题'],
      },
      {
        key: 'roleQueryTheme',
        label: '角色查询与列表 · 黑夜主题',
        desc: '角色查询、筛选列表与筛选帮助图',
        aliases: ['角色查询', '角色查询主题', '角色列表', '角色列表主题'],
      },
      {
        key: 'artisTheme',
        label: '圣遗物评分与列表 · 黑夜主题',
        desc: '单角色圣遗物评分与圣遗物列表图',
        aliases: ['圣遗物', '圣遗物主题', '圣遗物评分', '圣遗物列表'],
      },
      {
        key: 'rankTheme',
        label: '角色排行 · 黑夜主题',
        desc: '群内角色练度排行图',
        aliases: ['角色排行', '角色排行主题', '排行主题'],
      },
      {
        key: 'characterCardTheme',
        label: '角色卡片 · 黑夜主题',
        desc: '角色查询卡片图',
        aliases: ['角色卡片', '角色卡片主题', '卡片主题'],
      },
      {
        key: 'growTheme',
        label: '养成计算 · 黑夜主题',
        desc: '角色与武器养成计算图，兼容中文标点',
        aliases: ['养成计算', '养成计算主题', '养成主题'],
      },
    ],
  },
  {
    id: 'gacha',
    code: 'GACHA',
    title: '抽卡与卡池',
    subtitle: '三类抽卡主题图片',
    items: [
      {
        key: 'gachaDetailTheme',
        label: '抽卡记录 · 黑夜主题',
        desc: '抽卡记录、出金柱形图与分页图片',
        aliases: ['抽卡记录', '抽卡记录主题', '抽卡记录柱形图'],
      },
      {
        key: 'gachaStatTheme',
        label: '抽卡统计 · 黑夜主题',
        desc: '角色、武器与全部抽卡统计图片',
        aliases: ['抽卡统计', '抽卡统计主题', '抽卡主题'],
      },
      {
        key: 'gachaInfoTheme',
        label: '卡池信息 · 黑夜主题',
        desc: '版本卡池、角色卡池详情图片',
        aliases: ['卡池信息', '卡池信息主题', '卡池主题'],
      },
    ],
  },
  {
    id: 'battle',
    code: 'BATTLE',
    title: '战报与配队',
    subtitle: '挑战战报与配队推荐的黑夜主题',
    items: [
      {
        key: 'hardSummaryTheme',
        label: '幽境危战 · 黑夜主题',
        desc: '#幽境危战 返回的强敌战报图',
        aliases: ['幽境危战', '幽境危战主题', '危战主题', '危战'],
      },
      {
        key: 'abyssSummaryTheme',
        label: '深渊战报 · 黑夜主题',
        desc: '#深渊 / #上传深渊 返回的战报图',
        aliases: ['深渊战报', '深渊战报主题', '深渊主题'],
      },
      {
        key: 'roleSummaryTheme',
        label: '幻想真境剧诗 · 黑夜主题',
        desc: '#幻想 / #幻想真境剧诗 返回的战报图',
        aliases: ['幻想真境剧诗', '幻想真境剧诗主题', '剧诗主题', '幻想主题', '剧诗'],
      },
      {
        key: 'abyssTeamTheme',
        label: '深渊配队 · 黑夜主题',
        desc: '#深渊配队 返回的阵容推荐图',
        aliases: ['深渊配队', '深渊配队主题', '配队主题'],
      },
    ],
  },
  {
    id: 'wiki',
    code: 'WIKI',
    title: 'WIKI 查询',
    subtitle: '日历、素材与角色资料的黑夜主题',
    items: [
      {
        key: 'wikiCalendarTheme',
        label: '日历 · 黑夜主题',
        desc: '#日历 / #星铁日历 等日历图片',
        aliases: ['日历', '日历主题', 'wiki日历'],
      },
      {
        key: 'wikiTodayTheme',
        label: '今日素材 · 黑夜主题',
        desc: '#今日素材 / #明日天赋 图片',
        aliases: ['今日素材', '今日素材主题', '素材主题'],
      },
      {
        key: 'wikiCharacterWikiTheme',
        label: '角色图鉴 · 黑夜主题',
        desc: '#刻晴图鉴 / #刻晴资料 角色资料图',
        aliases: ['角色图鉴', '角色图鉴主题', '图鉴主题'],
      },
      {
        key: 'wikiCharacterMaterialTheme',
        label: '角色材料 · 黑夜主题',
        desc: '#刻晴材料 角色养成材料图',
        aliases: ['角色材料', '角色材料主题', '材料主题'],
      },
      {
        key: 'wikiCharacterTalentTheme',
        label: '角色天赋 · 黑夜主题',
        desc: '#刻晴天赋 / #刻晴命座 等天赋图',
        aliases: ['角色天赋', '角色天赋主题', '天赋主题', '命座主题'],
      },
    ],
  },
]

export const FEATURE_LIST = FEATURE_GROUPS.flatMap((group) => group.items)
export const FEATURE_COUNT = FEATURE_LIST.length
export const DEFAULT_STATE = Object.fromEntries(FEATURE_LIST.map((item) => [item.key, true]))

/** 将用户输入的功能名称做宽松匹配：忽略大小写、空格与装饰标点。 */
export function normalizeFeatureQuery (value) {
  return String(value ?? '').trim().toLowerCase()
    .replace(/^#+/, '')
    .replace(/[\s@·•・.。:：/\\|_—–-]+/g, '')
}

const aliasIndex = new Map()
for (const feature of FEATURE_LIST) {
  for (const alias of [feature.key, feature.label, ...(feature.aliases || [])]) {
    const normalized = normalizeFeatureQuery(alias)
    if (!normalized) continue
    const existing = aliasIndex.get(normalized)
    if (existing && existing !== feature.key) {
      throw new Error(`HeiMiao 功能别名冲突：${alias} 同时指向 ${existing} 与 ${feature.key}`)
    }
    aliasIndex.set(normalized, feature.key)
  }
}

const featureByKey = new Map(FEATURE_LIST.map((feature) => [feature.key, feature]))

export function getFeature (key) {
  return featureByKey.get(key) || null
}

export function findFeature (query) {
  const key = aliasIndex.get(normalizeFeatureQuery(query))
  return key ? featureByKey.get(key) : null
}
