import { useEffect, useState } from 'react'
import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend } from 'chart.js'
import { api } from '../api'
import StatCard from '../components/StatCard'
import HeatmapTable from '../components/HeatmapTable'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [heatmap, setHeatmap] = useState([])
  const [trend, setTrend] = useState([])

  useEffect(() => {
    api.get('/stats/dashboard').then((res) => setStats(res.data))
    api.get('/stats/heatmap').then((res) => setHeatmap(res.data))
    api.get('/stats/trend').then((res) => setTrend(res.data))
  }, [])

  const chartData = {
    labels: trend.map((item) => item.label),
    datasets: [{ label: 'Winrate cumulée', data: trend.map((item) => item.winrate) }]
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard joueur</h1>
        <p className="mt-1 text-slate-400">Vue rapide des performances compétitives Lorcana.</p>
      </div>

      {stats && (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          <StatCard label="Matches" value={stats.matches} />
          <StatCard label="Wins" value={stats.wins} />
          <StatCard label="Losses" value={stats.losses} />
          <StatCard label="Draws" value={stats.draws} />
          <StatCard label="Winrate" value={`${stats.winrate}%`} />
          <StatCard label="OTP" value={`${stats.otp_winrate}%`} />
          <StatCard label="OTD" value={`${stats.otd_winrate}%`} />
          <StatCard label="BO1" value={`${stats.bo1_winrate}%`} />
          <StatCard label="BO3" value={`${stats.bo3_winrate}%`} />
        </div>
      )}

      <div className="card">
        <h2 className="mb-4 text-xl font-semibold">Progression du winrate</h2>
        <Line data={chartData} />
      </div>

      <HeatmapTable rows={heatmap} />
    </div>
  )
}
