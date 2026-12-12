import { useEffect, useState } from 'react'
import { Search, Download, Plus, Eye, Edit, Trash2, LogOut, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { api, formatDateTime } from '@/services/api'
import { useAppStore } from '@/context/store'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Table, Pagination } from '@/components/ui/Table'
import { Modal, ConfirmDialog } from '@/components/ui/Modal'
import { toast } from 'sonner'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { DocumentType, VisitorStatus } from '@/types'

const visitorSchema = z.object({
  firstName: z.string().min(2, 'Mínimo 2 caracteres'),
  lastName: z.string().min(2, 'Mínimo 2 caracteres'),
  email: z.string().email('Correo inválido').optional().or(z.literal('')),
  phone: z.string().min(10, 'Teléfono inválido').optional().or(z.literal('')),
  documentType: z.string().min(1, 'Seleccione tipo'),
  documentNumber: z.string().min(1, 'Requerido'),
  company: z.string().optional(),
  position: z.string().optional(),
  purpose: z.string().min(5, 'Mínimo 5 caracteres'),
  hostId: z.string().min(1, 'Seleccione anfitrión'),
})

type VisitorForm = z.infer<typeof visitorSchema>

const DOCUMENT_TYPES = [
  { value: 'CC', label: 'Cédula de Ciudadanía (CC)' },
  { value: 'CE', label: 'Cédula de Extranjería (CE)' },
  { value: 'PA', label: 'Pasaporte (PA)' },
  { value: 'NIT', label: 'NIT (NIT)' },
  { value: 'TI', label: 'Tarjeta de Identidad (TI)' },
]
const STATUS_LABELS: Record<string, string> = { checked_in: 'Dentro', checked_out: 'Salió', pre_registered: 'Pre-registrado', expired: 'Expirado', cancelled: 'Cancelado', denied: 'Denegado' }
const STATUS_COLORS: Record<string, any> = { checked_in: 'success', checked_out: 'gray', pre_registered: 'primary', expired: 'warning', cancelled: 'danger', denied: 'danger' }

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'checked_in', label: 'Dentro' },
  { value: 'checked_out', label: 'Salió' },
  { value: 'pre_registered', label: 'Pre-registrado' },
  { value: 'expired', label: 'Expirado' },
  { value: 'cancelled', label: 'Cancelado' },
]

export function VisitorsPage() {
  const { currentSite } = useAppStore()
  const [visitors, setVisitors] = useState<any[]>([])
  const [hosts, setHosts] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [filters, setFilters] = useState({ search: '', status: '' as VisitorStatus | '', dateFrom: '', dateTo: '' })
  const [showModal, setShowModal] = useState(false)
  const [visitorToDelete, setVisitorToDelete] = useState<any | null>(null)
  const [deletingVisitor, setDeletingVisitor] = useState(false)
  const [editingVisitor, setEditingVisitor] = useState<any | null>(null)
  const [viewingVisitor, setViewingVisitor] = useState<any | null>(null)

  const formMethods = useForm<VisitorForm>({
    resolver: zodResolver(visitorSchema),
    defaultValues: { documentType: 'CC' },
  })

  useEffect(() => { if (currentSite) { loadVisitors(); loadHosts() } }, [currentSite, page, pageSize, filters])

  const loadVisitors = async () => {
    if (!currentSite) return
    setLoading(true)
    try {
      const res = await api.getVisitors(currentSite.id, page, pageSize, {
        ...filters,
        status: filters.status ? [filters.status] : undefined,
      })
      if (res.success && res.data) {
        setVisitors(res.data.data)
        setTotalItems(res.data.total)
        setTotalPages(res.data.totalPages)
      }
    } catch (error) { toast.error('Error al cargar visitantes') }
    finally { setLoading(false) }
  }

  const loadHosts = async () => {
    if (!currentSite) return
    try {
      const res = await api.getUsers(currentSite.id)
      if (res.success && res.data) setHosts(res.data.filter((u: any) => u.role === 'host' || u.role === 'admin'))
    } catch (error) { console.error('Error loading hosts:', error) }
  }

  const handleSearch = (value: string) => { setFilters(p => ({ ...p, search: value })); setPage(1) }
  const handleStatusChange = (value: VisitorStatus | '') => { setFilters(p => ({ ...p, status: value })); setPage(1) }
  const handleDateChange = (field: 'dateFrom' | 'dateTo', value: string) => { setFilters(p => ({ ...p, [field]: value })); setPage(1) }

  const openCreateModal = () => { formMethods.reset({ documentType: 'CC' }); setEditingVisitor(null); setShowModal(true) }
  const openEditModal = (visitor: any) => {
    formMethods.reset({
      firstName: visitor.firstName ?? '',
      lastName: visitor.lastName ?? '',
      email: visitor.email ?? '',
      phone: visitor.phone ?? '',
      documentType: visitor.documentType ?? 'CC',
      documentNumber: visitor.documentNumber ?? '',
      company: visitor.company ?? '',
      position: visitor.position ?? '',
      purpose: visitor.purpose ?? '',
      hostId: visitor.hostId ?? '',
    })
    setEditingVisitor(visitor)
    setShowModal(true)
  }

  const handleSubmit = async (data: VisitorForm) => {
    if (!currentSite) return
    try {
      if (editingVisitor) {
        const res = await api.updateVisitor(editingVisitor.id, {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email || undefined,
          phone: data.phone || undefined,
          documentType: data.documentType as DocumentType,
          documentNumber: data.documentNumber,
          company: data.company || undefined,
          position: data.position || undefined,
          purpose: data.purpose,
          hostId: data.hostId,
        })
        if (res.success) { toast.success('Visitante actualizado'); loadVisitors() }
        else { toast.error(res.error?.message || 'Error al actualizar'); return }
      } else {
        const res = await api.checkInVisitor(currentSite.id, { ...data, preRegistrationId: undefined, qrCode: `MAN-${Date.now()}`, documentType: data.documentType as DocumentType })
        if (res.success) { toast.success('Visitante registrado'); loadVisitors() }
        else { toast.error(res.error?.message || 'Error al registrar'); return }
      }
      setShowModal(false)
      setEditingVisitor(null)
    } catch (error) { toast.error('Error al guardar visitante') }
  }

  const handleCheckOut = async (visitorId: string) => {
    if (!currentSite) return
    try {
      const res = await api.checkOutVisitor(visitorId, currentSite.id)
      if (res.success) { toast.success(`${res.data.firstName} ${res.data.lastName} ha salido`); loadVisitors() }
    } catch (error) { toast.error('Error al registrar salida') }
  }

  const handleDelete = (visitor: any) => setVisitorToDelete(visitor)

  const confirmDelete = async () => {
    if (!visitorToDelete) return
    setDeletingVisitor(true)
    try {
      const res = await api.deleteVisitor(visitorToDelete.id)
      if (res.success) { toast.success('Visitante eliminado'); loadVisitors() }
      else toast.error(res.error?.message || 'Error al eliminar')
    } catch (error) { toast.error('Error al eliminar visitante') }
    finally { setDeletingVisitor(false); setVisitorToDelete(null) }
  }

  const exportData = async () => {
    try {
      const res = await api.getVisitors(currentSite!.id, 1, 10000, {
        ...filters,
        status: filters.status ? [filters.status] : undefined,
      })
      if (res.success && res.data) {
        const csv = [['ID', 'Nombre', 'Documento', 'Empresa', 'Anfitrión', 'Motivo', 'Estado', 'Entrada', 'Salida', 'Creado'],
          ...res.data.data.map((v: any) => [v.id, `${v.firstName} ${v.lastName}`, `${v.documentType} ${v.documentNumber}`, v.company || '', v.hostName, v.purpose, STATUS_LABELS[v.status] || v.status, v.checkInAt ? formatDateTime(v.checkInAt) : '', v.checkOutAt ? formatDateTime(v.checkOutAt) : '', formatDateTime(v.createdAt)])]
          .map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `visitantes-${currentSite?.name}-${format(new Date(), 'yyyy-MM-dd')}.csv`
        link.click()
        toast.success('Exportación completada')
      }
    } catch (error) { toast.error('Error al exportar') }
  }

  if (!currentSite) return <div className="flex flex-col items-center justify-center h-64 text-center"><h2 className="text-2xl font-bold text-surface-900 mb-2">Seleccione una sede</h2><p className="text-surface-500">Use el menú lateral para elegir la sede a gestionar</p></div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-surface-900">Visitantes</h1><p className="text-surface-500 mt-1">Gestione y monitoree todos los visitantes de la sede</p></div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={exportData}><Download className="w-4 h-4 mr-2" aria-hidden="true" />Exportar CSV</Button>
          <Button variant="primary" onClick={openCreateModal}><Plus className="w-4 h-4 mr-2" aria-hidden="true" />Nuevo Visitante</Button>
        </div>
      </div>

      <Card padding="lg">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Input placeholder="Buscar por nombre, documento, empresa..." value={filters.search} onChange={e => handleSearch(e.target.value)} className="lg:col-span-2"><Search className="w-5 h-5 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" /></Input>
          <Select value={filters.status} onChange={handleStatusChange} options={STATUS_OPTIONS} placeholder="Filtrar por estado" />
          <Input type="date" value={filters.dateFrom} onChange={e => handleDateChange('dateFrom', e.target.value)} placeholder="Fecha desde" />
          <Input type="date" value={filters.dateTo} onChange={e => handleDateChange('dateTo', e.target.value)} placeholder="Fecha hasta" />
        </div>

        <Table
          columns={[
            { key: 'visitor', header: 'Visitante', render: (row: any) => <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-medium">{row.firstName?.[0]}{row.lastName?.[0]}</div><div><p className="font-medium text-surface-900">{row.firstName} {row.lastName}</p><p className="text-sm text-surface-500">{row.company || 'Sin empresa'}</p><p className="text-xs text-surface-400">{row.documentType} {row.documentNumber}</p></div></div> },
            { key: 'host', header: 'Anfitrión', render: (row: any) => <div><p className="font-medium text-surface-900">{row.hostName}</p><p className="text-sm text-surface-500">{row.hostEmail}</p></div> },
            { key: 'purpose', header: 'Motivo', render: (row: any) => <p className="text-sm text-surface-600 max-w-xs truncate">{row.purpose}</p> },
            { key: 'status', header: 'Estado', render: (row: any) => <Badge variant={STATUS_COLORS[row.status] || 'gray'} dot>{STATUS_LABELS[row.status] || row.status}</Badge> },
            { key: 'times', header: 'Horarios', render: (row: any) => <div className="text-sm"><p className="text-surface-600">Entrada: {row.checkInAt ? format(new Date(row.checkInAt), 'HH:mm', { locale: es }) : '-'}</p><p className="text-surface-600">Salida: {row.checkOutAt ? format(new Date(row.checkOutAt), 'HH:mm', { locale: es }) : '-'}</p></div> },
            { key: 'created', header: 'Registrado', render: (row: any) => <p className="text-sm text-surface-500">{format(new Date(row.createdAt), 'dd/MM/yyyy HH:mm', { locale: es })}</p> },
            { key: 'actions', header: 'Acciones', render: (row: any) => <div className="flex items-center gap-1"><Button variant="ghost" size="sm" onClick={() => setViewingVisitor(row)} aria-label={`Ver ${row.firstName} ${row.lastName}`}><Eye className="w-4 h-4" aria-hidden="true" /></Button><Button variant="ghost" size="sm" onClick={() => openEditModal(row)} aria-label={`Editar ${row.firstName} ${row.lastName}`}><Edit className="w-4 h-4" aria-hidden="true" /></Button>{row.status === 'checked_in' && <Button variant="ghost" size="sm" onClick={() => handleCheckOut(row.id)} className="text-warning-600 hover:text-warning-700" aria-label={`Registrar salida de ${row.firstName} ${row.lastName}`}><LogOut className="w-4 h-4" aria-hidden="true" /></Button>}<Button variant="ghost" size="sm" onClick={() => handleDelete(row)} className="text-danger-600 hover:text-danger-700" aria-label={`Eliminar ${row.firstName} ${row.lastName}`}><Trash2 className="w-4 h-4" aria-hidden="true" /></Button></div> },
          ]}
          data={visitors}
          keyExtractor={(row: any) => row.id}
          emptyMessage="No se encontraron visitantes"
          loading={loading}
        />

        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} pageSize={pageSize} onPageSizeChange={setPageSize} totalItems={totalItems} showPageSizes />
      </Card>

      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditingVisitor(null); }} title={editingVisitor ? 'Editar Visitante' : 'Registrar Visitante Manual'} size="lg">
        <form onSubmit={formMethods.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input {...formMethods.register('firstName')} label="Nombres" error={formMethods.formState.errors.firstName?.message} />
            <Input {...formMethods.register('lastName')} label="Apellidos" error={formMethods.formState.errors.lastName?.message} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Controller
              name="documentType"
              control={formMethods.control}
              rules={{ required: 'Seleccione tipo' }}
              render={({ field }) => (
                <Select
                  label="Tipo documento"
                  options={DOCUMENT_TYPES}
                  error={formMethods.formState.errors.documentType?.message}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <Input {...formMethods.register('documentNumber')} label="Número documento" error={formMethods.formState.errors.documentNumber?.message} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input {...formMethods.register('email')} label="Correo" type="email" error={formMethods.formState.errors.email?.message} />
            <Input {...formMethods.register('phone')} label="Teléfono" error={formMethods.formState.errors.phone?.message} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input {...formMethods.register('company')} label="Empresa" />
            <Input {...formMethods.register('position')} label="Cargo" />
          </div>
          <Controller
            name="hostId"
            control={formMethods.control}
            rules={{ required: 'Seleccione anfitrión' }}
            render={({ field }) => (
              <Select
                label="Anfitrión"
                options={hosts.map((h: any) => ({ value: h.id, label: h.name }))}
                placeholder="Seleccione anfitrión"
                error={formMethods.formState.errors.hostId?.message}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Input {...formMethods.register('purpose')} label="Motivo de la visita" error={formMethods.formState.errors.purpose?.message} />
          <div className="flex justify-end gap-3 pt-4 border-t border-surface-200">
            <Button type="button" variant="secondary" onClick={() => { setShowModal(false); setEditingVisitor(null); }}>Cancelar</Button>
            <Button type="submit" loading={formMethods.formState.isSubmitting}>{editingVisitor ? 'Actualizar' : 'Registrar'}</Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog isOpen={!!visitorToDelete} onClose={() => setVisitorToDelete(null)} onConfirm={confirmDelete} title="Eliminar visitante" message={`¿Eliminar a ${visitorToDelete?.firstName || ''} ${visitorToDelete?.lastName || ''}? Esta acción no se puede deshacer.`} confirmText="Eliminar" variant="danger" loading={deletingVisitor} />
      <Modal isOpen={!!viewingVisitor} onClose={() => setViewingVisitor(null)} title="Detalle del Visitante" size="md">
        {viewingVisitor && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-lg font-semibold text-surface-900">{viewingVisitor.firstName} {viewingVisitor.lastName}</p>
                <p className="text-sm text-surface-500">{viewingVisitor.company || 'Sin empresa'}{viewingVisitor.position ? ` · ${viewingVisitor.position}` : ''}</p>
              </div>
              <Badge variant={STATUS_COLORS[viewingVisitor.status] || 'gray'} dot>{STATUS_LABELS[viewingVisitor.status] || viewingVisitor.status}</Badge>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm border-t border-surface-200 pt-4">
              <div><dt className="text-surface-500">Documento</dt><dd className="font-medium text-surface-900">{viewingVisitor.documentType} {viewingVisitor.documentNumber}</dd></div>
              <div><dt className="text-surface-500">Teléfono</dt><dd className="font-medium text-surface-900">{viewingVisitor.phone || '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-surface-500">Correo</dt><dd className="font-medium text-surface-900 break-all">{viewingVisitor.email || '—'}</dd></div>
              <div><dt className="text-surface-500">Anfitrión</dt><dd className="font-medium text-surface-900">{viewingVisitor.hostName}</dd></div>
              <div><dt className="text-surface-500">Badge</dt><dd className="font-medium text-surface-900">{viewingVisitor.badgeNumber || '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-surface-500">Motivo</dt><dd className="font-medium text-surface-900">{viewingVisitor.purpose}</dd></div>
              <div><dt className="text-surface-500">Entrada</dt><dd className="font-medium text-surface-900">{viewingVisitor.checkInAt ? formatDateTime(viewingVisitor.checkInAt) : '—'}</dd></div>
              <div><dt className="text-surface-500">Salida</dt><dd className="font-medium text-surface-900">{viewingVisitor.checkOutAt ? formatDateTime(viewingVisitor.checkOutAt) : '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-surface-500">Registrado</dt><dd className="font-medium text-surface-900">{formatDateTime(viewingVisitor.createdAt)}</dd></div>
            </dl>
            <div className="flex justify-end gap-3 pt-4 border-t border-surface-200">
              <Button variant="secondary" onClick={() => setViewingVisitor(null)}>Cerrar</Button>
              <Button onClick={() => { const v = viewingVisitor; setViewingVisitor(null); openEditModal(v); }}>Editar</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}