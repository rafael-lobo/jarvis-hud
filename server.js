import express from 'express'
import { readFile, readdir } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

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
      nodes.push({ id, name, val: 1 })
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

app.get('/api/files', async (req, res) => {
  try {
    const files = await getMarkdownFiles(VAULT_PATH, VAULT_PATH)
    res.json(files.map(f => f.path))
  } catch (err) {
    res.status(500).json({ error: 'Failed to list files' })
  }
})

app.get('/api/files/*path', async (req, res) => {
  try {
    const filePath = path.join(VAULT_PATH, req.params.path + '.md')
    const content = await readFile(filePath, 'utf-8')
    res.json({ path: req.params.path, content })
  } catch (err) {
    res.status(404).json({ error: 'File not found' })
  }
})

app.listen(PORT, () => {
  console.log(`Jarvis Hub API server running on http://localhost:${PORT}`)
})
