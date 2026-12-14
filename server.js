import express from 'express'
import { readFile, readdir } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import os from 'os'
import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason)
})
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err)
})

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = 3001
const VAULT_PATH = '/home/lobo/obsidian-vault'

app.use(express.json())

// CORS for local dev
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(200)
  next()
})

// Get disk usage using df command
async function getDiskUsage(diskPath = '/') {
  try {
    const { stdout } = await execFileAsync('df', ['-B1', diskPath])
    const lines = stdout.trim().split('\n')
    if (lines.length >= 2) {
      const parts = lines[1].split(/\s+/)
      const total = parseInt(parts[1], 10)
      const used = parseInt(parts[2], 10)
      const percentage = Math.round((used / total) * 100)
      return { total, used, percentage }
    }
  } catch (err) {
    console.error('Failed to get disk usage:', err)
  }
  // Fallback values
  return { total: 0, used: 0, percentage: 0 }
}

// System resources endpoint
app.get('/api/system/resources', async (req, res) => {
  const cpus = os.cpus()
  const totalMem = os.totalmem()
  const freeMem = os.freemem()
  const usedMem = totalMem - freeMem
  const memPercentage = Math.round((usedMem / totalMem) * 100)

  // Get real disk usage
  const disk = await getDiskUsage('/')

  // Calculate CPU usage (average across cores)
  let totalIdle = 0
  let totalTick = 0
  cpus.forEach(cpu => {
    for (const type in cpu.times) {
      totalTick += cpu.times[type]
    }
    totalIdle += cpu.times.idle
  })
  const cpuUsage = Math.round(100 - (totalIdle / totalTick) * 100)

  res.json({
    cpu: { usage: cpuUsage, cores: cpus.length },
    memory: { used: usedMem, total: totalMem, percentage: memPercentage },
    disk: { used: disk.used, total: disk.total, percentage: disk.percentage },
    timestamp: Date.now()
  })
})

async function getMarkdownFiles(dir, baseDir) {
  const files = []

  try {
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      const relPath = path.relative(baseDir, fullPath)

      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && entry.name !== '.git') {
          const subFiles = await getMarkdownFiles(fullPath, baseDir)
          files.push(...subFiles)
        }
      } else if (entry.name.endsWith('.md')) {
        try {
          const content = await readFile(fullPath, 'utf-8')
          files.push({ path: relPath, content })
        } catch {}
      }
    }
  } catch {}

  return files
}

function extractWikilinks(content) {
  const links = []
  const regex = /\[\[([^\]]+)\]\]/g
  let match
  while ((match = regex.exec(content)) !== null) {
    links.push(match[1].split('|')[0].trim())
  }
  return links
}

function extractTags(content) {
  const tags = []
  const regex = /#([a-zA-Z0-9_\-\/]+)/g
  let match
  while ((match = regex.exec(content)) !== null) {
    tags.push(match[1])
  }
  return [...new Set(tags)]
}

app.get('/api/graph', async (req, res) => {
  try {
    const files = await getMarkdownFiles(VAULT_PATH, VAULT_PATH)

    const nodes = []
    const links = []
    const pathToId = new Map()

    files.forEach((file, idx) => {
      const id = `file-${idx}`
      pathToId.set(file.path, id)
      const name = file.path.replace('.md', '')
      const tags = extractTags(file.content)
      nodes.push({ id, name, val: 1, tags })
    })

    files.forEach((file) => {
      const sourceId = pathToId.get(file.path)
      if (!sourceId) return

      const wikilinks = extractWikilinks(file.content)
      wikilinks.forEach(targetName => {
        const targetPath = files.find(f =>
          f.path.replace('.md', '') === targetName ||
          f.path.endsWith(`/${targetName}.md`) ||
          f.path === `${targetName}.md`
        )
        if (targetPath) {
          const targetId = pathToId.get(targetPath.path)
          if (targetId && targetId !== sourceId) {
            links.push({ source: sourceId, target: targetId })
          }
        }
      })
    })

    // Folder-based connections
    const folderMap = new Map()
    nodes.forEach(node => {
      const folder = node.name.includes('/') ? node.name.substring(0, node.name.lastIndexOf('/')) : 'root'
      if (!folderMap.has(folder)) folderMap.set(folder, [])
      folderMap.get(folder).push(node.id)
    })

    folderMap.forEach(fileIds => {
      for (let i = 0; i < fileIds.length - 1; i++) {
        for (let j = i + 1; j < fileIds.length; j++) {
          links.push({ source: fileIds[i], target: fileIds[j] })
        }
      }
    })

    res.json({ nodes, links })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to load graph' })
  }
})

app.get('/api/files/{*path}', async (req, res) => {
  try {
    console.log('[Server] File request:', req.params.path)
    console.log('[Server] req.path:', req.path)
    console.log('[Server] req.url:', req.url)
    let filePath = path.join(VAULT_PATH, req.params.path.join('/'))
    console.log('[Server] Full path:', filePath)
    let content
    try {
      content = await readFile(filePath, 'utf-8')
    } catch (err) {
      // Try with .md extension if not present
      if (!filePath.endsWith('.md')) {
        const mdPath = filePath + '.md'
        console.log('[Server] Trying with .md:', mdPath)
        content = await readFile(mdPath, 'utf-8')
        filePath = mdPath
      } else {
        throw err
      }
    }
    console.log('[Server] Success!')
    res.json({ path: req.params.path.join('/'), content })
  } catch (err) {
    console.log('[Server] Error:', err.message)
    res.status(404).json({ error: 'File not found' })
  }
})

app.get('/api/files', async (req, res) => {
  try {
    const files = await getMarkdownFiles(VAULT_PATH, VAULT_PATH)
    res.json(files.map(f => f.path))
  } catch (err) {
    res.status(500).json({ error: 'Failed to list files' })
  }
})

app.listen(PORT, () => {
  console.log(`Jarvis Hub API server running on http://localhost:${PORT}`)
})