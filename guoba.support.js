/**
 * HeiMiao 的锅巴（Guoba）网页设置适配
 *
 * 读写都复用 src/state.js，与 #op设置 / 主人命令共用同一份内存状态和
 * data/state.json，因此网页保存后即时生效，重启后仍保留。
 */
import { getState, setState } from './src/state.js'

const SWITCHES = {
  panelSwitch: {
    label: '面板服务自动切换',
    help: '开启：MiniGG / Mihomo 等服务失败时，自动改用米游社接口重试。关闭：保留原服务失败提示。',
  },
  statTheme: {
    label: '练度统计深色主题',
    help: '开启：练度统计使用本插件的深色护眼主题。关闭：恢复 miao 原始模板。',
  },
}

const isOn = (value) => value !== false

export function supportGuoba () {
  return {
    pluginInfo: {
      name: 'HeiMiao',
      title: 'HeiMiao',
      description: 'miao-plugin 增强：面板服务失败自动切换、练度统计深色主题，以及角色面板 / 卡片 / 战报等主题',
      author: 'HeiMiao contributors',
      isV3: true,
      isV2: false,
      showInMenu: true,
      icon: 'mdi:cat',
      iconColor: '#e9b16d',
    },
    configInfo: {
      schemas: [
        {
          label: '功能开关',
          component: 'SOFT_GROUP_BEGIN',
        },
        {
          field: 'panelSwitch',
          label: SWITCHES.panelSwitch.label,
          bottomHelpMessage: SWITCHES.panelSwitch.help,
          component: 'Switch',
          componentProps: {
            checkedChildren: '开启',
            unCheckedChildren: '关闭',
          },
        },
        {
          field: 'statTheme',
          label: SWITCHES.statTheme.label,
          bottomHelpMessage: SWITCHES.statTheme.help,
          component: 'Switch',
          componentProps: {
            checkedChildren: '开启',
            unCheckedChildren: '关闭',
          },
        },
      ],
      getConfigData () {
        const state = getState()
        return {
          panelSwitch: isOn(state.panelSwitch),
          statTheme: isOn(state.statTheme),
        }
      },
      setConfigData (data, { Result }) {
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          return Result.error('配置数据格式错误')
        }

        const patch = {}
        for (const [key, item] of Object.entries(SWITCHES)) {
          if (!Object.prototype.hasOwnProperty.call(data, key)) continue
          if (typeof data[key] !== 'boolean') {
            return Result.error(`${item.label}必须为开启或关闭`)
          }
          patch[key] = data[key]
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
        return Result.ok({}, '保存成功，已即时生效')
      },
    },
  }
}
