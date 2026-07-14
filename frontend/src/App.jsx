import { useState } from 'react'
import HabitTracker from './components/HabitTracker'
import FocusTracker from './components/FocusTracker'
import Dashboard from './components/Dashboard'

const TABS = [
  { id: 'habits',    label: 'Habits'    },
  { id: 'focus',     label: 'Focus'     },
  { id: 'dashboard', label: 'Dashboard' },
]

function todayLabel() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  })
}

export default function App() {
  const [tab, setTab] = useState('habits')

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-mono">
      {/* ── Header ─────────────────────────────────────── */}
      <header className="sticky top-0 z-10 bg-zinc-950 border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
        <span className="text-amber-400 font-bold tracking-[0.2em] text-sm">
          LIFE<span className="text-zinc-500">OS</span>
        </span>
        <span className="text-zinc-600 text-xs">{todayLabel()}</span>
      </header>

      {/* ── Tabs ───────────────────────────────────────── */}
      <nav className="flex border-b border-zinc-800">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 py-3 text-xs tracking-widest uppercase transition-colors ${
              tab === id
                ? 'text-amber-400 border-b-2 border-amber-400 -mb-px'
                : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* ── Content ────────────────────────────────────── */}
      <main className="max-w-xl mx-auto px-4 py-6 pb-16">
        {tab === 'habits'    && <HabitTracker />}
        {tab === 'focus'     && <FocusTracker />}
        {tab === 'dashboard' && <Dashboard />}
      </main>
    </div>
  )
}