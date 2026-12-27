# HeiMiao

给 [miao-plugin](https://github.com/Yoimiya-Kokomi/miao-plugin) 的增强，**不修改 miao 的任何文件**：

1. **面板服务失败自动切换米游社接口** —— MiniGG / Mihomo 等第三方面板接口挂掉时，自动改用米游社接口重试，不再只回一句“更新面板失败”；
2. **练度统计深色护眼主题** —— 接管 `character/profile-stat` 模板，重做配色、徽标与列宽；角色头像背后用金色 / 紫色衬底区分五星与四星，武器图标按武器自身星级描边着色（5 金 / 4 紫 / 3 蓝 / 2 绿 / 1 灰）；群聊开启群排名时在 `#` 与角色列之间新增「群排行」列（与 `#面板` 同源），原有数据完全沿用 miao；
3. **`#喵指令` 面板指令速查图** —— 把 miao 的面板指令整理成一张图，普通 / 需 CK / 主人 / 管理员用颜色区分；
4. **角色面板「深空」主题** —— 接管 `character/profile-detail`，把角色面板换成深色卡片风格，字段与 miao 原版完全一致；
   圣遗物评分/评级以普通文字展示，不加背景徽标；单件圣遗物的评分与评级按评级着色：
   SSS / SS 金、ACE / MAX 红、S / A 紫、B / C / D 灰。
   右上角命座徽标沿用练度统计的 0～6 命配色：灰 / 绿 / 青 / 蓝 / 紫 / 金 / 粉。
   原神角色面板的武器卡按武器星级着色：5 金 / 4 紫 / 3 蓝。
5. **面板列表 neko 主题** —— 接管 `#更新面板` / `#米游社更新面板` 返回的 `character/profile-list` 图片，
   采用 `#状态` 同源头图素材配成深夜 neko 主题（暗色底 + 粉蓝强调色）；8 列角色头像、五星/四星光环、命座、群排名与本次更新标记全部保留。
6. **幽境危战 neko 战报主题** —— 接管 `#幽境危战` 返回的 `stat/hard-summary` 图片，沿用 `#状态` 同源头图与 `#更新面板` 的深夜 neko 卡片语言；大标题显示 QQ 用户昵称、头像显示该 QQ 用户头像，重新排版难度/总用时、三关队伍、最佳伤害与敌方特性，保留赋光标记、武器、圣遗物、天赋等全部数据。
7. **深渊 neko 战报主题** —— 接管 `#深渊` / `#上传深渊` 返回的 `stat/abyss-summary` 图片；高光数据改五人立绘卡，逐层保留上下半主力（头像、等级、命座、武器、圣遗物、天赋）与逐间出战头像。
8. **幻想真境剧诗 neko 战报主题** —— 接管 `#幻想` / `#幻想真境剧诗` 返回的 `stat/role-summary` 图片；顶部荣誉与四格概览，每轮展示角色、辉彩祝福、敌人与神秘收获，圣牌轮单独用粉色边框区分。
9. **深渊配队 neko 主题** —— 接管 `#深渊配队` 返回的 `stat/abyss-team` 图片；每层展示四套上半 + 下半阵容，保留角色头像、等级、命座和未拥有角色的暗显标记。
10. **抽卡记录 neko 柱形图主题** —— 接管 `#抽卡记录` / `#角色记录` / `#武器记录` 等返回的 `gacha/gacha-detail` 图片；沿用 `#全部抽卡记录` 的深夜 neko 身份区（QQ 昵称 + 圆角方形 QQ 头像），在原版 miao 数据上重排六项概览、欧皇度与原版**出金柱形图时间轴**，保留日期、角色、图标、出金抽数条形、UP 标记与分页信息。
11. **抽卡统计 neko 主题** —— 接管 `#角色统计` / `#武器统计` / `#全部统计` 等返回的 `gacha/gacha-stat` 图片；保留六项总览与每个版本卡池的「版本、UP 名、时间、统计、4/5 星物品」，套用深夜 neko 身份区、圆角方形 QQ 头像与圆角物品图标，UP 物品保持金色强调。
12. **卡池信息 neko 主题** —— 接管 `#7.3卡池` / `#星铁4.1下半卡池` / `#刻晴卡池详情` 等返回的 `gacha/gacha-info` 图片；保留版本、上下半、起止时间、集录标识、复刻提示与五星/四星角色/武器分组，并重排为 neko 深色卡片。
13. **@ 对象抽卡统计** —— 群里 `@某人 + #抽卡统计` / `#角色统计` / `#武器统计` / `#全部统计` / `#抽卡记录` 时，按被 @ 人的 QQ + UID 读取对方已同步到本地的抽卡记录，卡片标题与头像也指向被 @ 的人（不改 miao 文件，调用结束立即还原事件对象）。

前两个功能能用主人命令或锅巴网页设置随时开关，状态即时生效、重启后保留；第三个是只读查询，所有群员都能用。
其余模板主题默认生效；模板出错会自动降级到 miao 原模板。

![license](https://img.shields.io/badge/license-MIT-blue)
![node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![yunzai](https://img.shields.io/badge/Yunzai-TRSS%20v3-9cf)

> 设计原则：全部在运行时挂钩子；miao-plugin 更新（`git pull` / 重装）不会覆盖本插件；任何一步出错都会自动降级到 miao 原逻辑，不会把面板搞挂。

---

## 效果展示

为避免泄露个人账号隐私，公开版本不附带实际账号截图、测试预览图或运行缓存。

部署后发送对应命令即可直接查看主题效果，各主题的详细说明见下文。

## 命令

| 命令 | 说明 |
| --- | --- |
| `#op设置` | 查看两个开关的当前状态 |
| `#面板自动切换 开` / `#面板自动切换 关` | 开关「面板服务失败自动切换接口」（原神 + 星铁共用） |
| `#练度统计主题 开` / `#练度统计主题 关` | 开关「练度统计深色主题」 |
| `#练度统计`  | 原神 使用本插件的深色主题 |
| `*练度统计`  | 星铁 使用本插件的深色主题 |
| `#更新面板` / `#米游社更新面板` | 更新成功后返回的面板列表图使用 neko 主题（失败自动退回 miao 原模板） |
| `#抽卡记录` / `#角色记录` / `#武器记录` 等 | miao 抽卡记录返图使用 neko 柱形图主题（保留原版出金柱形图，失败自动退回 miao 原模板） |
| `#角色统计` / `#武器统计` / `#全部统计` 等 | miao 抽卡统计返图使用 neko 卡池统计主题（失败自动退回 miao 原模板） |
| `@某人 + #抽卡统计` / `@某人 + #角色统计` 等 | 查看被 @ 人的抽卡统计，读取对方已同步的本地抽卡记录（对方需先用 `#更新抽卡记录` 同步过） |
| `#7.3卡池` / `#星铁4.1下半卡池` / `#刻晴卡池详情` 等 | miao 卡池信息返图使用 neko 主题（失败自动退回 miao 原模板） |
| `#幽境危战` / `#危战` / `#幽境` | 返回的幽境危战战报使用 neko 主题（失败自动退回 miao 原模板） |
| `#深渊` / `#上传深渊` | 返回的深渊战报使用 neko 主题（`#深渊` 需 miao 的 uploadAbyssData 开关已启用） |
| `#幻想` / `#幻想真境剧诗` / `#上期幻想` | 返回的幻想真境剧诗战报使用 neko 主题（需 miao 对应开关与 Cookie） |
| `#深渊配队` | 返回的深渊配队建议使用 neko 主题（失败自动退回 miao 原模板） |
| `#喵指令` | 面板指令速查图（所有人可用），渲染失败自动退回文字版 |

> 开关命令仅主人可用；`开` 也可以写 `开启 / on / 1`，`关` 也可以写 `关闭 / off / 0`。
> 状态持久化在 `data/state.json`（已 gitignore），文件丢失时回到默认「全开」。
> 三个新战报主题只改出图样式，不改变原命令的开关、Cookie 或数据获取逻辑。

## 锅巴网页设置

插件根目录提供 `guoba.support.js`，适配锅巴插件 1.4.x（已用 Guoba 1.4.2 验证，可选）。安装并启用锅巴后，在锅巴网页的「插件」中打开 `HeiMiao` 的配置，可切换：

- 面板服务自动切换
- 练度统计深色主题

网页与 `#op设置` / 主人命令共用 `data/state.json` 和运行中的内存状态，保存后即时生效，无需重启机器人。首次新增适配文件后需要重启一次 Yunzai，让锅巴重新扫描插件；未安装或未启用锅巴时，其他功能不受影响。

## 安装

```bash
cd Yunzai/plugins
git clone <仓库地址> HeiMiao

# 重启机器人
pm2 restart TRSS-Yunzai
```

> **目录名必须是 `HeiMiao`**。练度统计主题用
> `e.runtime.render('HeiMiao', 'profile-stat', ...)` 定位
> `plugins/HeiMiao/resources/profile-stat.html`；
> 改名后主题会静默失效（面板自动切换不受影响，因为它只依赖相对路径）。
>
> 如果你的启动方式不是 pm2，用你自己的重启命令即可。

启动日志（`pm2 logs` / 前台 stdout）里出现下面这些即为装载成功（节选）：

```text
[面板切换] 面板服务失败自动切换米游社接口已装载（原神/星铁）
[练度统计主题] 已接管 miao character/profile-stat（深色护眼）
[面板列表主题] 已接管 miao character/profile-list（neko 主题）
[危战战报主题] 已接管 miao stat/hard-summary（neko 战报主题）
[深渊战报主题] 已接管 miao stat/abyss-summary（neko 战报主题）
[剧诗战报主题] 已接管 miao stat/role-summary（neko 战报主题）
[深渊配队主题] 已接管 miao stat/abyss-team（neko 战报主题）
```

## 工作原理

### 1. 面板接口自动切换

miao 在没有配置喵 Api Token 时，原神面板更新默认走 **MiniGG-Api**（`profile.microgg.cn`），星铁默认走 **Mihomo**。这些第三方服务维护、超时或返回异常时，原本只会提示“更新面板失败”。

本插件包装 `miao-plugin/models/serv/Serv.js` 的 `Serv.req`，在以下服务失败时自动切换：

| 游戏 | 面板服务 | 服务 id |
| --- | --- | --- |
| 原神 | MiniGG-Api | `mgg` |
| 星铁 | Mihomo | `homo` |
| 星铁 | avocado.wiki | `avocado` |
| 星铁 | EnkaHSR | `enkahsr` |

切换条件：

- 开关处于开启状态；
- 当前选中的服务在上表内；
- 本次不是 `#米游社更新面板`（`fromMys === true`，避免递归）；
- 请求失败，且失败文案**不是**“角色没上展柜 / 没开显示详情”这类换接口也没用的情况。

切换过程：

1. 缓冲 miao 原本的失败回复；
2. 先给用户一句：`UID:xxx 面板服务(<服务名>)暂时不可用，已自动切换米游社接口更新…`；
3. 用 miao 自己的米游社链路（原神 `mysPanel` / 星铁 `mysPanelHSR`）重试一次，成功则正常出图；
4. 米游社也失败时，保留米游社自己的错误提示。

原神手动选择的 Enka / Hutao 等服务不在切换范围；需要扩展时改
`src/panel-switch.js` 里的 `SWITCH_SERVS`。

### 2. 练度统计深色主题

包装 `miao-plugin/components/Common.js` 的 `Common.render`：当开关开启、渲染目标是
`miao-plugin` 的 `character/profile-stat`、且当前事件带 `e.runtime.render` 时，
改用本插件模板；其余情况原样透传。

- 原有数据字段完全沿用 miao：`avatars`、`info`、`updateTime`、`face`、`uid`、`game`、`mode`、`week`；群排行额外补充的 `groupRank` / `allowRank` / `rankCfg` 来自 miao 的 `ProfileRank`；
- 角色头像背后显示稀有度色块：五星为金色 `#d4b16b`、四星为紫色 `#9c87c6`，直接取自 miao 的 `avatar.star`，练度统计与天赋统计均生效；
- 武器图标按武器自身星级着色（取 miao 的 `weapon.star`，不是角色星级）：五星金 `#f0d9a8` / 四星紫 `#c4b5fd` / 三星蓝 `#8fd3f4` / 二星绿 `#a7e8b6` / 一星灰 `#aab6c8`，使用同色描边、淡色底与外发光；原神武器与星铁光锥的练度统计均生效；
- 「群排行」列加在 `#` 和「角色」列之间，数据直接复用 miao 的 `ProfileRank.setUidInfo` / `ProfileRank.getRank`，与 `#面板` 角色头像左上角的群排行同源：蓝 `#54adff` = 综合练度，粉 `#f18bb1` = 圣遗物评分，前三名金色渐变；第一名在排行数字前额外显示金色皇冠；无面板数据的角色显示 `—`；
- 群排行只在**群聊**的练度统计中显示，需 miao 的群排名开关开启且当前 UID 满足参与条件；`#天赋统计`、私聊、未开启群排名的群保持原 8 列布局。群排行获取失败时只隐藏该列，不影响练度统计本身；
- 模板出错会 `catch` 并降级为 miao 原模板，同时打日志；
- `#星铁练度统计` 默认会被 ji-plugin 的 `roleList` 规则抢走（优先级更高），
  本插件用更靠前的优先级（`-999999`）只接管这一条命令，再交给 miao 的
  `ProfileStat.render`，从而用上深色主题；ji-plugin 的其余命令不受影响。

#### 配色

| 元素 | 颜色 |
| --- | --- |
| 页面底色 | `#12151c` |
| 卡片背景 | `#1b202b → #161a22` 渐变 |
| 正文 | `#c6d0de` |
| 次要文字 | `#8793a7` / `#7d899e` |
| 分隔线 / 斑马纹 | 白 4% / 白 1.2% · 2.8% |
| 金色点缀 | `#f0d49a` |
| 红色点缀 | `#f0a8a8` |
| 紫色点缀 | `#b3a3cf` |
| 蓝色点缀 | `#b7cfee` |
| 粉色（好感） | `#e7b6c8` |

#### 布局

原神 8 列：`#  角色  好感  A  E  Q  武器  圣遗物`；星铁 8 列（无好感、多一个 T）：
`#  角色  A  E  Q  T  光锥  遗器`；天赋统计模式下后两列换成「周本 / 天赋书」。

群排行显示时（群聊 + 群排名开启 + 当前 UID 满足参与条件），练度统计在原神 / 星铁的 `#` 与「角色」之间插入「群排行」列，共 9 列，卡片宽度由 750px 增至 800px，保证角色列和武器列仍有足够宽度；`#天赋统计` 与私聊仍为 8 列 750px。

顶部信息胶囊：成就 / 锚点 / 角色 / 五星 / 更新时间（有数据才显示）；底部展示面板更新时间、
米游社更新时间与无 CK 提示。

#### 徽标规则

| 徽标 | 位置 | 规则 |
| --- | --- | --- |
| 稀有度衬底 | 角色头像背后 | 五星金色 `#d4b16b` / 四星紫色 `#9c87c6`，直接取自 `avatar.star` |
| 武器品级描边 | 武器图标 | 五星金 `#f0d9a8` / 四星紫 `#c4b5fd` / 三星蓝 `#8fd3f4` / 二星绿 `#a7e8b6` / 一星灰 `#aab6c8`，直接取自 `weapon.star`；原神武器与星铁光锥通用 |
| 群排行 | `#` 与角色列之间 | 蓝 `#54adff` = 综合练度 / 粉 `#f18bb1` = 圣遗物评分 / 前三名金色渐变 `#f1c363 → #e3a640`；第一名（`rank === 1`）的金色徽标内带内联 SVG 皇冠；取自 `avatar.groupRank`，与 `#面板` 同源 |
| 人物等级 `Lv.90` | 角色名下方 | 90+ 金 / 80+ 蓝 / 70+ 青 / 其余灰；固定宽 46px |
| 命座 `6命`、`6魂` | 角色名下方 | 0-6 逐级配色：灰 / 绿 / 青 / 蓝 / 紫 / 金 / 粉；固定宽 38px |
| 好感 | 好感列 | 粉底粉字；固定宽 36px |
| 天赋 A/E/Q(/T) | 天赋列 | 13 红 / 10-12 金 / 8-9 亮蓝 / 5-7 蓝 / 1-4 灰 |
| 武器等级 | 武器列 | 同人物等级规则；固定宽 48px |
| 武器精炼 | 武器列 | 精5 金 / 精1-4 紫；固定宽 30px |
| 圣遗物评级 | 圣遗物列 | SSS、MAX 金 / ACE 红 / SS 紫 / S、A 蓝 / B、C、D 灰；固定宽 64px |

所有徽标宽度固定，等级 1 与 90、精1 与 精5 的占位一致，不会因文字长短改变列宽。

### 3. 面板列表 neko 夜间主题

包装 `Common.render`：命中 `character/profile-list`（`#更新面板` / `#米游社更新面板` 成功后返回的列表图）时，
改用本插件 `resources/profile-list.html` 用自己的 neko 夜间主题渲染，数据仍用 miao 的 `chars/uid/rankCfg/updateTime/servName/groupRank/allowRank/msg`。

- 深夜配色：暗色底 + 粉蓝强调色；顶部头图跟随 neko-status-plugin 配置的 `headimg_url`（与 `#状态` 同源），字体/爪印沿用同一套素材；
- 头像按五星金色 / 四星紫色光环区分；右下角是命座，左上角是群内排名（金=前三，蓝=综合练度，粉=圣遗物评分）；
- 绿色光环与圆点 = 本次更新角色；下方保留群排名说明和指令提示；
- 宽度 540 CSS px（等效 scale 1.926，输出 1040px），八列角色网格与原版信息一一对应；
- 任何异常自动 `return original.apply(this, arguments)` 降级到 miao 原模板。

### 4. 幽境危战 neko 战报主题

包装 `Common.render`：命中 `stat/hard-summary`（`#幽境危战` / `#危战` / `#幽境` 返回的战报图）时，
改用本插件 `resources/hard-summary.html` 的 neko 战报主题渲染，数据仍用 miao 的 `hard/avatars/uid`。

- 与 `#状态` 同源头图（读取 neko-status-plugin 的 `headimg_url`，请求失败时用本插件 `data/header-cache` 或渐变兜底）；
- 延续 `#更新面板` 的深夜配色、圆角虚线卡片、爪印水印与粉蓝/金色强调色；
- 大标题改为发起查询的 QQ 用户昵称（群名片优先，其次 QQ 昵称，最后回退 QQ 号），头像改为该 QQ 用户头像；头像上不再内嵌难度角标，挑战难度仍展示在顶部概览卡中；
- 顶部概览展示难度、总用时、强敌数量；各关展示强敌、用时、四人队伍、最强一击 / 最高总伤害、敌方特性；
- 最强一击 / 最高总伤害保留角色 `gacha` 立绘，按原版取景展示头部至胸部，不再只露出脸部特写；
- 队伍保留头像、等级、命座、赋光标记、武器（含精炼）、圣遗物、天赋；缺失面板数据时显示占位而不断行；
- 版心 600 CSS px，按 miao 传入的 scale 换算为 1040px 输出宽度（与面板列表主题一致）；任何异常自动降级到 miao 原模板。

### 4.1 抽卡记录 neko 柱形图主题

包装 `Common.render`：命中 `gacha/gacha-detail`（`#抽卡记录` / `#角色记录` / `#武器记录` 等）时，
改用本插件 `resources/gacha-detail.html` 的 neko 主题渲染，数据仍用 miao 的 `gacha.stat`、`gacha.luck`、`gacha.fiveLog` 与 `gacha.items`。

- 以原版 miao 抽卡记录为底稿，不重做数据逻辑：六项概览（抽卡总数、金卡数、歪 T.T、紫卡数、平均出金、UP原石/UP星琼）、欧皇度详情与星铁数据全部保留；
- 保留原版出金柱形图：每行依次是日期、角色/武器名、圆角方形小头像、按 `count / max * 100%` 绘制的出金抽数条形；金色 ≤10、绿色 <50%、紫色 <83%、红色其余，抽数、UP 角标与「已抽」垫抽行不丢；
- 套用 `#全部抽卡记录` 的 neko 深夜身份区：随机头图、QQ 昵称大标题、同一 QQ 用户的 26px 圆角方形头像、游戏昵称与 UID；
- 保留原版的分页续页、只显示最近 N 条（`hiddenNum` / `shownNum`）、新卡池提示与样本较少提示；
- 版心 540 CSS px，等效 scale 输出 864px 宽度（与 `#全部抽卡记录` 一致）；模板或渲染异常自动退回 miao 原 `gacha/gacha-detail` 模板。

### 4.2 抽卡统计 neko 主题

包装 `Common.render`：命中 `gacha/gacha-stat`（`#角色统计` / `#武器统计` / `#全部统计` 等）时，
改用本插件 `resources/gacha-stat.html` 渲染，数据仍用 miao 的 `gacha.totalStat`、`gacha.versionData` 与 `gacha.itemMap`。

- 顶部保留原版六项总览（抽卡总数、金卡、UP角色、UP武器、紫卡、平均UP抽），沿用 neko 深色概览格与 QQ 用户身份区；
- 每个版本一张卡池卡片：保留版本/上下半、当期满命 UP 名（如「希诺宁 / 千织」）、起止时间、总抽卡/金卡/UP金卡/紫角色/紫武器；
- 每张卡片展示该版本抽到的四星、五星角色与武器：圆角方形图标、数量角标、UP 金色描边与 UP 标签，仅过滤原版同样不展示的三星物品；
- 支持 `hiddenNum` 省略提示与 `pageInfo` 分页续页，异常时自动退回 miao 原 `gacha/gacha-stat` 模板。

### 4.3 卡池信息 neko 主题

包装 `Common.render`：命中 `gacha/gacha-info`（`#7.3卡池` / `#星铁4.1下半卡池` / `#刻晴卡池详情` 等）时，
改用本插件 `resources/gacha-info.html` 渲染，数据仍用 miao 的 `pools / groups / rows / reprint`。

- 顶部保留版本、上下半、起止时间与集录标记；按角色/武器名穿透查询时展示原版「正在 UP / 已 N 天未复刻」提示；
- 保留五星角色、四星角色、五星武器、四星武器分组与每行最多 8 个图标的排布；星铁环境下组名显示为「光锥」；
- 所有角色、武器与光锥图标统一为圆角方形（五星金边、四星紫边），文字过长时继续使用原版 `abbr` 缩写；
- 异常时自动退回 miao 原 `gacha/gacha-info` 模板。

### 5. 深渊 / 幻想真境剧诗 / 深渊配队 neko 主题

三套主题共用 `src/report-theme-common.js` 与 `resources/battle-common.css`：统一 600 CSS px 版心、1040px 输出宽度，
并沿用 `#状态` 同源头图、`#更新面板` 的深夜配色和卡片语言。只接管各自的 miao 模板，数据仍使用原命令传入的内容。

- **深渊**（`stat/abyss-summary`）：高光数据改为五张纵向立绘卡；逐层战报中上下半主力用紧凑角色行展示头像、等级、命座、天赋、武器与圣遗物，逐间保留星级、时间和上下半出战头像。
- **幻想真境剧诗**（`stat/role-summary`）：顶部为奖杯、星章条和四格概览；每轮展示出战角色、辉彩祝福（含总等级）、敌人与神秘收获，圣牌轮以粉色边框区分。
- **深渊配队**（`stat/abyss-team`）：按层展示四套上半 + 下半方案，保留头像、等级、命座，未拥有角色降低亮度显示。
- 任意模板异常都会 `return original.apply(this, arguments)` 降级到 miao 原模板；原命令获取数据、Cookie、开关与自动回复逻辑均不变。

## 目录结构

```text
HeiMiao/
├── index.js                 # 入口：装载面板切换、加载主题、注册命令
├── guoba.support.js         # 锅巴网页设置适配（两个功能开关）
├── package.json
├── src/
│   ├── panel-switch.js      # 面板接口自动切换（纯函数，可单独测试）
│   ├── stat-theme.js        # 接管 miao 的 Common.render
│   ├── stat-command.js      # #星铁练度统计 命令接管
│   ├── command.js           # #miao优化 / #面板自动切换 / #练度统计主题
│   ├── panel-theme.js       # 角色面板深空主题（接管 profile-detail）
│   ├── profile-list-theme.js # 面板列表 neko 主题（接管 profile-list）
│   ├── hard-summary-theme.js # 幽境危战 neko 战报主题（接管 stat/hard-summary）
│   ├── report-theme-common.js # 深渊 / 剧诗 / 深渊配队公共接管器
│   ├── abyss-summary-theme.js # 深渊 neko 战报主题
│   ├── role-summary-theme.js # 幻想真境剧诗 neko 战报主题
│   ├── abyss-team-theme.js  # 深渊配队 neko 主题
│   ├── neko-assets.js       # neko 主题素材：头图 / 字体 / 爪印
│   ├── miao-help.js         # #喵指令 命令（渲染失败退回文字）
│   ├── help-data.js         # 面板指令清单（数据与渲染分离，便于离线预览）
│   └── state.js             # 开关状态（data/state.json）
├── resources/
│   ├── profile-stat.html    # 深色主题模板（HTML + 内联 CSS）
│   ├── profile-detail.html  # 角色面板模板副本（与 miao 一致，仅多一个主题样式槽）
│   ├── profile-detail-theme.css # 角色面板主题样式（只改视觉，不改布局）
│   ├── profile-list.html    # 面板列表 neko 主题模板（HTML + 内联 CSS）
│   ├── hard-summary.html    # 幽境危战 neko 战报模板（HTML + 内联 CSS）
│   ├── battle-common.css    # 战报主题公共样式（头图、概览、卡片、徽标、说明）
│   ├── abyss-summary.html   # 深渊 neko 战报模板
│   ├── role-summary.html    # 幻想真境剧诗 neko 战报模板
│   ├── abyss-team.html      # 深渊配队 neko 主题模板
│   └── miao-help.html       # #喵指令 的图片模板（HTML + 内联 CSS）
├── data/                    # 运行时数据：state.json、模板备份（已 gitignore）
├── LICENSE
└── README.md
```

## 自定义主题

主题全部在 `resources/profile-stat.html` 里（HTML + 内联 CSS，单文件）。

**改颜色**：搜对应选择器，例如

- 人物等级金/蓝/青：`.lv.lv90` / `.lv.lv80` / `.lv.lv70`
- 天赋满级 / 13 级：`.tal.max` / `.tal.lv13`
- 武器精5：`.refine.refine5`
- 武器品级描边：`.wpn-icon.wpn-star-5` ～ `.wpn-icon.wpn-star-1`（颜色变量 `--wpn-accent` / `--wpn-rgb`）
- 群排行徽标：`.grank.t-dmg`（综合练度）/ `.grank.t-mark`（圣遗物评分）/ `.grank.top`（前三名）/ `.grank.champion`（第一名，含 `.crown` 皇冠图标），说明条 `.pt-rank-tip`
- 圣遗物评级：`.arts-mark.class-ACE` / `.class-SSS` / `.class-SS` / `.class-S` / `.class-B`
- 好感：`.fetter`
- 页面 / 卡片底色：`body` / `#container`

**改列宽**：`.pt-row.gs.stat`、`.pt-row.gs.talent`、`.pt-row.sr.stat`、`.pt-row.sr.talent`
四行，以及群排行显示时的 `.pt-row.gs.stat.has-rank`、`.pt-row.sr.stat.has-rank`
两行的 `grid-template-columns`（同时对应 `#container.stat.has-rank` 的 800px 宽度）。约束公式：

```text
卡片内宽 = #container.width - 左右 padding
可用宽度 = 卡片内宽 - (列数 - 1) × column-gap
所有固定列 + 名字列(minmax 最小值) ≤ 可用宽度
```

列顺序：`序号 / [群排行] / 角色(1fr) / [好感] / A / E / Q / [T] / 武器(或周本) / 圣遗物(或天赋书)`；
方括号中的列按模式、游戏或群排行开关条件显示。

**改字号 / 间距**：直接改对应选择器的 `font-size` / `padding` / `min-height`。

保存即生效（渲染器会监听模板文件），无需重启；模板语法写坏时会自动降级为 miao 原模板，
日志打 `[练度统计主题] 渲染失败，降级为 miao 原模板`。

## 日志关键字

| 日志 | 含义 |
| --- | --- |
| `[面板切换] 面板服务失败自动切换米游社接口已装载（原神/星铁）` | 面板切换功能装载成功（info） |
| `[面板切换] <服务> 失败，自动切换米游社 [uid:...]` | 触发了自动切换 |
| `[面板切换] 米游社更新成功 / 仍然失败` | 切换结果 |
| `[面板切换] 未找到 miao Serv.req，补丁跳过` | miao 版本不匹配，功能自动停用 |
| `[练度统计主题] 已接管 miao character/profile-stat（深色护眼）` | 主题装载成功（info） |
| `[练度统计主题] 渲染失败，降级为 miao 原模板` | 模板出错，已自动降级 |
| `[面板列表主题] 已接管 miao character/profile-list（neko 主题）` | 面板列表主题装载成功（info） |
| `[面板列表主题] 渲染失败，降级为 miao 原模板` | 面板列表模板出错，已自动降级 |
| `[危战战报主题] 已接管 miao stat/hard-summary（neko 战报主题）` | 幽境危战主题装载成功（info） |
| `[危战战报主题] 渲染失败，降级为 miao 原模板` | 幽境危战模板出错，已自动降级 |
| `[深渊战报主题] 已接管 miao stat/abyss-summary（neko 战报主题）` | 深渊主题装载成功（info） |
| `[深渊战报主题] 渲染失败，降级为 miao 原模板` | 深渊模板出错，已自动降级 |
| `[剧诗战报主题] 已接管 miao stat/role-summary（neko 战报主题）` | 剧诗主题装载成功（info） |
| `[剧诗战报主题] 渲染失败，降级为 miao 原模板` | 剧诗模板出错，已自动降级 |
| `[深渊配队主题] 已接管 miao stat/abyss-team（neko 战报主题）` | 深渊配队主题装载成功（info） |
| `[深渊配队主题] 渲染失败，降级为 miao 原模板` | 深渊配队模板出错，已自动降级 |

> 装载 / 接管成功这两条是 info 级别，`logs/command.*.log` 只记 `warn` 及以上，
> 要用 `pm2 logs TRSS-Yunzai` 或前台输出查看。

## 兼容性

- 运行环境：TRSS-Yunzai v3（已测试）、Node.js ≥ 18；
- 依赖插件：miao-plugin 2.x（`Serv.req`、`Common.render`、`ProfileStat` 三个接口）；
- 不依赖任何第三方 npm 包；锅巴网页设置为可选适配（已用 Guoba 1.4.2 验证，未安装锅巴不影响其他功能）。

miao 若大改上述接口，本插件会打日志并自动停用对应功能，不会影响 miao 本体；
届时更新 `src/` 下对应文件即可。

## 常见问题

**Q：MiniGG 挂了但没看到切换提示？**
A：先确认 `#miao优化` 里面板自动切换是「开启」，再看日志有没有 `[面板切换]`。
失败原因是“角色未上展柜”时不会切换（换接口也拿不到数据），也可能当前面板服务不在切换列表内。

**Q：`#练度统计` 还是原来的白色模板？**
A：先看 `#miao优化` 里主题开关是不是被关掉了；再确认插件目录名是
`HeiMiao`，且启动日志有 `[练度统计主题] 已接管…`。

**Q：改了模板后图片错乱 / 右侧被裁？**
A：看日志是否出现 `渲染失败，降级为 miao 原模板`；右侧被裁一般是固定列之和超过可用宽度，
按上面的公式重算，`.pt-table` 的 `overflow: hidden` 会把超出部分裁掉。

**Q：会不会影响 miao-plugin 更新？**
A：不会。本插件不写入 miao 的任何文件，所有改动都是运行时挂钩子。

**Q：开关状态存在哪？重启会丢吗？**
A：存在 `plugins/HeiMiao/data/state.json`，重启保留；也可以在锅巴网页的 `HeiMiao` 插件配置中开关；删掉该文件即恢复「全开」。

## 卸载

| 想关掉 | 做法 |
| --- | --- |
| 面板自动切换 | 发送 `#面板自动切换 关`（或注释 `index.js` 里的 `install()` 调用后重启） |
| 深色主题 | 发送 `#练度统计主题 关`（或注释 `index.js` 里 `import('./src/stat-theme.js')…` 一行后重启） |
| 全部关闭 | 删除整个 `HeiMiao` 目录，重启 |

## 说明与免责

- 公开版本不包含实际账号截图、测试预览图、运行缓存、状态文件或旧备份；
- 本项目只做“失败切换”和“本地模板渲染”，不抓取、不存储、不转发任何用户数据；
- 面板数据来自米游社 / 各第三方面板服务，请遵守对应平台的服务条款；
- 第三方面板服务（MiniGG、Mihomo、avocado.wiki、EnkaHSR 等）由其维护者提供，可用性不受本项目控制；
- 使用本插件产生的任何后果由使用者自行承担。

## License

[MIT](./LICENSE)
