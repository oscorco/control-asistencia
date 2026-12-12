import { useEffect, useState } from 'react'
import { Users, UserCheck, UserX, Clock, Building2, ChevronRight, Calendar } from 'lucide-react'
import { Link } from 'react-router-dom'
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import { api } from '@/services/api'
import { useAppStore } from '@/context/store'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Table } from '@/components/ui/Table'
import { cn } from '@/utils/cn'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts'

const COLORS = ['#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4']

export function DashboardPage() {
  const { currentSite } = useAppStore()
  const [stats, setStats] = useState<any>(null)
  const [recentVisitors, setRecentVisitors] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'))
  const [dateTo, setDateTo] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [showRange, setShowRange] = useState(false)

  const applyRange = (from: string, to: string) => { setDateFrom(from); setDateTo(to); setShowRange(false) }
  const rangePresets = [
    { label: 'Hoy', from: format(new Date(), 'yyyy-MM-dd'), to: format(new Date(), 'yyyy-MM-dd') },
    { label: 'Esta semana', from: format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'), to: format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd') },
    { label: 'Últimos 7 días', from: format(subDays(new Date(), 7), 'yyyy-MM-dd'), to: format(new Date(), 'yyyy-MM-dd') },
    { label: 'Últimos 30 días', from: format(subDays(new Date(), 30), 'yyyy-MM-dd'), to: format(new Date(), 'yyyy-MM-dd') },
    { label: 'Este mes', from: format(startOfMonth(new Date()), 'yyyy-MM-dd'), to: format(endOfMonth(new Date()), 'yyyy-MM-dd') },
  ]

  const handleCheckOut = async (visitorId: string) => {
    if (!currentSite) return
    const res = await api.checkOutVisitor(visitorId, currentSite.id)
    if (res.success) { toast.success('Salida registrada'); loadRecentVisitors(); loadStats() }
    else toast.error(res.error?.message || 'Error al registrar salida')
  }

  useEffect(() => {
    if (currentSite) {
      loadStats()
      loadRecentVisitors()
    }
  }, [currentSite, dateFrom, dateTo])

  const loadStats = async () => {
    if (!currentSite) return
    setLoading(true)
    try {
      const res = await api.getVisitorStats(currentSite.id, dateFrom, dateTo)
      if (res.success && res.data) {
        setStats(res.data)
      }
    } catch (error) {
      console.error('Error loading stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadRecentVisitors = async () => {
    if (!currentSite) return
    try {
      const res = await api.getVisitors(currentSite.id, 1, 10)
      if (res.success && res.data) {
        setRecentVisitors(res.data.data)
      }
    } catch (error) {
      console.error('Error loading visitors:', error)
    }
  }

  const statCards = stats ? [
    { title: 'Total Visitantes', value: stats.totalVisitors, icon: Users, color: 'bg-primary-500', trend: '+12%', trendUp: true },
    { title: 'Dentro Ahora', value: stats.checkedIn, icon: UserCheck, color: 'bg-success-500', trend: 'En tiempo real', trendUp: true },
    { title: 'Salidas Hoy', value: stats.checkedOut, icon: UserX, color: 'bg-warning-500', trend: 'Completadas', trendUp: false },
    { title: 'Tiempo Promedio', value: `${stats.avgVisitDurationMinutes} min`, icon: Clock, color: 'bg-purple-500', trend: stats.avgVisitDurationMinutes > 60 ? 'Alto' : 'Normal', trendUp: stats.avgVisitDurationMinutes <= 60 },
  ] : []

  const purposeData = stats?.visitorsByPurpose?.map((item: any, index: number) => ({
    ...item,
    color: COLORS[index % COLORS.length],
  })) || []

  const dailyData = stats?.visitorsByDay?.map((item: any) => ({
    date: format(new Date(item.date), 'EEE', { locale: es }),
    count: item.count,
  })) || []

  const hostData = stats?.visitorsByHost?.slice(0, 5).map((item: any) => ({
    name: item.hostName.split(' ')[0],
    count: item.count,
  })) || []

  const statusCounts = [
    { name: 'Dentro', value: stats?.checkedIn || 0, color: '#10B981' },
    { name: 'Salieron', value: stats?.checkedOut || 0, color: '#F59E0B' },
    { name: 'Pre-registrados', value: stats?.preRegistered || 0, color: '#0EA5E9' },
  ].filter(item => item.value > 0)

  if (!currentSite) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <Building2 className="w-16 h-16 text-surface-300 mb-4" aria-hidden="true" />
        <h2 className="text-2xl font-bold text-surface-900 mb-2">Seleccione una sede</h2>
        <p className="text-surface-500">Use el menú lateral para elegir la sede a gestionar</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Dashboard</h1>
          <p className="text-surface-500 mt-1">Vista general de la sede: {currentSite.name}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Button variant="secondary" onClick={() => setShowRange(v => !v)}>
              <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
              {format(new Date(dateFrom), 'dd MMM', { locale: es })} - {format(new Date(dateTo), 'dd MMM', { locale: es })}
              <ChevronRight className={cn('w-4 h-4 ml-1 transition-transform', showRange && 'rotate-90')} aria-hidden="true" />
            </Button>
            {showRange && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setShowRange(false)} aria-hidden="true" />
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-lg shadow-lg border border-surface-200 py-1 z-30">
                  {rangePresets.map(p => (
                    <button key={p.label} onClick={() => applyRange(p.from, p.to)} className="w-full px-4 py-2 text-left text-sm text-surface-700 hover:bg-surface-50">{p.label}</button>
                  ))}
                </div>
              </>
            )}
          </div>
          <Link to="/admin/visitors">
            <Button variant="primary">Ver todos los visitantes</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-surface-500 mb-1">{stat.title}</p>
                  <p className="text-3xl font-bold text-surface-900">{loading ? '...' : stat.value}</p>
                  <p className={cn('text-sm mt-1', stat.trendUp ? 'text-success-600' : 'text-warning-600')}>
                    {stat.trend}
                  </p>
                </div>
                <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', stat.color)}>
                  <stat.icon className="w-6 h-6 text-white" aria-hidden="true" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2" padding="lg">
          <CardHeader>
            <CardTitle>Visitantes por Día</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData}>
                  <defs>
                    <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(1)}k` : v} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    labelStyle={{ color: '#0F172A', fontWeight: 600 }}
                    formatter={(value: number) => [`${value} visitantes`, 'Visitas']}
                  />
                  <Area type="monotone" dataKey="count" stroke="#0EA5E9" strokeWidth={2} fillOpacity={1} fill="url(#colorVisitors)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card padding="lg">
          <CardHeader>
            <CardTitle>Estado Actual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusCounts}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {statusCounts.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px' }}
                    formatter={(value: number) => [`${value} visitantes`, '']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card padding="lg">
          <CardHeader>
            <CardTitle>Motivos de Visita</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={purposeData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis dataKey="purpose" type="category" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} width={120} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px' }}
                    formatter={(value: number) => [`${value} visitas`, '']}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {purposeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card padding="lg">
          <CardHeader>
            <CardTitle>Top Anfitriones</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {hostData.length > 0 ? (
                hostData.map((host, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium', index === 0 ? 'bg-warning-100 text-warning-600' : 'bg-primary-100 text-primary-600')}>
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-surface-900">{host.name}</p>
                        <p className="text-sm text-surface-500">{host.count} visitantes</p>
                      </div>
                    </div>
                    <div className="w-24 h-4 bg-primary-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 rounded-full transition-all"
                        style={{ width: `${(host.count / Math.max(...hostData.map(h => h.count))) * 100}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-surface-500 py-8">No hay datos disponibles</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card padding="lg">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <CardTitle>Visitantes Recientes</CardTitle>
          <Link to="/admin/visitors">
            <Button variant="ghost" size="sm">Ver todos <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" /></Button>
          </Link>
        </CardHeader>
        <CardContent>
          <Table
            columns={[
              { key: 'visitor', header: 'Visitante', render: (row: any) => (
                <div>
                  <p className="font-medium text-surface-900">{row.firstName} {row.lastName}</p>
                  <p className="text-sm text-surface-500">{row.company || 'Sin empresa'}</p>
                </div>
              )},
              { key: 'host', header: 'Anfitrión', render: (row: any) => <p className="text-sm text-surface-600">{row.hostName}</p> },
              { key: 'purpose', header: 'Motivo', render: (row: any) => <p className="text-sm text-surface-600 max-w-xs truncate">{row.purpose}</p> },
              { key: 'status', header: 'Estado', render: (row: any) => (
                <Badge variant={row.status === 'checked_in' ? 'success' : row.status === 'checked_out' ? 'gray' : row.status === 'pre_registered' ? 'primary' : 'warning'} dot>
                  {row.status === 'checked_in' ? 'Dentro' : row.status === 'checked_out' ? 'Salió' : row.status === 'pre_registered' ? 'Pre-reg' : 'Expirado'}
                </Badge>
              )},
              { key: 'checkIn', header: 'Entrada', render: (row: any) => <p className="text-sm text-surface-600">{row.checkInAt ? format(new Date(row.checkInAt), 'HH:mm') : '-'}</p> },
              { key: 'checkOut', header: 'Salida', render: (row: any) => <p className="text-sm text-surface-600">{row.checkOutAt ? format(new Date(row.checkOutAt), 'HH:mm') : '-'}</p> },
              { key: 'actions', header: '', render: (row: any) => (
                <div className="flex items-center gap-2">
                  {row.status === 'checked_in' && (
                    <Button variant="ghost" size="sm" onClick={() => handleCheckOut(row.id)} aria-label={`Registrar salida de ${row.firstName} ${row.lastName}`}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                    </Button>
                  )}
                </div>
              )},
            ]}
            data={recentVisitors}
            keyExtractor={(row: any) => row.id}
            emptyMessage="No hay visitantes recientes"
            loading={loading}
          />
        </CardContent>
      </Card>
    </div>
  )
}