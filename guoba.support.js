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
  return schemas
}

export function supportGuoba () {
  return {
    pluginInfo: {
      name: 'HeiMiao',
      title: 'HeiMiao',
      description: `miao-plugin 增强控制台：${FEATURE_COUNT} 项独立开关，覆盖面板更新、黑夜主题、抽卡、战报与 WIKI`,
      author: 'HeiMiao contributors',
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
        return Object.fromEntries(FEATURE_LIST.map((feature) => [feature.key, isOn(state[feature.key])]))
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
