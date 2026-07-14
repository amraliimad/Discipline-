import { useState, useEffect, useRef } from 'react'
import axios from 'axios'

const API = 'http://localhost:8000'

const CATEGORIES = [
  'University',
  'Quran Memorization',
  'English',
  'Time Management',
  'Math',
  'Practice',
  'Reading/Religious Study',
  'Self Study',
  'Freelance',
]

export default function FocusTracker() {
  const [hours, setHours]     = useState({})
  const [loading, setLoading] = useState(true)
  const timers                = useRef({})
  const today                 = new Date().toISOString().split('T')[0]

  useEffect(() => { load() }, [])

  async function load() {
    try {
      const r = await axios.get(`${API}/focus/today`)
      const m = {}
      r.data.forEach(e => { m[e.category] = e.hours })
      setHours(m)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  function setAndScheduleSave(cat, raw) {
    const val = Math.max(0, parseFloat(raw) || 0)
    setHours(p => ({ ...p, [cat]: val }))
    clearTimeout(timers.current[cat])
    timers.current[cat] = setTimeout(() => save(cat, val), 600)
  }

  async function save(cat, val) {
    try {
      await axios.post(`${API}/focus/log`, { date: today, category: cat, hours: val })
    } catch (e) {
      console.error(e)
    }
  }

  function bump(cat, delta) {
    const next = Math.max(0, Math.round(((hours[cat] || 0) + delta) * 2) / 2)
    setHours(p => ({ ...p, [cat]: next }))
    clearTimeout(timers.current[cat])
    save(cat, next)
  }

  if (loading) return <Skeleton />

  const total = Object.values(hours).reduce((s, h) => s + (h || 0), 0)
  const maxVal = Math.max(...Object.values(hours), 1)

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-zinc-400 text-xs tracking-widest uppercase">Focus Time</h2>
        <div>
          <span className="text-amber-400 font-bold text-lg">{total.toFixed(1)}</span>
          <span className="text-zinc-600 text-xs ml-1">hrs</span>
        </div>
      </div>

      <div className="space-y-2">
        {CATEGORIES.map(cat => {
          const val  = hours[cat] || 0
          const pct  = (val / maxVal) * 100

          return (
            <div
              key={cat}
              className="bg-zinc-900 border border-zinc-800 rounded overflow-hidden"
            >
              {/* progress bar bg */}
              <div
                className="absolute h-full bg-amber-400/5 transition-all pointer-events-none"
                style={{ width: `${pct}%` }}
              />

              <div className="relative flex items-center gap-2 px-3 py-2.5">
                {/* Category name */}
                <span className={`flex-1 text-sm truncate transition-colors ${val > 0 ? 'text-zinc-200' : 'text-zinc-500'}`}>
                  {cat}
                </span>

                {/* Controls */}
                <div className="flex items-center gap-1 shrink-0">
                  <Btn onClick={() => bump(cat, -0.5)}>−</Btn>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={val === 0 ? '' : val}
                    placeholder="0"
                    onChange={e => setAndScheduleSave(cat, e.target.value)}
                    className="w-12 bg-zinc-800 border border-zinc-700 rounded text-center text-sm text-zinc-200 py-1 focus:outline-none focus:border-amber-400 transition-colors"
                  />
                  <Btn onClick={() => bump(cat, 0.5)}>+</Btn>
                  <button
                    onClick={() => bump(cat, 1)}
                    className="text-xs text-zinc-700 hover:text-amber-400 transition-colors w-6 text-center"
                  >
                    +1
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Daily total card */}
      <div className="mt-6 p-4 bg-zinc-900 border border-amber-400/20 rounded flex items-center justify-between">
        <span className="text-zinc-500 text-xs uppercase tracking-widest">Total Today</span>
        <div>
          <span className="text-amber-400 text-2xl font-bold">{total.toFixed(1)}</span>
          <span className="text-zinc-600 text-xs ml-1">hours</span>
        </div>
      </div>

      {/* Per-category breakdown (non-zero) */}
      {total > 0 && (
        <div className="mt-4 space-y-1.5">
          {CATEGORIES.filter(c => (hours[c] || 0) > 0).map(cat => (
            <div key={cat} className="flex justify-between text-xs">
              <span className="text-zinc-500">{cat}</span>
              <span className="text-zinc-400">{hours[cat].toFixed(1)}h</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Btn({ onClick, children }) {
  return (
    <button
      onClick={onClick}
      className="w-7 h-7 rounded bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200 text-base transition-colors flex items-center justify-center"
    >
      {children}
    </button>
  )
}

function Skeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      {Array(9).fill(0).map((_, i) => (
        <div key={i} className="h-12 bg-zinc-900 border border-zinc-800 rounded" />
      ))}
    </div>
  )
}