import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell,
  RadialBarChart, RadialBar,
} from 'recharts'

const API = 'http://localhost:8000'

const HABITS = [
  'Quran Ward', 'Quran Memorization', 'English',
  'Qiyam Al-Layl', 'Reading', 'Practice', 'Freelance', 'The Variable',
]

const CATEGORIES = [
  'University', 'Quran Memorization', 'English', 'Time Management',
  'Math', 'Practice', 'Reading/Religious Study', 'Self Study', 'Freelance',
]

const SHORT = {
  'Quran Ward': 'Q.Ward', 'Quran Memorization': 'Q.Mem',
  'English': 'Eng', 'Qiyam Al-Layl': 'Qiyam',
  'Reading': 'Read', 'Practice': 'Prac',
  'Freelance': 'Free', 'The Variable': 'Var',
}

const SHORT_F = {
  'University': 'Uni', 'Quran Memorization': 'Q.Mem',
  'English': 'Eng', 'Time Management': 'T.Mgmt',
  'Math': 'Math', 'Practice': 'Prac',
  'Reading/Religious Study': 'Read', 'Self Study': 'Self',
  'Freelance': 'Free',
}

const TooltipStyle = {
  contentStyle: { background: '#18181b', border: '1px solid #3f3f46', borderRadius: 4, fontSize: 11 },
  labelStyle:   { color: '#a1a1aa' },
  itemStyle:    { color: '#fbbf24' },
  cursor:       { fill: 'rgba(255,255,255,0.03)' },
}

function barColor(rate) {
  if (rate >= 80) return '#f59e0b'
  if (rate >= 50) return '#d97706'
  if (rate >= 20) return '#78716c'
  return '#3f3f46'
}

export default function Dashboard() {
  const [dash, setDash]       = useState(null)
  const [streaks, setStreaks]  = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    try {
      const [dr, sr] = await Promise.all([
        axios.get(`${API}/dashboard/weekly`),
        axios.get(`${API}/habits/stats`),
      ])
      setDash(dr.data)
      setStreaks(sr.data.streaks)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Skeleton />
  if (!dash)   return <Empty />

  const avgCompletion = Math.round(
    Object.values(dash.habits).reduce((s, h) => s + h.rate, 0) /
    Math.max(Object.values(dash.habits).length, 1)
  )

  const habitChart = HABITS.map(n => ({
    name: SHORT[n] || n,
    rate: dash.habits[n]?.rate || 0,
    full: n,
  }))

  const focusChart = CATEGORIES
    .map(c => ({ name: SHORT_F[c] || c, hours: dash.focus[c] || 0, full: c }))
    .filter(e => e.hours > 0)
    .sort((a, b) => b.hours - a.hours)

  const varName = localStorage.getItem('variable_habit_name') || 'The Variable'

  return (
    <div className="space-y-8">
      {/* ── KPI row ───────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3">
        <KPI label="Focus Hours" value={`${dash.total_focus_hours}h`} sub="this week" />
        <KPI label="Habit Avg" value={`${avgCompletion}%`} sub="completion" />
      </div>

      {/* ── Habit completion chart ─────────────────────── */}
      <Section title="Habit Completion — This Week">
        <ResponsiveContainer width="100%" height={170}>
          <BarChart data={habitChart} barSize={18} margin={{ top: 4, right: 0, bottom: 0, left: -20 }}>
            <XAxis
              dataKey="name"
              tick={{ fill: '#52525b', fontSize: 9 }}
              axisLine={false} tickLine={false}
            />
            <YAxis
              domain={[0, 100]} unit="%"
              tick={{ fill: '#52525b', fontSize: 9 }}
              axisLine={false} tickLine={false}
            />
            <Tooltip
              {...TooltipStyle}
              formatter={(v, _, p) => [`${v}%`, p.payload.full]}
            />
            <Bar dataKey="rate" radius={[2, 2, 0, 0]}>
              {habitChart.map((e, i) => (
                <Cell key={i} fill={barColor(e.rate)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Section>

      {/* ── Focus hours chart ──────────────────────────── */}
      {focusChart.length > 0 && (
        <Section title="Focus Hours — This Week">
          <ResponsiveContainer width="100%" height={focusChart.length * 28 + 20}>
            <BarChart
              data={focusChart}
              layout="vertical"
              barSize={12}
              margin={{ top: 0, right: 30, bottom: 0, left: 0 }}
            >
              <XAxis
                type="number"
                tick={{ fill: '#52525b', fontSize: 9 }}
                axisLine={false} tickLine={false}
              />
              <YAxis
                type="category" dataKey="name" width={54}
                tick={{ fill: '#71717a', fontSize: 10 }}
                axisLine={false} tickLine={false}
              />
              <Tooltip
                {...TooltipStyle}
                formatter={(v, _, p) => [`${v}h`, p.payload.full]}
              />
              <Bar dataKey="hours" fill="#f59e0b" radius={[0, 2, 2, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>
      )}

      {/* ── Streaks grid ───────────────────────────────── */}
      {streaks && (
        <Section title="Streaks">
          <div className="grid grid-cols-2 gap-2">
            {HABITS.map(name => {
              const s = streaks[name]
              const label = name === 'The Variable' ? varName : name
              if (!s) return null
              return (
                <div
                  key={name}
                  className={`rounded border p-3 transition-colors ${
                    s.current > 0
                      ? 'bg-amber-400/5 border-amber-400/20'
                      : 'bg-zinc-900 border-zinc-800'
                  }`}
                >
                  <p className="text-zinc-500 text-xs truncate mb-1">{label}</p>
                  <div className="flex items-baseline gap-1.5">
                    <span className={`font-bold text-lg ${s.current > 0 ? 'text-amber-400' : 'text-zinc-600'}`}>
                      {s.current}
                    </span>
                    <span className="text-zinc-700 text-xs">/ {s.max} max</span>
                  </div>
                </div>
              )
            })}
          </div>
        </Section>
      )}

      {/* ── Raw habit table ────────────────────────────── */}
      <Section title="Week Detail">
        <div className="space-y-1">
          {HABITS.map(name => {
            const h = dash.habits[name]
            const label = name === 'The Variable' ? varName : name
            if (!h) return null
            return (
              <div key={name} className="flex items-center gap-3 py-1">
                <span className="flex-1 text-xs text-zinc-500 truncate">{label}</span>
                <span className="text-xs text-zinc-600">{h.done}/{h.total}</span>
                <div className="w-16 h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${h.rate}%`, backgroundColor: barColor(h.rate) }}
                  />
                </div>
                <span className="text-xs text-zinc-500 w-7 text-right">{h.rate}%</span>
              </div>
            )
          })}
        </div>
      </Section>
    </div>
  )
}

function KPI({ label, value, sub }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded p-4">
      <p className="text-zinc-600 text-xs mb-1 uppercase tracking-wider">{label}</p>
      <p className="text-amber-400 text-2xl font-bold leading-none">{value}</p>
      <p className="text-zinc-600 text-xs mt-1">{sub}</p>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div>
      <p className="text-zinc-600 text-xs tracking-widest uppercase mb-3">{title}</p>
      {children}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-2 gap-3">
        <div className="h-20 bg-zinc-900 border border-zinc-800 rounded" />
        <div className="h-20 bg-zinc-900 border border-zinc-800 rounded" />
      </div>
      <div className="h-48 bg-zinc-900 border border-zinc-800 rounded" />
      <div className="h-40 bg-zinc-900 border border-zinc-800 rounded" />
    </div>
  )
}

function Empty() {
  return (
    <div className="text-center py-16">
      <p className="text-zinc-600 text-sm">No data yet.</p>
      <p className="text-zinc-700 text-xs mt-1">Start logging habits and focus time.</p>
    </div>
  )
}