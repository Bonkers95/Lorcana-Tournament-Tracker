import { NavLink, Route, Routes } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Decks from './pages/Decks'
import Tournaments from './pages/Tournaments'
import Rounds from './pages/Rounds'

const nav = [
  ['/', 'Dashboard'],
  ['/tournaments', 'Tournois'],
  ['/rounds', 'Rounds'],
  ['/decks', 'Decks']
]

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[250px_1fr]">
        <aside className="border-r border-slate-900 p-6">
          <div className="mb-8">
            <div className="text-sm uppercase tracking-[0.3em] text-violet-400">Lorcana</div>
            <div className="text-2xl font-bold">Tracker</div>
            <p className="mt-2 text-sm text-slate-400">Single-user • self-host • Docker</p>
          </div>
          <nav className="space-y-2">
            {nav.map(([href, label]) => (
              <NavLink
                key={href}
                to={href}
                end={href === '/'}
                className={({ isActive }) => `block rounded-xl px-4 py-3 text-sm ${isActive ? 'bg-violet-600 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="p-6 lg:p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tournaments" element={<Tournaments />} />
            <Route path="/rounds" element={<Rounds />} />
            <Route path="/decks" element={<Decks />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
