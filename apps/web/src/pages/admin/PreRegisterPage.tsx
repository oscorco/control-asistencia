import { useEffect, useState } from 'react'
import { Plus, Search, Calendar, Clock, Copy, CheckCircle, XCircle, Eye, Edit, Trash2, QrCode } from 'lucide-react'
import { format, isPast } from 'date-fns'
import { es } from 'date-fns/locale'
import { api, formatDateTime } from '@/services/api'
import type { DocumentType } from '@/types'
import { useAppStore } from '@/context/store'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Table, Pagination } from '@/components/ui/Table'
import { Modal } from '@/components/ui/Modal'
import { toast } from 'sonner'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import QRCode from 'qrcode.react'
import { copyToClipboard } from '@/utils/clipboard'

const preRegSchema = z.object({
  visitorFirstName: z.string().min(2, 'Mínimo 2 caracteres'),
  visitorLastName: z.string().min(2, 'Mínimo 2 caracteres'),
  visitorEmail: z.string().email('Correo inválido').optional().or(z.literal('')),
  visitorPhone: z.string().min(10, 'Teléfono inválido').optional().or(z.literal('')),
  visitorDocumentType: z.string().min(1, 'Seleccione tipo'),
  visitorDocumentNumber: z.string().min(1, 'Requerido'),
  visitorCompany: z.string().optional(),
  visitorPosition: z.string().optional(),
  purpose: z.string().min(5, 'Mínimo 5 caracteres'),
  expectedAt: z.string().min(1, 'Seleccione fecha y hora'),
  hostId: z.string().min(1, 'Seleccione anfitrión'),
  notes: z.string().optional(),
})

type PreRegForm = z.infer<typeof preRegSchema>

const DOCUMENT_TYPES = [
  { value: 'CC', label: 'Cédula de Ciudadanía (CC)' },
  { value: 'CE', label: 'Cédula de Extranjería (CE)' },
  { value: 'PA', label: 'Pasaporte (PA)' },
  { value: 'NIT', label: 'NIT (NIT)' },
  { value: 'TI', label: 'Tarjeta de Identidad (TI)' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'used', label: 'Utilizados' },
  { value: 'expired', label: 'Expirados' },
  { value: 'cancelled', label: 'Cancelados' },
]
const preRegStatusLabel = (p: any): string => {
  const ds = isPast(new Date(p.expiresAt)) && p.status === 'pending' ? 'expired' : p.status
  return ({ pending: 'Pendiente', used: 'Usado', expired: 'Expirado', cancelled: 'Cancelado' } as Record<string, string>)[ds] || ds
}

export function PreRegisterPage() {
  const { currentSite, currentUser } = useAppStore()
  const [preRegs, setPreRegs] = useState<any[]>([])
  const [hosts, setHosts] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [filters, setFilters] = useState({ search: '', status: '' })
  const [showModal, setShowModal] = useState(false)
  const [editingPreReg, setEditingPreReg] = useState<any | null>(null)
  const [qrModal, setQrModal] = useState<{ open: boolean; preReg: any }>({ open: false, preReg: null })

  const formMethods = useForm<PreRegForm>({
    resolver: zodResolver(preRegSchema),
    defaultValues: {
      visitorDocumentType: 'CC',
      expectedAt: format(new Date(Date.now() + 3600000), "yyyy-MM-dd'T'HH:mm"),
    },
  })

  useEffect(() => {
    if (currentSite) {
      loadPreRegs()
      loadHosts()
    }
  }, [currentSite, page, pageSize, filters])

  const loadPreRegs = async () => {
    if (!currentSite) return
    setLoading(true)
    try {
      const res = await api.getPreRegistrations(currentSite.id, page, pageSize)
      if (res.success && res.data) {
        let data = res.data.data
        if (filters.search) {
          const s = filters.search.toLowerCase()
          data = data.filter((p: any) =>
            `${p.visitorFirstName} ${p.visitorLastName}`.toLowerCase().includes(s) ||
            p.visitorDocumentNumber.includes(s) ||
            p.visitorCompany?.toLowerCase().includes(s) ||
            p.qrCode.toLowerCase().includes(s)
          )
        }
        if (filters.status) {
          data = data.filter((p: any) => p.status === filters.status)
        }
        setPreRegs(data)
        setTotalItems(res.data.total)
        setTotalPages(res.data.totalPages)
      }
    } catch (error) {
      toast.error('Error al cargar pre-registros')
    } finally {
      setLoading(false)
    }
  }

  const loadHosts = async () => {
    if (!currentSite) return
    try {
      const res = await api.getUsers(currentSite.id)
      if (res.success && res.data) {
        setHosts(res.data.filter((u: any) => u.role === 'host' || u.role === 'admin'))
      }
    } catch (error) {
      console.error('Error loading hosts:', error)
    }
  }

  const openCreateModal = () => {
    formMethods.reset({
      visitorDocumentType: 'CC',
      expectedAt: format(new Date(Date.now() + 3600000), "yyyy-MM-dd'T'HH:mm"),
    })
    setEditingPreReg(null)
    setShowModal(true)
  }

  const openEditModal = (preReg: any) => {
    formMethods.reset({
      visitorFirstName: preReg.visitorFirstName ?? '',
      visitorLastName: preReg.visitorLastName ?? '',
      visitorEmail: preReg.visitorEmail ?? '',
      visitorPhone: preReg.visitorPhone ?? '',
      visitorDocumentType: preReg.visitorDocumentType ?? 'CC',
      visitorDocumentNumber: preReg.visitorDocumentNumber ?? '',
      visitorCompany: preReg.visitorCompany ?? '',
      visitorPosition: preReg.visitorPosition ?? '',
      purpose: preReg.purpose ?? '',
      hostId: preReg.hostId ?? '',
      notes: preReg.notes ?? '',
      expectedAt: format(new Date(preReg.expectedAt), "yyyy-MM-dd'T'HH:mm"),
    })
    setEditingPreReg(preReg)
    setShowModal(true)
  }

  const exportData = () => {
    if (preRegs.length === 0) { toast.error('No hay datos para exportar'); return }
    const rows = [
      ['Nombre', 'Documento', 'Empresa', 'Anfitrión', 'Motivo', 'Esperada', 'Expira', 'Estado', 'QR'],
      ...preRegs.map((p: any) => [
        `${p.visitorFirstName} ${p.visitorLastName}`,
        `${p.visitorDocumentType} ${p.visitorDocumentNumber}`,
        p.visitorCompany || '',
        p.hostName,
        p.purpose,
        formatDateTime(p.expectedAt),
        formatDateTime(p.expiresAt),
        preRegStatusLabel(p),
        p.qrCode,
      ]),
    ]
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `preregistros-${currentSite?.name}-${format(new Date(), 'yyyy-MM-dd')}.csv`
    link.click()
    toast.success('Exportación completada')
  }

  const handleSubmit = async (data: PreRegForm) => {
    if (!currentSite) return
    try {
      if (editingPreReg) {
        const expiresAt = new Date(new Date(data.expectedAt).getTime() + 8 * 60 * 60 * 1000).toISOString()
        const res = await api.updatePreRegistration(editingPreReg.id, {
          visitorFirstName: data.visitorFirstName,
          visitorLastName: data.visitorLastName,
          visitorEmail: data.visitorEmail || undefined,
          visitorPhone: data.visitorPhone || undefined,
          visitorDocumentType: data.visitorDocumentType as DocumentType,
          visitorDocumentNumber: data.visitorDocumentNumber,
          visitorCompany: data.visitorCompany || undefined,
          visitorPosition: data.visitorPosition || undefined,
          purpose: data.purpose,
          hostId: data.hostId,
          expectedAt: data.expectedAt,
          expiresAt,
          notes: data.notes || undefined,
        })
        if (res.success) { toast.success('Pre-registro actualizado'); loadPreRegs() }
        else { toast.error(res.error?.message || 'Error al actualizar'); return }
      } else {
        const expiresAt = new Date(new Date(data.expectedAt).getTime() + 8 * 60 * 60 * 1000).toISOString()
        const res = await api.createPreRegistration({
          ...data,
          siteId: currentSite.id,
          hostId: data.hostId,
          hostName: hosts.find((h: any) => h.id === data.hostId)?.name || '',
          hostEmail: hosts.find((h: any) => h.id === data.hostId)?.email || '',
          createdBy: currentUser?.id || 'unknown',
          expiresAt,
          purpose: data.purpose,
          expectedAt: data.expectedAt,
          visitorFirstName: data.visitorFirstName,
          visitorLastName: data.visitorLastName,
          visitorEmail: data.visitorEmail,
          visitorPhone: data.visitorPhone,
          visitorDocumentType: data.visitorDocumentType as DocumentType,
          visitorDocumentNumber: data.visitorDocumentNumber,
          visitorCompany: data.visitorCompany,
          visitorPosition: data.visitorPosition,
          notes: data.notes,
        })
        if (res.success) {
          toast.success('Pre-registro creado')
          loadPreRegs()
        }
      }
      setShowModal(false)
    } catch (error) {
      toast.error('Error al guardar pre-registro')
    }
  }

  const cancelPreReg = async (id: string) => {
    try {
      const res = await api.cancelPreRegistration(id)
      if (res.success) {
        toast.success('Pre-registro cancelado')
        loadPreRegs()
      }
    } catch (error) {
      toast.error('Error al cancelar')
    }
  }

  const copyQrCode = async (code: string) => {
    const ok = await copyToClipboard(code)
    if (ok) toast.success('Código copiado')
    else toast.error('No se pudo copiar automáticamente. Copie el código manualmente.')
  }

  const showQrModal = (preReg: any) => setQrModal({ open: true, preReg })

  if (!currentSite) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <h2 className="text-2xl font-bold text-surface-900 mb-2">Seleccione una sede</h2>
        <p className="text-surface-500">Use el menú lateral para elegir la sede a gestionar</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Pre-registros</h1>
          <p className="text-surface-500 mt-1">Gestione pre-registros de visitantes y envíe invitaciones con QR</p>
        </div>
        <Button variant="primary" onClick={openCreateModal}>
          <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
          Nuevo Pre-registro
        </Button>
      </div>

      <Card padding="lg">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
          <Input
            placeholder="Buscar por nombre, documento, empresa, QR..."
            value={filters.search}
            onChange={e => {
              setFilters(p => ({ ...p, search: e.target.value }))
              setPage(1)
            }}
          >
            <Search className="w-5 h-5 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          </Input>
          <Select
            value={filters.status}
            onChange={value => {
              setFilters(p => ({ ...p, status: value }))
              setPage(1)
            }}
            options={STATUS_OPTIONS}
          />
          <div className="flex gap-2">
            <Button variant="secondary" onClick={exportData}>Exportar</Button>
          </div>
        </div>

        <Table
          columns={[
            {
              key: 'visitor',
              header: 'Visitante',
              render: (row: any) => (
                <div>
                  <p className="font-medium text-surface-900">{row.visitorFirstName} {row.visitorLastName}</p>
                  <p className="text-sm text-surface-500">{row.visitorCompany || 'Sin empresa'}</p>
                  <p className="text-xs text-surface-400">{row.visitorDocumentType} {row.visitorDocumentNumber}</p>
                </div>
              ),
            },
            {
              key: 'host',
              header: 'Anfitrión',
              render: (row: any) => <p className="text-sm text-surface-600">{row.hostName}</p>,
            },
            {
              key: 'expected',
              header: 'Fecha/Hora Esperada',
              render: (row: any) => (
                <div className="text-sm">
                  <p className="font-medium text-surface-900">{format(new Date(row.expectedAt), 'dd/MM/yyyy HH:mm', { locale: es })}</p>
                  <p className="text-surface-500">{format(new Date(row.expiresAt), 'dd/MM/yyyy HH:mm', { locale: es })} - Expira</p>
                </div>
              ),
            },
            {
              key: 'qr',
              header: 'Código QR',
              render: (row: any) => (
                <div className="flex items-center gap-2">
                  <code className="text-xs font-mono bg-surface-100 px-2 py-1 rounded text-primary-700">{row.qrCode}</code>
                  <Button variant="ghost" size="sm" onClick={() => copyQrCode(row.qrCode)} aria-label="Copiar QR">
                    <Copy className="w-4 h-4" aria-hidden="true" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setQrModal({ open: true, preReg: row })} aria-label="Ver QR">
                    <QrCode className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Estado',
              render: (row: any) => {
                const isExpired = isPast(new Date(row.expiresAt)) && row.status === 'pending'
                const ds = isExpired ? 'expired' : row.status
                return (
                  <Badge
                    variant={ds === 'pending' ? 'primary' : ds === 'used' ? 'success' : ds === 'expired' ? 'warning' : 'danger'}
                    dot
                  >
                    {ds === 'pending' ? 'Pendiente' : ds === 'used' ? 'Usado' : ds === 'expired' ? 'Expirado' : 'Cancelado'}
                  </Badge>
                )
              },
            },
            {
              key: 'actions',
              header: 'Acciones',
              render: (row: any) => (
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setQrModal({ open: true, preReg: row })} aria-label="Ver QR">
                    <QrCode className="w-4 h-4" aria-hidden="true" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEditModal(row)} aria-label="Editar">
                    <Edit className="w-4 h-4" aria-hidden="true" />
                  </Button>
                  {row.status === 'pending' && !isPast(new Date(row.expiresAt)) && (
                    <Button variant="ghost" size="sm" onClick={() => cancelPreReg(row.id)} className="text-danger-600 hover:text-danger-700" aria-label="Cancelar">
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
          data={preRegs}
          keyExtractor={(row: any) => row.id}
          emptyMessage="No se encontraron pre-registros"
          loading={loading}
        />

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          totalItems={totalItems}
          showPageSizes
        />
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingPreReg(null)
        }}
        title={editingPreReg ? 'Editar Pre-registro' : 'Nuevo Pre-registro'}
        size="lg"
      >
        <form onSubmit={formMethods.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input {...formMethods.register('visitorFirstName')} label="Nombres" error={formMethods.formState.errors.visitorFirstName?.message} />
            <Input {...formMethods.register('visitorLastName')} label="Apellidos" error={formMethods.formState.errors.visitorLastName?.message} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Controller
              name="visitorDocumentType"
              control={formMethods.control}
              rules={{ required: 'Seleccione tipo' }}
              render={({ field }) => (
                <Select
                  label="Tipo documento"
                  options={DOCUMENT_TYPES}
                  error={formMethods.formState.errors.visitorDocumentType?.message}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <Input {...formMethods.register('visitorDocumentNumber')} label="Número documento" error={formMethods.formState.errors.visitorDocumentNumber?.message} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input {...formMethods.register('visitorEmail')} label="Correo" type="email" error={formMethods.formState.errors.visitorEmail?.message} />
            <Input {...formMethods.register('visitorPhone')} label="Teléfono" error={formMethods.formState.errors.visitorPhone?.message} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input {...formMethods.register('visitorCompany')} label="Empresa" />
            <Input {...formMethods.register('visitorPosition')} label="Cargo" />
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
          <Input {...formMethods.register('expectedAt')} label="Fecha y hora esperada" type="datetime-local" error={formMethods.formState.errors.expectedAt?.message} />
          <Input {...formMethods.register('purpose')} label="Motivo de la visita" error={formMethods.formState.errors.purpose?.message} />
          <Input {...formMethods.register('notes')} label="Notas (opcional)" placeholder="Información adicional..." />
          <div className="flex justify-end gap-3 pt-4 border-t border-surface-200">
            <Button type="button" variant="secondary" onClick={() => { setShowModal(false); setEditingPreReg(null); }}>
              Cancelar
            </Button>
            <Button type="submit" loading={formMethods.formState.isSubmitting}>
              {editingPreReg ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={qrModal.open}
        onClose={() => setQrModal({ open: false, preReg: null })}
        title="Código QR de Invitación"
        size="sm"
      >
        {qrModal.preReg && (
          <div className="text-center space-y-4">
            <QRCode value={qrModal.preReg.qrCode} size={200} bgColor="#FFFFFF" fgColor="#0F172A" includeMargin={true} />
            <div className="space-y-2 text-sm">
              <p className="font-medium text-surface-900">{qrModal.preReg.visitorFirstName} {qrModal.preReg.visitorLastName}</p>
              <p className="text-surface-500">{qrModal.preReg.visitorCompany || 'Sin empresa'}</p>
              <p className="text-surface-500">{format(new Date(qrModal.preReg.expectedAt), 'dd/MM/yyyy HH:mm', { locale: es })}</p>
              <code className="text-xs font-mono bg-surface-100 px-2 py-1 rounded">{qrModal.preReg.qrCode}</code>
            </div>
            <Button variant="secondary" onClick={() => copyQrCode(qrModal.preReg.qrCode)} fullWidth>
              <Copy className="w-4 h-4 mr-2" aria-hidden="true" />
              Copiar Código
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}