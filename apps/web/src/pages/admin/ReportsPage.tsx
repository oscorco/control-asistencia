import { useEffect, useState } from 'react'
import { Calendar, Download, BarChart3, Users, Clock, Building2, ChevronRight } from 'lucide-react'
import { format, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from 'date-fns'
import { es } from 'date-fns/locale'
import { api, formatDateTime } from '@/services/api'
import { useAppStore } from '@/context/store'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Table, Pagination } from '@/components/ui/Table'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts'

const REPORT_TYPES = [
  { value: 'daily', label: 'Diario' },
  { value: 'weekly', label: 'Semanal' },
  { value: 'monthly', label: 'Mensual' },
  { value: 'custom', label: 'Personalizado' },
]
const EXPORT_FORMATS = [ { value: 'csv', label: 'CSV' }, { value: 'pdf', label: 'PDF' } ]
const PAGE_SIZES = [{value:'10',label:'10'},{value:'20',label:'20'},{value:'50',label:'50'}]
const STATUS_LABELS:Record<string,string> = {checked_in:'Dentro',checked_out:'Salió',pre_registered:'Pre-registrado',expired:'Expirado',cancelled:'Cancelado',denied:'Denegado'}

export function ReportsPage() {
  const { currentSite } = useAppStore()
  const [reportType, setReportType] = useState<'daily'|'weekly'|'monthly'|'custom'>('monthly')
  const [dateFrom, setDateFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'))
  const [dateTo, setDateTo] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [stats, setStats] = useState<any>(null)
  const [detailedData, setDetailedData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [exportFormat, setExportFormat] = useState<'csv'|'pdf'>('csv')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)

  useEffect(() => { const now = new Date(); switch(reportType){case 'daily':setDateFrom(format(now,'yyyy-MM-dd'));setDateTo(format(now,'yyyy-MM-dd'));break;case 'weekly':setDateFrom(format(startOfWeek(now),'yyyy-MM-dd'));setDateTo(format(endOfWeek(now),'yyyy-MM-dd'));break;case 'monthly':setDateFrom(format(startOfMonth(now),'yyyy-MM-dd'));setDateTo(format(endOfMonth(now),'yyyy-MM-dd'));break;} if(reportType!=='custom' && currentSite) loadReport() },[reportType,currentSite])
  useEffect(() => { if(currentSite && (reportType==='custom' || stats)) loadReport() },[dateFrom,dateTo,currentSite])

  const loadReport = async () => {
    if(!currentSite) return
    setLoading(true)
    try {
      const [statsRes, visitorsRes] = await Promise.all([api.getVisitorStats(currentSite.id, dateFrom, dateTo), api.getVisitors(currentSite.id, page, pageSize, {dateFrom, dateTo})])
      if(statsRes.success && statsRes.data) setStats(statsRes.data)
      if(visitorsRes.success && visitorsRes.data) { setDetailedData(visitorsRes.data.data); setTotalItems(visitorsRes.data.total); setTotalPages(visitorsRes.data.totalPages) }
    } catch(error) { toast.error('Error al generar reporte') }
    finally { setLoading(false) }
  }

  const handleExport = async () => {
    if(!currentSite) return
    try { const res = await api.getVisitors(currentSite.id, 1, 10000, {dateFrom, dateTo}); if(res.success && res.data){ if(exportFormat==='csv'){ const csv=[['Fecha','Visitante','Documento','Empresa','Anfitrión','Motivo','Estado','Entrada','Salida','Duración'],...res.data.data.map((v:any)=>[formatDateTime(v.createdAt),`${v.firstName} ${v.lastName}`,`${v.documentType} ${v.documentNumber}`,v.company||'',v.hostName,v.purpose,STATUS_LABELS[v.status]||v.status,v.checkInAt?formatDateTime(v.checkInAt):'',v.checkOutAt?formatDateTime(v.checkOutAt):'',v.checkInAt&&v.checkOutAt?Math.round((new Date(v.checkOutAt).getTime()-new Date(v.checkInAt).getTime())/60000):''])].map(r=>r.map(c=>`"${c}"`).join(',')).join('\n'); const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}); const link=document.createElement('a'); link.href=URL.createObjectURL(blob); link.download=`reporte-${currentSite.name}-${dateFrom}-${dateTo}.csv`; link.click(); } else { toast.info('PDF próximamente') } toast.success('Exportado') } } catch(error){ toast.error('Error al exportar') }
  }

  const chartColors = ['#0EA5E9','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#06B6D4']
  const purposeChartData = stats?.visitorsByPurpose?.map((item:any,i:number)=>({...item,color:chartColors[i%chartColors.length]}))||[]
  const dailyChartData = stats?.visitorsByDay?.map((item:any)=>({date:format(new Date(item.date),'dd/MM',{locale:es}),count:item.count}))||[]
  const hostChartData = stats?.visitorsByHost?.slice(0,8).map((item:any)=>({name:item.hostName.split(' ')[0],count:item.count}))||[]
  const statusChartData = [{name:'Dentro',value:stats?.checkedIn||0,color:'#10B981'},{name:'Salieron',value:stats?.checkedOut||0,color:'#F59E0B'},{name:'Pre-reg',value:stats?.preRegistered||0,color:'#0EA5E9'}].filter(i=>i.value>0)

  if(!currentSite) return <div className="flex flex-col items-center justify-center h-64 text-center"><h2 className="text-2xl font-bold text-surface-900 mb-2">Seleccione una sede</h2><p className="text-surface-500">Use el menú lateral</p></div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-surface-900">Reportes y Analíticas</h1><p className="text-surface-500 mt-1">Analice el flujo de visitantes y genere reportes de cumplimiento</p></div>
        <div className="flex items-center gap-3">
          <Select value={exportFormat} onChange={(v) => setExportFormat(v as 'csv'|'pdf')} options={EXPORT_FORMATS} className="w-auto" />
          <Button variant="primary" onClick={handleExport} disabled={loading}><Download className="w-4 h-4 mr-2" aria-hidden="true" />Exportar</Button>
        </div>
      </div>

      <Card padding="lg">
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <Select value={reportType} onChange={(v) => setReportType(v as 'daily'|'weekly'|'monthly'|'custom')} options={REPORT_TYPES} className="w-auto" />
          <div className="flex items-center gap-2"><label className="text-sm font-medium text-surface-700">Desde:</label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="w-auto" disabled={reportType!=='custom'} /></div>
          <div className="flex items-center gap-2"><label className="text-sm font-medium text-surface-700">Hasta:</label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="w-auto" disabled={reportType!=='custom'} /></div>
          <Button variant="secondary" onClick={loadReport} disabled={loading||reportType!=='custom'}><Calendar className="w-4 h-4 mr-2" aria-hidden="true" />Filtrar</Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard title="Total Visitantes" value={stats?.totalVisitors||0} icon={Users} color="bg-primary-500" />
          <StatCard title="Actualmente Dentro" value={stats?.checkedIn||0} icon={Building2} color="bg-success-500" />
          <StatCard title="Salidas Completadas" value={stats?.checkedOut||0} icon={Clock} color="bg-warning-500" />
          <StatCard title="Tiempo Promedio" value={`${stats?.avgVisitDurationMinutes||0} min`} icon={Clock} color="bg-purple-500" />
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card padding="lg"><CardHeader><CardTitle>Visitantes por Día</CardTitle></CardHeader><CardContent><div className="h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={dailyChartData}><defs><linearGradient id="colorDaily" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.3}/><stop offset="95%" stopColor="#0EA5E9" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0"/><XAxis dataKey="date" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false}/><YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false}/><Tooltip contentStyle={{backgroundColor:'#fff',border:'1px solid #E2E8F0',borderRadius:'8px'}} formatter={(v:number)=>[`${v} visitas`,'Visitas']}/><Area type="monotone" dataKey="count" stroke="#0EA5E9" strokeWidth={2} fillOpacity={1} fill="url(#colorDaily)"/></AreaChart></ResponsiveContainer></div></CardContent></Card>
        <Card padding="lg"><CardHeader><CardTitle>Estado de Visitantes</CardTitle></CardHeader><CardContent><div className="h-72"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusChartData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value" nameKey="name" label={({name,percent})=>`${name} ${(percent*100).toFixed(1)}%`} labelLine={false}>{statusChartData.map((e,i)=><Cell key={`c-${i}`} fill={e.color}/>)}</Pie><Tooltip contentStyle={{backgroundColor:'#fff',border:'1px solid #E2E8F0',borderRadius:'8px'}} formatter={(v:number)=>[`${v} visitas`,'']}/><Legend/></PieChart></ResponsiveContainer></div></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card padding="lg"><CardHeader><CardTitle>Motivos de Visita</CardTitle></CardHeader><CardContent><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={purposeChartData} layout="vertical"><CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0"/><XAxis type="number" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false}/><YAxis dataKey="purpose" type="category" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} width={140}/><Tooltip contentStyle={{backgroundColor:'#fff',border:'1px solid #E2E8F0',borderRadius:'8px'}} formatter={(v:number)=>[`${v} visitas`,'']}/><Bar dataKey="count" radius={[0,4,4,0]}>{purposeChartData.map((e,i)=><Cell key={`c-${i}`} fill={e.color}/>)}</Bar></BarChart></ResponsiveContainer></div></CardContent></Card>
        <Card padding="lg"><CardHeader><CardTitle>Top Anfitriones</CardTitle></CardHeader><CardContent><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={hostChartData} layout="vertical"><CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0"/><XAxis type="number" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false}/><YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} width={80}/><Tooltip contentStyle={{backgroundColor:'#fff',border:'1px solid #E2E8F0',borderRadius:'8px'}} formatter={(v:number)=>[`${v} visitantes`,'']}/><Bar dataKey="count" fill="#0EA5E9" radius={[0,4,4,0]}/></BarChart></ResponsiveContainer></div></CardContent></Card>
      </div>

      <Card padding="lg"><CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"><CardTitle>Detalle de Visitantes</CardTitle><div className="flex items-center gap-3"><Select value={String(pageSize)} onChange={v=>{setPageSize(Number(v));setPage(1)}} options={PAGE_SIZES} className="w-auto"/></div></CardHeader><CardContent>
        <Table columns={[
          {key:'date',header:'Fecha',render:(r:any)=><p className="text-sm text-surface-600">{formatDateTime(r.createdAt)}</p>},
          {key:'visitor',header:'Visitante',render:(r:any)=><div><p className="font-medium text-surface-900">{r.firstName} {r.lastName}</p><p className="text-sm text-surface-500">{r.company||'Sin empresa'}</p></div>},
          {key:'document',header:'Documento',render:(r:any)=><p className="text-sm text-surface-600">{r.documentType} {r.documentNumber}</p>},
          {key:'host',header:'Anfitrión',render:(r:any)=><p className="text-sm text-surface-600">{r.hostName}</p>},
          {key:'purpose',header:'Motivo',render:(r:any)=><p className="text-sm text-surface-600 max-w-xs truncate">{r.purpose}</p>},
          {key:'status',header:'Estado',render:(r:any)=>{const c:any={checked_in:'success',checked_out:'gray',pre_registered:'primary',expired:'warning',cancelled:'danger',denied:'danger'}; const l:any={checked_in:'Dentro',checked_out:'Salió',pre_registered:'Pre-registrado',expired:'Expirado',cancelled:'Cancelado',denied:'Denegado'}; return <Badge variant={c[r.status]||'gray'}>{l[r.status]||r.status}</Badge>}},
          {key:'checkIn',header:'Entrada',render:(r:any)=><p className="text-sm text-surface-600">{r.checkInAt?format(new Date(r.checkInAt),'HH:mm'):'-'}</p>},
          {key:'checkOut',header:'Salida',render:(r:any)=><p className="text-sm text-surface-600">{r.checkOutAt?format(new Date(r.checkOutAt),'HH:mm'):'-'}</p>},
          {key:'duration',header:'Duración',render:(r:any)=>{if(r.checkInAt&&r.checkOutAt){const m=Math.round((new Date(r.checkOutAt).getTime()-new Date(r.checkInAt).getTime())/60000);return <p className="text-sm text-surface-600">{m} min</p>}return <p className="text-sm text-surface-400">-</p>}},
        ]} data={detailedData} keyExtractor={(r:any)=>r.id} emptyMessage="No hay datos" loading={loading}/>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} pageSize={pageSize} onPageSizeChange={setPageSize} totalItems={totalItems} showPageSizes />
      </CardContent></Card>
    </div>
  )
}

function StatCard({title,value,icon:Icon,color}:{title:string;value:number|string;icon:React.ComponentType<any>;color:string}){
  return <Card className="hover:shadow-md transition-shadow"><div className="p-6"><div className="flex items-start justify-between"><div><p className="text-sm text-surface-500 mb-1">{title}</p><p className="text-3xl font-bold text-surface-900">{value}</p></div><div className="w-12 h-12 rounded-xl flex items-center justify-center"><Icon className="w-6 h-6 text-white" aria-hidden="true"/></div></div></div></Card>
}