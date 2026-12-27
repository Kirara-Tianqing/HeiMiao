/**
 * #喵指令 的图片数据（与渲染解耦，方便离线预览）
 *
 * badge: all 普通 / ck 需 CK / master 主人 / admin 管理员
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const PLUGIN_ROOT = path.dirname(ROOT)

function readVersion (file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')).version || fallback
  } catch {
    return fallback
  }
}

export const MIAO_VERSION = readVersion(path.join(PLUGIN_ROOT, 'miao-plugin', 'package.json'), '2.x')
export const OPT_VERSION = readVersion(path.join(ROOT, 'package.json'), '1.0.0')

function stamp () {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

const SECTIONS = [
  {
    no: '01',
    title: '查询面板',
    hint: '查自己 / 查别人 UID',
    tone: 'normal',
    items: [
      { cmd: '#面板', example: '#面板列表 100000001', desc: '已获取面板的角色列表', badge: 'all' },
      { cmd: '#刻晴面板', example: '#刻晴面板 100000001 / #刻晴详情', desc: '角色属性、圣遗物与伤害详情', badge: 'all' },
      { cmd: '#刻晴圣遗物', example: '#希儿遗器（星铁）', desc: '圣遗物词条与评分明细', badge: 'all' },
      { cmd: '#刻晴伤害', example: '#刻晴伤害2', desc: '伤害计算，数字为第几套方案', badge: 'all' },
      { cmd: '#刻晴武器', example: '#刻晴武器 1', desc: '武器替换后的伤害对比', badge: 'all' },
      { cmd: '#养成计算', example: '#养成计算 刻晴 等级90 天赋10 10 10', desc: '计算角色 / 武器养成材料', badge: 'all' },
      { cmd: '#敌人等级', example: '#敌人等级 100', desc: '设置伤害计算的目标等级', badge: 'all' },
      { cmd: '#面板帮助', example: '#面板帮助', desc: '官方帮助图，语法最全', badge: 'all' }
    ]
  },
  {
    no: '02',
    title: '数据更新',
    hint: '橱窗拉取 / 本地重载',
    tone: 'normal',
    items: [
      { cmd: '#更新面板', example: '#全部面板更新 / #获取游戏角色详情', desc: '从游戏橱窗拉取最新面板', badge: 'all' },
      { cmd: '#米游社更新面板', example: '#mys面板更新', desc: '走米游社接口，数据更全', badge: 'ck' },
      { cmd: '#重新加载面板', example: '#加载面板 / #重载面板', desc: '不请求网络，用本地缓存重渲染', badge: 'all' },
      { cmd: '#删除面板', example: '#删除全部面板', desc: '仅能删自己 CK 的 UID', badge: 'ck' }
    ]
  },
  {
    no: '03',
    title: '面板图',
    hint: '橱窗没开 / 私服也能用',
    tone: 'normal',
    items: [
      { cmd: '#上传刻晴面板图', example: '回复面板截图 + 指令', desc: '把截图存成该角色的面板数据', badge: 'all' },
      { cmd: '#刻晴面板图列表', example: '#刻晴面板图列表', desc: '查看已上传的面板图编号', badge: 'all' },
      { cmd: '#删除刻晴面板图1', example: '#删除刻晴面板图1', desc: '按编号删除面板图', badge: 'all' }
    ]
  },
  {
    no: '04',
    title: '换装对比',
    hint: '换武器 / 套装 / 命座 / 天赋',
    tone: 'normal',
    items: [
      { cmd: '#刻晴换雾切之回光', example: '#刻晴换雾切之回光精1', desc: '替换武器后重算面板与伤害', badge: 'all' },
      { cmd: '#刻晴换如雷的盛怒', example: '#刻晴换如雷的盛怒', desc: '替换圣遗物套装（支持 2+2）', badge: 'all' },
      { cmd: '#刻晴换6命', example: '#刻晴换6命', desc: '替换命座 0~6', badge: 'all' },
      { cmd: '#刻晴换天赋10 10 10', example: '#刻晴换天赋10 10 10', desc: '替换普攻 / 战技 / 爆发等级', badge: 'all' },
      { cmd: '#刻晴换等级90', example: '#刻晴换等级90', desc: '替换角色等级', badge: 'all' },
      { cmd: '组合替换', example: '#刻晴换雾切之回光换6命换天赋10 10 10', desc: '用「换」串联多个条件一起算', badge: 'all' }
    ]
  },
  {
    no: '05',
    title: '群内排名',
    hint: '需要群聊，默认按伤害排',
    tone: 'normal',
    items: [
      { cmd: '#群内最强刻晴', example: '#群内最强刻晴评分', desc: '群内该角色最强面板', badge: 'all' },
      { cmd: '#刻晴排名', example: '#群内刻晴排名 / #刻晴排行榜', desc: '群内面板排行榜（默认 15 人）', badge: 'all' },
      { cmd: '#极限刻晴', example: '#极限刻晴', desc: '查看极限练度参考面板', badge: 'all' }
    ]
  },
  {
    no: '06',
    title: '主人 / 管理员',
    hint: '这些指令普通群员发无效',
    tone: 'admin',
    items: [
      { cmd: '#喵喵设置面板服务332', example: '#喵喵设置面板服务332', desc: '切换面板服务（3 = MiniGG-Api）', badge: 'master' },
      { cmd: '#喵喵设置', example: '#喵喵设置', desc: '打开喵喵设置面板（改开关 / 参数）', badge: 'master' },
      { cmd: '#喵喵更新图像', example: '#喵喵强制更新图像', desc: '更新 miao 的立绘与素材', badge: 'master' },
      { cmd: '#刷新排名', example: '#刷新排名', desc: '重新统计本群面板排名', badge: 'admin' },
      { cmd: '#重置排名', example: '#重置排名', desc: '清空本群排名数据', badge: 'admin' },
      { cmd: '#开启排名 / #关闭排名', example: '#关闭排名', desc: '开关本群的面板排名功能', badge: 'admin' }
    ]
  }
]

/** 图片数据 */
export function helpData () {
  const total = SECTIONS.reduce((sum, section) => sum + section.items.length, 0)
  return {
    miaoVersion: MIAO_VERSION,
    optVersion: OPT_VERSION,
    generatedAt: stamp(),
    total,
    sections: SECTIONS,
    quick: [
      { step: '1', cmd: '#绑定100000001', desc: '绑定 UID' },
      { step: '2', cmd: '#更新面板', desc: '拉取面板' },
      { step: '3', cmd: '#刻晴面板', desc: '查看面板' },
      { step: '4', cmd: '#群内最强刻晴', desc: '群内比一比' }
    ],
    tips: [
      '角色需在游戏内「角色展示柜」公开，改完等 5 分钟',
      '同一用户每 5 分钟才能刷新一次面板',
      '星铁可加 #星铁 前缀，如 #星铁更新面板',
      '完整的官方语法见 #面板帮助'
    ]
  }
}

/** 渲染失败时的文字版 */
export function helpText () {
  const lines = [`【喵喵面板指令】共 ${helpData().total} 条`, '']
  for (const section of SECTIONS) {
    lines.push(`— ${section.title} —`)
    for (const item of section.items) {
      const tag = { all: '', ck: '［需CK］', master: '［主人］', admin: '［管理员］' }[item.badge] || ''
      lines.push(`· ${item.cmd}${tag} —— ${item.desc}`)
    }
    lines.push('')
  }
  lines.push('提示：', ...helpData().tips)
  return lines.join('\n')
}
