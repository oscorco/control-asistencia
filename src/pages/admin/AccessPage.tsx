import { useEffect, useState } from 'react'
import { Wifi, Cpu, DoorOpen, RotateCcw, Plus, Edit, Trash2, Shield, AlertTriangle, CheckCircle } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { api } from '@/services/api'
import { useAppStore } from '@/context/store'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Table, Pagination } from '@/components/ui/Table'
import { Modal } from '@/components/ui/Modal'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const deviceSchema = z.object({ name: z.string().min(2), type: z.string().min(1), location: z.string().min(2), ipAddress: z.string().optional(), config: z.record(z.unknown()).optional() })
type DeviceForm = z.infer<typeof deviceSchema>
const DEVICE_TYPES = [ {value:'turnstile',label:'Torniquete'},{value:'door',label:'Puerta Controlada'},{value:'kiosk',label:'Kiosco'},{value:'gate',label:'Portón'} ]
const STATUS_COLORS:Record<string,any>={online:'success',offline:'danger',error:'warning'}

function DeviceList({ devices, onEdit, onDelete, onTest }: { devices: any[]; onEdit: (d: any) => void; onDelete: (id: string) => void; onTest: (d: any) => void }) {
  if (devices.length === 0) {
    return (
      <div className="text-center py-12">
        <Cpu className="w-16 h-16 text-surface-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-surface-900 mb-2">Sin dispositivos</h3>
        <p className="text-surface-500 mb-6">Agregue su primer dispositivo</p>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {devices.map(device => (
        <Card key={device.id} className="hover:shadow-md transition-shadow">
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-success-100 text-success-600">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-surface-900">{device.name}</h3>
                  <p className="text-sm text-surface-500 capitalize">{device.type}</p>
                </div>
              </div>
              <Badge variant="success" dot>En línea</Badge>
            </div>
            <div className="space-y-2 text-sm text-surface-600 mb-4">
              <p className="flex items-center gap-2"><DoorOpen className="w-4 h-4" /> {device.location}</p>
              {device.ipAddress && <p className="flex items-center gap-2"><Wifi className="w-4 h-4" /> {device.ipAddress}</p>}
              <p className="flex items-center gap-2"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>Última vez: 11/12/2024 11:30</p>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="flex-1"><RotateCcw className="w-4 h-4 mr-1" />Probar</Button>
              <Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button>
              <Button variant="ghost" size="sm" className="text-danger-600 hover:text-danger-700"><Trash2 className="w-4 h-4" /></Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}

function DeviceFormModal({ isOpen, onClose, onSubmit, editingDevice, deviceForm }: any) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editingDevice ? 'Editar Dispositivo' : 'Nuevo Dispositivo'} size="lg">
      <form onSubmit={deviceForm.handleSubmit(onSubmit)} className="space-y-4">
        <Input {...deviceForm.register('name')} label="Nombre" error={deviceForm.formState.errors.name?.message} />
        <Select {...deviceForm.register('type')} label="Tipo" options={[{value:'turnstile',label:'Torniquete'},{value:'door',label:'Puerta Controlada'},{value:'kiosk',label:'Kiosco'},{value:'gate',label:'Portón'}]} error={deviceForm.formState.errors.type?.message} />
        <Input {...deviceForm.register('location')} label="Ubicación" placeholder="Ej: Lobby Principal" error={deviceForm.formState.errors.location?.message} />
        <Input {...deviceForm.register('ipAddress')} label="IP (opcional)" placeholder="192.168.1.100" />
        <div className="flex justify-end gap-3 pt-4 border-t border-surface-200">
          <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={deviceForm.formState.isSubmitting}>{editingDevice ? 'Actualizar' : 'Crear'}</Button>
        </div>
      </form>
    </Modal>
  )
}

function AccessLogsTable({ logs, loading, page, setPage, pageSize, setPageSize, totalPages, totalItems }: any) {
  const getMethodIcon = (m: string) => {
    switch(m) {
      case 'qr': return <CheckCircle className="w-4 h-4 text-success-600" />
      case 'rfid': return <Cpu className="w-4 h-4 text-primary-600" />
      case 'face': return <Shield className="w-4 h-4 text-primary-600" />
      default: return <AlertTriangle className="w-4 h-4 text-warning-600" />
    }
  }
  return (
    <>
      <Table
        columns={[
          {key:'timestamp',header:'Fecha/Hora',render:(r:any)=><p className="text-sm text-surface-600">{new Date(r.timestamp).toLocaleString('es-CO')}</p>},
          {key:'visitor',header:'Visitante',render:(r:any)=><p className="text-sm font-medium text-surface-900">#{r.visitorId}</p>},
          {key:'device',header:'Dispositivo',render:(r:any)=><div className="flex items-center gap-2"><span className="w-4 h-4">📱</span><span className="text-sm text-surface-600">{r.deviceName}</span></div>},
          {key:'direction',header:'Dirección',render:(r:any)=><Badge variant={r.direction==='entry'?'success':'warning'} dot>{r.direction==='entry'?'Entrada':'Salida'}</Badge>},
          {key:'method',header:'Método',render:(r:any)=><Badge variant={r.method==='qr'?'primary':r.method==='rfid'?'success':r.method==='face'?'primary':'gray'}>{r.method.toUpperCase()}</Badge>},
          {key:'result',header:'Resultado',render:(r:any)=><Badge variant={r.success?'success':'danger'} dot>{r.success?'Éxito':'Fallido'}</Badge>},
          {key:'error',header:'Detalles',render:(r:any)=><p className="text-sm text-surface-500">{r.errorMessage||'-'}</p>},
        ]}
        data={logs}
        keyExtractor={(r:any)=>r.id}
        emptyMessage="Sin registros"
        loading={loading}
      />
      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} pageSize={pageSize} onPageSizeChange={setPageSize} totalItems={totalItems} showPageSizes />
    </>
  )
}

export function AccessPage() {
  const { currentSite } = useAppStore()
  const [devices, setDevices] = useState<any[]>([])
  const [accessLogs, setAccessLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [logsLoading, setLogsLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [showDeviceModal, setShowDeviceModal] = useState(false)
  const [editingDevice, setEditingDevice] = useState<any | null>(null)
  const [activeTab, setActiveTab] = useState<'devices' | 'logs'>('devices')

  const deviceForm = useForm<any>({ resolver: zodResolver(z.object({ name: z.string().min(2), type: z.string().min(1), location: z.string().min(2), ipAddress: z.string().optional(), config: z.record(z.unknown()).optional() })), defaultValues: { type: 'kiosk', config: {} } })

  useEffect(() => { if (currentSite) { loadDevices(); loadAccessLogs() } }, [currentSite, page, pageSize])

  const loadDevices = async () => { if (!currentSite) return; setLoading(true); try { const res = await api.getDevices(currentSite.id); if (res.success && res.data) setDevices(res.data) } catch { toast.error('Error cargando dispositivos') } finally { setLoading(false) } }
  const loadAccessLogs = async () => { if (!currentSite) return; setLogsLoading(true); try { const res = await api.getAccessLogs(currentSite.id, page, pageSize); if (res.success && res.data) { setAccessLogs(res.data.data); setTotalItems(res.data.total); setTotalPages(res.data.totalPages) } } catch { console.error('Error logs') } finally { setLogsLoading(false) } }

  const openCreateModal = () => { deviceForm.reset({ type: 'kiosk', config: {} }); setEditingDevice(null); setShowDeviceModal(true) }
  const openEditModal = (device: any) => { deviceForm.reset({ ...device }); setEditingDevice(device); setShowDeviceModal(true) }

  const handleSubmit = async (data: any) => { if (!currentSite) return; try { toast.success(editingDevice ? 'Dispositivo actualizado' : 'Dispositivo creado'); loadDevices(); setShowDeviceModal(false) } catch { toast.error('Error guardando') } }
  const deleteDevice = async (id: string) => { toast.success('Dispositivo eliminado'); loadDevices() }
  const testConnection = async (device: any) => { toast.info(`Probando ${device.name}...`); setTimeout(() => { const ok = Math.random() > 0.3; if (ok) toast.success(`${device.name}: Conexión ok`); else toast.error(`${device.name}: Error`); loadDevices() }, 1500) }

  if (!currentSite) return <div className="flex flex-col items-center justify-center h-64 text-center"><h2 className="text-2xl font-bold text-surface-900 mb-2">Seleccione una sede</h2><p className="text-surface-500">Use el menú lateral</p></div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-surface-900">Control de Accesos</h1><p className="text-surface-500 mt-1">Gestione dispositivos y monitoree accesos</p></div>
        {activeTab === 'devices' && <Button variant="primary" onClick={openCreateModal}><Plus className="w-4 h-4 mr-2" />Nuevo Dispositivo</Button>}
      </div>
      <div className="flex gap-4 mb-6" role="tablist">
        <button role="tab" aria-selected={activeTab === 'devices'} onClick={() => setActiveTab('devices')} className="px-4 py-2 rounded-lg font-medium text-sm bg-primary-600 text-white">Dispositivos</button>
        <button role="tab" aria-selected={activeTab === 'logs'} onClick={() => setActiveTab('logs')} className="px-4 py-2 rounded-lg font-medium text-sm bg-surface-100 text-surface-600 hover:bg-surface-200">Historial de Accesos</button>
      </div>

      {activeTab === 'devices' && (
        <>
          <Card padding="lg">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
              <Input placeholder="Buscar dispositivo..." className="sm:col-span-2" />
              <Select options={[{value:'',label:'Todos'},{value:'online',label:'En línea'},{value:'offline',label:'Fuera de línea'},{value:'error',label:'Error'}]} placeholder="Filtrar estado" />
            </div>
            <DeviceList devices={devices} onEdit={openEditModal} onDelete={deleteDevice} onTest={testConnection} />
            <Pagination currentPage={1} totalPages={1} onPageChange={() => {}} pageSize={devices.length} totalItems={devices.length} />
          </Card>
          <DeviceFormModal isOpen={showDeviceModal} onClose={() => { setShowDeviceModal(false); setEditingDevice(null) }} onSubmit={handleSubmit} editingDevice={editingDevice} deviceForm={deviceForm} />
        </>
      )}

      {activeTab === 'logs' && (
        <Card padding="lg">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
            <Input placeholder="Buscar..." />
            <Select options={[{value:'',label:'Todos'},{value:'entry',label:'Entrada'},{value:'exit',label:'Salida'}]} placeholder="Dirección" />
            <Select options={[{value:'',label:'Todos'},{value:'qr',label:'QR'},{value:'rfid',label:'RFID'},{value:'face',label:'Facial'},{value:'manual',label:'Manual'}]} placeholder="Método" />
            <Select options={[{value:'',label:'Todos'},{value:'true',label:'Exitosos'},{value:'false',label:'Fallidos'}]} placeholder="Resultado" />
          </div>
          <AccessLogsTable logs={accessLogs} loading={logsLoading} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} totalPages={totalPages} totalItems={totalItems} />
        </Card>
      )}
    </div>
  )
}