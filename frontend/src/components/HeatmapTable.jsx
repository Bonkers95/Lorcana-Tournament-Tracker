export default function HeatmapTable({ rows }) {
  const bgClass = (value) => {
    if (value >= 60) return 'bg-emerald-600/40'
    if (value >= 50) return 'bg-sky-600/30'
    if (value >= 40) return 'bg-amber-600/30'
    return 'bg-rose-600/35'
  }

  return (
    <div className="card overflow-x-auto">
      <h2 className="mb-4 text-xl font-semibold">Heatmap Matchups</h2>
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-slate-800 text-left text-slate-400">
            <th className="pb-2 pr-4">Archétype</th>
            <th className="pb-2 pr-4">Games</th>
            <th className="pb-2 pr-4">Wins</th>
            <th className="pb-2 pr-4">Winrate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.archetype} className="border-b border-slate-900">
              <td className="py-3 pr-4">{row.archetype}</td>
              <td className="py-3 pr-4">{row.games}</td>
              <td className="py-3 pr-4">{row.wins}</td>
              <td className={`rounded-lg px-3 py-2 ${bgClass(row.winrate)}`}>{row.winrate}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
