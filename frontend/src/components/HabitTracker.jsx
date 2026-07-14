import { useState, useEffect } from 'react'
import axios from 'axios'

const API = 'http://localhost:8000'

const HABITS = [
  { key: 'Quran Ward',         label: 'Quran Ward',         sub: 'ورد قران'    },
  { key: 'Quran Memorization', label: 'Quran Memorization', sub: 'حفظ قران'    },
  { key: 'English',            label: 'English'                                },
  { key: 'Qiyam Al-Layl',      label: 'Qiyam Al-Layl',      sub: 'قيام الليل' },
  { key: 'Reading',            label: 'Reading'                                },
  { key: 'Practice',           label: 'Practice'                               },
  { key: 'Freelance',          label: 'Freelance'                              },
  { key: 'The Variable',       label: 'The Variable',        sub: 'المتغير', editable: true },
]

function CheckIcon() {
  return (
    <svg className="w-3 h-3 text-zinc-950" viewBox="0 0 12 12" fill="none">
      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function HabitTracker() {
  const [done, setDone]         = useState({})
  const [stats, setStats]       = useState(null)
  const [loading, setLoading]   = useState(true)
  const [pending, setPending]   = useState({})
  const [varName, setVarName]   = useState(
    () => localStorage.getItem('variable_habit_name') || 'The Variable'
  )
  const [editingVar, setEditingVar] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    try {
      const [todayRes, statsRes] = await Promise.all([
        axios.get(`${API}/habits/today`),
        axios.get(`${API}/habits/stats`),
      ])
      const map = {}
      todayRes.data.forEach(h => { map[h.habit_name] = h.done ?? false })
      setDone(map)
      setStats(statsRes.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function toggle(key) {
    const today = new Date().toISOString().split('T')[0]
    const next  = !done[key]
    setDone(p => ({ ...p, [key]: next }))
    setPending(p => ({ ...p, [key]: true }))
    try {
      await axios.post(`${API}/habits/log`, { date: today, habit_name: key, done: next })
      const r = await axios.get(`${API}/habits/stats`)
      setStats(r.data)
    } catch {
      setDone(p => ({ ...p, [key]: !next }))
    } finally {
      setPending(p => ({ ...p, [key]: false }))
    }
  }

  function saveVarName(name) {
    const trimmed = name.trim() || 'The Variable'
    setVarName(trimmed)
    localStorage.setItem('variable_habit_name', trimmed)
    setEditingVar(false)
  }

  if (loading) return <Skeleton />

  const completed = Object.values(done).filter(Boolean).length

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-zinc-400 text-xs tracking-widest uppercase">Check-in</h2>
        <span className="text-amber-400 font-bold text-sm">
          {completed}<span className="text-zinc-600">/{HABITS.length}</span>
        </span>
      </div>

      <div className="space-y-2">
        {HABITS.map(({ key, label, sub, editable }) => {
          const isDone   = !!done[key]
          const streak   = stats?.streaks?.[key]
          const dispLabel = editable ? varName : label

          return (
            <div key={key} className={`flex items-center gap-3 rounded border transition-all ${
              isDone
                ? 'bg-amber-400/8 border-amber-400/30'
                : 'bg-zinc-900 border-zinc-800'
            }`}>
              <button
                onClick={() => toggle(key)}
                disabled={pending[key]}
                className="flex-1 flex items-center gap-3 p-4 text-left"
              >
                {/* Checkbox */}
                <span className={`shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                  isDone ? 'bg-amber-400 border-amber-400' : 'border-zinc-600'
                }`}>
                  {isDone && <CheckIcon />}
                </span>

                {/* Label */}
                <span className="flex-1 min-w-0">
                  <span className={`text-sm font-medium block ${isDone ? 'text-amber-300' : 'text-zinc-300'}`}>
                    {dispLabel}
                  </span>
                  {sub && !editable && (
                    <span className="text-zinc-600 text-xs">{sub}</span>
                  )}
                </span>

                {/* Streak */}
                {streak && (
                  <span className="text-right text-xs shrink-0">
                    <span className={isDone ? 'text-amber-400' : 'text-zinc-400'}>
                      {streak.current}
                    </span>
                    <span className="text-zinc-700"> / {streak.max}</span>
                  </span>
                )}
              </button>

              {/* Variable edit button */}
              {editable && (
                <button
                  onClick={() => setEditingVar(true)}
                  className="pr-4 text-zinc-700 hover:text-zinc-400 transition-colors text-xs"
                  title="Rename"
                >
                  ✎
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Rename modal */}
      {editingVar && (
        <div className="fixed inset-0 bg-zinc-950/80 flex items-center justify-center z-50 px-6">
          <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-5 w-full max-w-xs">
            <p className="text-zinc-400 text-xs uppercase tracking-widest mb-3">Rename variable habit</p>
            <input
              autoFocus
              defaultValue={varName}
              onKeyDown={e => e.key === 'Enter' && saveVarName(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-amber-400"
              placeholder="e.g. Cold shower"
            />
            <div className="flex gap-2 mt-3">
              <button
                onClick={e => saveVarName(e.target.closest('.fixed').querySelector('input').value)}
                className="flex-1 bg-amber-400 text-zinc-950 text-xs font-bold py-2 rounded hover:bg-amber-300 transition-colors"
              >
                Save
              </button>
              <button
                onClick={() => setEditingVar(false)}
                className="flex-1 bg-zinc-800 text-zinc-400 text-xs py-2 rounded hover:bg-zinc-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Weekly mini-bars */}
      {stats?.weekly && (
        <div className="mt-8 pt-6 border-t border-zinc-800/60">
          <p className="text-zinc-600 text-xs tracking-widest uppercase mb-3">This Week</p>
          <div className="space-y-2.5">
            {HABITS.map(({ key, editable }) => {
              const w = stats.weekly[key]
              const name = editable ? varName : key
              if (!w) return null
              return (
                <div key={key} className="flex items-center gap-3">
                  <span className="w-32 text-xs text-zinc-500 truncate">{name}</span>
                  <div className="flex-1 h-1 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${w.rate}%`,
                        backgroundColor: w.rate >= 70 ? '#f59e0b' : w.rate >= 40 ? '#78716c' : '#3f3f46',
                      }}
                    />
                  </div>
                  <span className="text-xs text-zinc-600 w-7 text-right">{w.rate}%</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      {Array(8).fill(0).map((_, i) => (
        <div key={i} className="h-14 bg-zinc-900 border border-zinc-800 rounded" />
      ))}
    </div>
  )
}