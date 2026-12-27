/**
 * HeiMiao · Git 更新与同步（#黑猫更新）
 *
 * 流程：
 *   1. 把工作区里未提交的改动（README.md 除外）提交到当前分支；
 *   2. git fetch 后用 merge 把 GitHub 上的新提交合并进本地；
 *   3. 把本地领先 GitHub 的提交推送回去。
 *
 * README.md 全程不提交、不更新、不推送：
 *   - 暂存时显式排除；
 *   - 远端若改动了 README，合并结果仍保留本地版本；
 *   - 本地原本未提交的 README 修改也会原样恢复。
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import path from 'node:path'

const execFileAsync = promisify(execFile)
const README = 'README.md'
const README_EXCLUDE = ':(exclude,icase)README.md'
const GIT_TIMEOUT = 180000

let updating = false

export function isUpdating () {
  return updating
}

class GitStepError extends Error {
  constructor (step, detail) {
    super(detail || step)
    this.name = 'GitStepError'
    this.step = step
    this.detail = detail || ''
  }
}

function sanitize (text) {
  return String(text || '')
    .replace(/https?:\/\/[^\s/@]+@/g, 'https://***@')
    .replace(/\x1b\[[0-9;]*m/g, '')
    .trim()
}

function detailOf (err) {
  return sanitize([err?.stderr, err?.stdout, err?.message].filter(Boolean).join('\n'))
}

function truncate (text, max = 600) {
  const value = String(text || '')
  return value.length > max ? `${value.slice(0, max)}\n…` : value
}

async function git (root, args, { timeout = GIT_TIMEOUT } = {}) {
  try {
    const ret = await execFileAsync('git', args, {
      cwd: root,
      timeout,
      maxBuffer: 16 * 1024 * 1024,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: '0',
        GIT_MERGE_AUTOEDIT: 'no',
      },
    })
    return { stdout: ret.stdout || '', stderr: ret.stderr || '' }
  } catch (err) {
    if (err?.killed || err?.signal) {
      const e = new Error(`git ${args[0]} 超时或被终止`)
      e.stderr = err.stderr
      e.stdout = err.stdout
      throw e
    }
    throw err
  }
}

async function run (root, label, args, options) {
  try {
    return await git(root, args, options)
  } catch (err) {
    throw new GitStepError(label, detailOf(err))
  }
}

async function hasStagedChanges (root) {
  try {
    await git(root, ['diff', '--cached', '--quiet'])
    return false
  } catch (err) {
    if (err?.code === 1) return true
    throw err
  }
}

async function revParse (root, rev) {
  try {
    const { stdout } = await git(root, ['rev-parse', '--verify', '--quiet', rev])
    return stdout.trim()
  } catch {
    return ''
  }
}

async function getIdentityArgs (root) {
  const args = []
  let name = ''
  let email = ''
  try { name = (await git(root, ['config', 'user.name'])).stdout.trim() } catch {}
  try { email = (await git(root, ['config', 'user.email'])).stdout.trim() } catch {}
  if (!name) args.push('-c', 'user.name=HeiMiao')
  if (!email) args.push('-c', 'user.email=HeiMiao@users.noreply.github.com')
  return args
}

function stamp () {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

async function readReadme (root) {
  const file = path.join(root, README)
  try {
    const stat = await fs.stat(file)
    return { file, data: await fs.readFile(file), mode: stat.mode & 0o777 }
  } catch (err) {
    if (err?.code === 'ENOENT') return null
    throw err
  }
}

function sameReadme (a, b) {
  if (!a || !b) return !a && !b
  return Buffer.compare(a.data, b.data) === 0
}

async function restoreReadme (backup) {
  if (!backup) return
  try {
    const current = await fs.readFile(backup.file)
    if (Buffer.compare(current, backup.data) === 0) return
  } catch {}
  await fs.writeFile(backup.file, backup.data)
  try { await fs.chmod(backup.file, backup.mode) } catch {}
}

async function doUpdate (root, result) {
  if (!root) throw new GitStepError('初始化', '缺少插件根目录')

  const inside = await run(root, '检查 Git 仓库', ['rev-parse', '--is-inside-work-tree'])
  if (inside.stdout.trim() !== 'true') throw new GitStepError('检查 Git 仓库', '插件目录不在 Git 工作区内')
  const top = (await run(root, '检查 Git 仓库', ['rev-parse', '--show-toplevel'])).stdout.trim()
  if (path.resolve(top) !== path.resolve(root)) {
    throw new GitStepError('检查 Git 仓库', `插件目录不是独立的 Git 仓库根目录：${top}`)
  }
  try {
    result.branch = (await git(root, ['symbolic-ref', '--quiet', '--short', 'HEAD'])).stdout.trim()
  } catch {}
  if (!result.branch) throw new GitStepError('检查 Git 仓库', '当前处于游离 HEAD，请先切换到 main 分支')
  const branch = result.branch

  await run(root, '检查远程仓库', ['remote', 'get-url', 'origin'])
  result.before = (await run(root, '读取当前提交', ['rev-parse', '--short', 'HEAD'])).stdout.trim()

  // 1. 暂存并提交本地改动（排除 README）
  const identity = await getIdentityArgs(root)
  await run(root, '暂存本地改动', ['add', '-A', '--', '.', README_EXCLUDE])
  try { await git(root, ['reset', '--quiet', 'HEAD', '--', README]) } catch {}
  let staged = false
  try {
    staged = await hasStagedChanges(root)
  } catch (err) {
    throw new GitStepError('暂存本地改动', detailOf(err))
  }
  if (staged) {
    await run(root, '提交本地改动', [...identity, 'commit', '-m', `黑猫更新：同步本地改动 (${stamp()})`])
    result.committed = true
    result.commit = (await run(root, '读取当前提交', ['rev-parse', '--short', 'HEAD'])).stdout.trim()
  }

  // 2. 拉取 GitHub 更新
  await run(root, '拉取 GitHub 更新', ['fetch', '--prune', 'origin'])
  const remoteRef = `refs/remotes/origin/${branch}`
  const hasRemote = Boolean(await revParse(root, remoteRef))
  let behind = 0
  if (hasRemote) {
    const counts = (await run(root, '比较远程分支', ['rev-list', '--left-right', '--count', `HEAD...${remoteRef}`])).stdout.trim().split(/\s+/).map(Number)
    behind = counts[1] || 0
  }

  if (hasRemote && behind > 0) {
    result.pulled = true

    // 先让 README 回到 HEAD 版本，避免未提交的 README 阻碍合并；原内容已备份，结束后会恢复
    const readmeStatus = (await git(root, ['status', '--porcelain', '--', README])).stdout.trim()
    if (readmeStatus) {
      try {
        await git(root, ['checkout', 'HEAD', '--', README])
      } catch {}
    }

    let mergeError = null
    try {
      await run(root, '合并 GitHub 更新', ['merge', '--no-ff', '--no-commit', remoteRef])
    } catch (err) {
      mergeError = err
    }

    let conflicts = []
    try {
      conflicts = (await git(root, ['diff', '--name-only', '--diff-filter=U'])).stdout.trim().split('\n').filter(Boolean)
    } catch {}

    if (mergeError) {
      const readmeOnly = conflicts.length > 0 && conflicts.every((file) => file.toLowerCase() === README.toLowerCase())
      if (readmeOnly) {
        // 只有 README 冲突：保留本地版本
        try {
          await git(root, ['checkout', '--ours', '--', README])
          await git(root, ['add', '--', README])
        } catch (err) {
          await git(root, ['merge', '--abort']).catch(() => {})
          throw new GitStepError('合并 GitHub 更新', detailOf(err))
        }
      } else {
        await git(root, ['merge', '--abort']).catch(() => {})
        const detail = [mergeError.detail || detailOf(mergeError)]
        if (conflicts.length) detail.push(`冲突文件：${conflicts.join('、')}`)
        throw new GitStepError('合并 GitHub 更新', detail.filter(Boolean).join('\n'))
      }
    }

    const mergeHead = await revParse(root, 'MERGE_HEAD')
    if (mergeHead) {
      // 合并结果中的 README 始终保留本地版本
      try {
        await git(root, ['checkout', 'HEAD', '--', README])
      } catch (err) {
        await git(root, ['merge', '--abort']).catch(() => {})
        throw new GitStepError('保护 README', detailOf(err))
      }
      try {
        await run(root, '提交合并结果', [...identity, 'commit', '-m', '合并 GitHub 更新（不更新 README）'])
      } catch (err) {
        await git(root, ['merge', '--abort']).catch(() => {})
        throw err
      }
      result.merged = true
    }
  }

  // 3. 推送本地领先 GitHub 的提交
  let ahead = 0
  if (hasRemote) {
    const counts = (await run(root, '比较远程分支', ['rev-list', '--left-right', '--count', `HEAD...${remoteRef}`])).stdout.trim().split(/\s+/).map(Number)
    ahead = counts[0] || 0
  } else {
    ahead = Number((await run(root, '比较远程分支', ['rev-list', '--count', 'HEAD'])).stdout.trim()) || 0
  }
  if (!hasRemote || ahead > 0) {
    await run(root, '同步到 GitHub', ['push', 'origin', `HEAD:refs/heads/${branch}`])
    result.pushed = true
  }
}

/**
 * 执行一次「拉取 + 合并 + 提交 + 推送」。
 * 返回结构化结果，不抛出异常，方便命令层直接回复。
 */
export async function updatePlugin ({ root } = {}) {
  if (updating) {
    return { ok: false, busy: true, step: '', error: '正在更新，请稍候再试' }
  }
  updating = true
  const result = {
    ok: false,
    busy: false,
    committed: false,
    pulled: false,
    merged: false,
    pushed: false,
    branch: '',
    before: '',
    after: '',
    commit: '',
    step: '',
    error: '',
    readmeChanged: false,
  }
  let originalReadme = null
  try {
    originalReadme = await readReadme(root)
    await doUpdate(root, result)
    result.ok = true
  } catch (err) {
    result.ok = false
    result.step = err?.step || result.step || '更新'
    result.error = truncate(err?.detail || detailOf(err) || '未知错误', 800)
  } finally {
    updating = false
  }
  // 合并过程中为了保留本地版本会临时改写过 README，这里恢复命令执行前的原始内容
  try {
    await restoreReadme(originalReadme)
  } catch {}
  try {
    result.after = (await git(root, ['rev-parse', '--short', 'HEAD'])).stdout.trim()
  } catch {}
  try {
    const currentReadme = await readReadme(root)
    result.readmeChanged = !sameReadme(originalReadme, currentReadme)
  } catch {}
  return result
}

/** 把结构化结果转成给 QQ 的消息文本 */
export function formatUpdateResult (result) {
  if (!result) return '【HeiMiao · 黑猫更新】更新失败：没有返回结果'
  if (result.busy) return `【HeiMiao · 黑猫更新】${result.error || '正在更新，请稍候再试'}`
  if (!result.ok) {
    const lines = ['【HeiMiao · 黑猫更新】更新失败']
    if (result.step) lines.push(`步骤：${result.step}`)
    if (result.error) lines.push(`原因：${result.error}`)
    if (result.committed) lines.push(`本地改动已先提交：${result.commit || ''}`.trim())
    if (result.readmeChanged) lines.push('⚠ README.md 被意外改动，请检查')
    else lines.push('README.md 未改动')
    return lines.join('\n')
  }

  const lines = ['【HeiMiao · 黑猫更新】更新完成']
  if (result.committed) lines.push(`本地改动已提交：${result.commit}`)
  if (result.pulled) lines.push('已拉取 GitHub 更新并合并')
  if (!result.committed && !result.pulled && !result.pushed) lines.push('已是最新，没有需要更新的内容')
  if (result.pushed) lines.push('已同步推送到 GitHub')
  else if (result.committed || result.pulled) lines.push('GitHub 无需推送')
  lines.push(`当前提交：${result.after || result.before || '未知'}`)
  lines.push(result.readmeChanged ? '⚠ README.md 被意外改动，请检查' : 'README.md 未更新')
  lines.push('拉取到新代码时，重启 Yunzai 后生效')
  return lines.join('\n')
}
