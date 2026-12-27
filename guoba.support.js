/**
 * HeiMiao 的锅巴（Guoba）网页设置适配
 *
 * 开关由 src/features.js 自动生成，读写复用 src/state.js，与 #黑猫设置 /
 * 主人命令共用同一份内存状态和 data/state.json，保存后即时生效，重启后仍保留。
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { FEATURE_GROUPS, FEATURE_LIST, FEATURE_COUNT } from './src/features.js'
import { getState, setState } from './src/state.js'
import {
  HEADER_SOURCE_OPTIONS,
  HEADER_SOURCE_DEFAULT,
  isHeaderSource,
  normalizeHeaderCustomUrl,
} from './src/header-source.js'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const isOn = (value) => value !== false

function buildSchemas () {
  const schemas = []
  for (const group of FEATURE_GROUPS) {
    // 每个分组在锅巴中成为一个独立页签，页签内先给出该组的定位说明。
    schemas.push({
      label: group.title,
      component: 'SOFT_GROUP_BEGIN',
    })
    schemas.push({
      component: 'Divider',
      label: `${group.code} · ${group.subtitle}`,
      componentProps: {
        style: { marginTop: '2px', marginBottom: '12px' },
      },
    })
    for (const feature of group.items) {
      schemas.push({
        field: feature.key,
        label: feature.label,
        bottomHelpMessage: feature.desc,
        component: 'Switch',
        defaultValue: true,
        componentProps: {
          checkedChildren: '开启',
          unCheckedChildren: '关闭',
        },
      })
    }
  }
  schemas.push({
    label: '头图来源',
    component: 'SOFT_GROUP_BEGIN',
  })
  schemas.push({
    component: 'Divider',
    label: 'HEADER · 所有主题图共用的头图来源',
    componentProps: {
      style: { marginTop: '2px', marginBottom: '12px' },
    },
  })
  schemas.push({
    field: 'headerSource',
    label: '头图来源',
    bottomHelpMessage: '插件本地优先使用 data/headers 里的缓存；默认网站沿用 #状态 的 headimg_url。',
    component: 'Select',
    defaultValue: HEADER_SOURCE_DEFAULT,
    componentProps: {
      options: HEADER_SOURCE_OPTIONS.map((item) => ({ label: item.label, value: item.value })),
      placeholder: '请选择头图来源',
    },
  })
  schemas.push({
    field: 'headerCustomUrl',
    label: '自定义头图网址',
    bottomHelpMessage: '仅在「自定义网站」模式使用；填写直接返回图片或 302 到图片的 http(s) 地址。',
    component: 'Input',
    componentProps: {
      placeholder: 'https://example.com/random-image',
    },
  })
  return schemas
}

export function supportGuoba () {
  return {
    pluginInfo: {
      name: 'HeiMiao',
      title: 'HeiMiao',
      description: `miao-plugin 增强控制台：${FEATURE_COUNT} 项独立开关，覆盖面板更新、黑夜主题、抽卡与战报`,
      author: 'Kirara-Tianqing',
      authorLink: 'https://github.com/Kirara-Tianqing',
      link: 'https://github.com/Kirara-Tianqing/HeiMiao',
      isV3: true,
      isV2: false,
      showInMenu: true,
      icon: 'mdi:cat',
      iconColor: '#e9b16d',
      iconPath: path.join(ROOT, 'resources', 'heimiao-icon.svg'),
    },
    configInfo: {
      schemas: buildSchemas(),
      getConfigData () {
        const state = getState()
        return {
          ...Object.fromEntries(FEATURE_LIST.map((feature) => [feature.key, isOn(state[feature.key])])),
          headerSource: state.headerSource || HEADER_SOURCE_DEFAULT,
          headerCustomUrl: state.headerCustomUrl || '',
        }
      },
      setConfigData (data, { Result }) {
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          return Result.error('配置数据格式错误')
        }

        const patch = {}
        for (const feature of FEATURE_LIST) {
          if (!Object.prototype.hasOwnProperty.call(data, feature.key)) continue
          if (typeof data[feature.key] !== 'boolean') {
            return Result.error(`${feature.label}必须为开启或关闭`)
          }
          patch[feature.key] = data[feature.key]
        }
        const current = getState()
        if (Object.prototype.hasOwnProperty.call(data, 'headerSource')) {
          if (!isHeaderSource(data.headerSource)) {
            return Result.error('头图来源只能是：插件本地 / 默认网站 / 自定义网站')
          }
          patch.headerSource = data.headerSource
        }
        let nextCustomUrl = current.headerCustomUrl || ''
        if (Object.prototype.hasOwnProperty.call(data, 'headerCustomUrl')) {
          if (typeof data.headerCustomUrl !== 'string') {
            return Result.error('自定义头图网址必须为文本')
          }
          const raw = data.headerCustomUrl.trim()
          if (raw) {
            const checked = normalizeHeaderCustomUrl(raw)
            if (!checked.ok) return Result.error(`自定义头图网址无效：${checked.error}`)
            patch.headerCustomUrl = checked.url
            nextCustomUrl = checked.url
          } else {
            patch.headerCustomUrl = ''
            nextCustomUrl = ''
          }
        }
        const nextSource = Object.prototype.hasOwnProperty.call(patch, 'headerSource') ? patch.headerSource : current.headerSource
        if (nextSource === 'custom' && !nextCustomUrl) {
          return Result.error('选择「自定义网站」时请同时填写 http(s) 头图网址')
        }
        if (!Object.keys(patch).length) {
          return Result.error('没有可保存的设置')
        }

        try {
          setState(patch)
        } catch (err) {
          globalThis.logger?.error?.(`[HeiMiao] 锅巴保存设置失败：${err?.message || err}`)
          return Result.error('保存失败，请检查 data/state.json 的写入权限')
        }

        const state = getState()
        const enabled = FEATURE_LIST.filter((feature) => isOn(state[feature.key])).length
        return Result.ok({}, `保存成功，已即时生效（已开启 ${enabled}/${FEATURE_COUNT} 项）`)
      },
    },
  }
}
