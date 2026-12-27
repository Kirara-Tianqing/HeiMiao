/**
 * #喵指令 —— miao-plugin 面板指令速查图
 *
 * 图片渲染失败时自动退回文字版，保证任何环境都能看到内容。
 */
import plugin from '../../../lib/plugins/plugin.js'
import { helpData, helpText } from './help-data.js'

export class miaoHelpCommand extends plugin {
  constructor () {
    super({
      name: '喵喵面板指令',
      dsc: '查看 miao-plugin 面板指令速查图（#喵指令）',
      event: 'message',
      priority: 5,
      rule: [{ reg: /^#\s*喵指令\s*$/i, fnc: 'help' }]
    })
  }

  async help () {
    const runtime = this.e?.runtime
    if (typeof runtime?.render === 'function') {
      try {
        const image = await runtime.render('HeiMiao', 'miao-help', helpData(), {
          retType: 'base64'
        })
        if (image) return this.reply(image)
      } catch (err) {
        try {
          globalThis.logger?.error?.(`[喵指令] 图片渲染失败，改用文字：${err?.message || err}`)
        } catch {}
      }
    }
    return this.reply(helpText())
  }
}
