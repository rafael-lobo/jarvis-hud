import { useState, useEffect } from 'react'

interface SystemResourcesData {
  cpu: { usage: number; cores: number }
  memory: { used: number; total: number; percentage: number }
  disk: { used: number; total: number; percentage: number }
  timestamp: number
}

function getColor(percentage: number): string {
  if (percentage < 70) return '#00e676'
  if (percentage < 85) return '#ffab00'
  return '#ff1744'
}

function formatBytes(bytes: number): string {
  const gb = bytes / (1024 ** 3)
  return `${gb.toFixed(1)} GB`
}

export function SystemResources() {
  const [data, setData] = useState<SystemResourcesData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchResources = async () => {
      try {
        const res = await fetch('/api/system/resources')
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        setData(json)
        setError(null)
      } catch (err) {
        setError(String(err))
      }
    }

    fetchResources()
    const interval = setInterval(fetchResources, 5000)
    return () => clearInterval(interval)
  }, [])

  if (!data) {
    return (
      <div className="flex items-center justify-center py-4 text-[#5a5a8a] text-[10px]">
        Loading system resources...
      </div>
    )
  }

  const cpuColor = getColor(data.cpu.usage)
  const ramColor = getColor(data.memory.percentage)
  const diskColor = getColor(data.disk.percentage)

  return (
    <div className="w-full px-4 py-3 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] tracking-[0.25em] text-[#5a5a8a]">SYSTEM RESOURCES</span>
        <span className="text-[9px] text-[#5a5a8a]">
          Updated {new Date(data.timestamp).toLocaleTimeString('en-US', { hour12: false })}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* CPU */}
        <div className="flex flex-col items-center">
          <div className="relative w-20 h-20">
            <svg width="80" height="80" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke="#1a1a4e"
                strokeWidth="6"
              />
              <circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke={cpuColor}
                strokeWidth="6"
                strokeDasharray={`${(data.cpu.usage / 100) * 201} 201`}
                strokeDashoffset="50"
                strokeLinecap="round"
                style={{ transform: 'rotate(-90deg)', transformOrigin: '40px 40px' }}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xl font-bold font-mono" style={{ color: cpuColor }}>
                {data.cpu.usage}%
              </span>
            </div>
          </div>
          <div className="mt-2 text-center">
            <p className="text-[10px] tracking-[0.15em] text-[#00e5ff] font-mono">CPU</p>
            <p className="text-[9px] text-[#5a5a8a] font-mono">{data.cpu.cores} cores</p>
          </div>
          <div className="w-full h-1.5 bg-[#1a1a4e] rounded mt-2 overflow-hidden">
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${data.cpu.usage}%`, backgroundColor: cpuColor }}
            />
          </div>
        </div>

        {/* RAM */}
        <div className="flex flex-col items-center">
          <div className="relative w-20 h-20">
            <svg width="80" height="80" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke="#1a1a4e"
                strokeWidth="6"
              />
              <circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke={ramColor}
                strokeWidth="6"
                strokeDasharray={`${(data.memory.percentage / 100) * 201} 201`}
                strokeDashoffset="50"
                strokeLinecap="round"
                style={{ transform: 'rotate(-90deg)', transformOrigin: '40px 40px' }}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xl font-bold font-mono" style={{ color: ramColor }}>
                {data.memory.percentage}%
              </span>
            </div>
          </div>
          <div className="mt-2 text-center">
            <p className="text-[10px] tracking-[0.15em] text-[#00e5ff] font-mono">RAM</p>
            <p className="text-[9px] text-[#5a5a8a] font-mono">
              {formatBytes(data.memory.used)} / {formatBytes(data.memory.total)}
            </p>
          </div>
          <div className="w-full h-1.5 bg-[#1a1a4e] rounded mt-2 overflow-hidden">
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${data.memory.percentage}%`, backgroundColor: ramColor }}
            />
          </div>
        </div>

        {/* Disk */}
        <div className="flex flex-col items-center">
          <div className="relative w-20 h-20">
            <svg width="80" height="80" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke="#1a1a4e"
                strokeWidth="6"
              />
              <circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke={diskColor}
                strokeWidth="6"
                strokeDasharray={`${(data.disk.percentage / 100) * 201} 201`}
                strokeDashoffset="50"
                strokeLinecap="round"
                style={{ transform: 'rotate(-90deg)', transformOrigin: '40px 40px' }}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xl font-bold font-mono" style={{ color: diskColor }}>
                {data.disk.percentage}%
              </span>
            </div>
          </div>
          <div className="mt-2 text-center">
            <p className="text-[10px] tracking-[0.15em] text-[#00e5ff] font-mono">DISK</p>
            <p className="text-[9px] text-[#5a5a8a] font-mono">
              {formatBytes(data.disk.used)} / {formatBytes(data.disk.total)}
            </p>
          </div>
          <div className="w-full h-1.5 bg-[#1a1a4e] rounded mt-2 overflow-hidden">
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${data.disk.percentage}%`, backgroundColor: diskColor }}
            />
          </div>
        </div>
      </div>

      {error && (
        <p className="text-[9px] text-[#ff1744] text-center">Error: {error}</p>
      )}
    </div>
  )
}