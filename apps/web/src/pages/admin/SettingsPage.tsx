import { useState, useEffect } from 'react'
import { Building2, Shield, Bell, Database, Palette, Key, Trash2, Save, Globe, Plus } from 'lucide-react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api } from '@/services/api'
import { useAppStore } from '@/context/store'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Switch } from '@/components/ui/Switch'
import { Modal, ConfirmDialog } from '@/components/ui/Modal'
import { toast } from 'sonner'
import { cn } from '@/utils/cn'
import { applyTheme, DEFAULT_THEME, THEME_PALETTES, type ThemeName } from '@/config/themes'

const siteSettingsSchema = z.object({
  name: z.string().min(2), address: z.string().min(5), city: z.string().min(2), timezone: z.string().min(1),
  requirePhoto: z.boolean(), requireDocument: z.boolean(), maxVisitDurationHours: z.number().min(1).max(24),
  autoCheckoutEnabled: z.boolean(), autoCheckoutTime: z.string().min(1), dataRetentionDays: z.number().min(30).max(2555),
  notifyHostOnArrival: z.boolean(), notifyHostOnDeparture: z.boolean(), badgePrintingEnabled: z.boolean(),
  theme: z.string(),
})
type SiteSettingsForm = z.infer<typeof siteSettingsSchema>

const TIMEZONES = [ {value:'America/Bogota',label:'Colombia (Bogotá)'},{value:'America/Mexico_City',label:'México (CDMX)'},{value:'America/Argentina/Buenos_Aires',label:'Argentina (Buenos Aires)'},{value:'America/Lima',label:'Perú (Lima)'},{value:'America/Santiago',label:'Chile (Santiago)'},{value:'UTC',label:'UTC'} ]
const RETENTION_OPTIONS = [ {value:'90',label:'90 días'},{value:'180',label:'180 días'},{value:'365',label:'1 año (Ley 1581)'},{value:'730',label:'2 años'},{value:'1095',label:'3 años'},{value:'2555',label:'7 años (Máx.)'} ]
const sections = [ {id:'general',label:'General',icon:Building2},{id:'security',label:'Seguridad',icon:Shield},{id:'notifications',label:'Notificaciones',icon:Bell},{id:'compliance',label:'Cumplimiento Colombia',icon:Database},{id:'appearance',label:'Apariencia',icon:Palette},{id:'advanced',label:'Avanzado',icon:Key} ]

function renderSection(section: string, form: any, saving: boolean, onDeleteSite: () => void) {
  switch (section) {
    case 'general':
      return (
        <Card>
          <CardHeader><CardTitle>Información General</CardTitle><CardDescription>Datos básicos de la sede</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input {...form.register('name')} label="Nombre" error={form.formState.errors.name?.message} />
              <Controller
                name="timezone"
                control={form.control}
                rules={{ required: 'Seleccione zona horaria' }}
                render={({ field }) => (
                  <Select
                    label="Zona horaria"
                    options={TIMEZONES}
                    error={form.formState.errors.timezone?.message}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
            <Input {...form.register('address')} label="Dirección" error={form.formState.errors.address?.message} />
            <Input {...form.register('city')} label="Ciudad" error={form.formState.errors.city?.message} />
          </CardContent>
          <CardFooter><Button type="submit" loading={saving}><Save className="w-4 h-4 mr-2" />Guardar</Button></CardFooter>
        </Card>
      )
    case 'security':
      return (
        <Card>
          <CardHeader><CardTitle>Seguridad y Acceso</CardTitle><CardDescription>Requisitos de registro y control</CardDescription></CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-medium text-surface-900">Requisitos</h4>
                <Switch checked={form.watch('requirePhoto')} onCheckedChange={v => form.setValue('requirePhoto', v)} label="Requerir fotografía" description="Identificación visual" />
                <Switch checked={form.watch('requireDocument')} onCheckedChange={v => form.setValue('requireDocument', v)} label="Requerir documento" description="Cédula, pasaporte, etc." />
              </div>
              <div className="space-y-4">
                <h4 className="font-medium text-surface-900">Duración y Auto-salida</h4>
                <Input {...form.register('maxVisitDurationHours', { valueAsNumber: true })} label="Máx. horas visita" type="number" min={1} max={24} error={form.formState.errors.maxVisitDurationHours?.message} />
                <Switch checked={form.watch('autoCheckoutEnabled')} onCheckedChange={v => form.setValue('autoCheckoutEnabled', v)} label="Auto check-out" description="Salida automática" />
                <Input {...form.register('autoCheckoutTime')} label="Hora auto check-out" type="time" disabled={!form.watch('autoCheckoutEnabled')} error={form.formState.errors.autoCheckoutTime?.message} />
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="font-medium text-surface-900">Credenciales</h4>
              <Switch checked={form.watch('badgePrintingEnabled')} onCheckedChange={v => form.setValue('badgePrintingEnabled', v)} label="Imprimir badges" description="Genera credenciales con QR" />
            </div>
          </CardContent>
          <CardFooter><Button type="submit" loading={saving}><Save className="w-4 h-4 mr-2" />Guardar</Button></CardFooter>
        </Card>
      )
    case 'notifications':
      return (
        <Card>
          <CardHeader><CardTitle>Notificaciones</CardTitle><CardDescription>Cuándo notificar a anfitriones</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <Switch checked={form.watch('notifyHostOnArrival')} onCheckedChange={v => form.setValue('notifyHostOnArrival', v)} label="Notificar llegada" description="Email/SMS/push al llegar" />
            <Switch checked={form.watch('notifyHostOnDeparture')} onCheckedChange={v => form.setValue('notifyHostOnDeparture', v)} label="Notificar salida" description="Notificación al salir" />
          </CardContent>
          <CardFooter><Button type="submit" loading={saving}><Save className="w-4 h-4 mr-2" />Guardar</Button></CardFooter>
        </Card>
      )
    case 'compliance':
      return (
        <Card>
          <CardHeader><CardTitle>Cumplimiento Colombia</CardTitle><CardDescription>Ley 1581, Circulares Superfinanciera</CardDescription></CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-primary-50 border border-primary-100 rounded-lg p-4">
              <h4 className="font-medium text-primary-900 mb-2 flex items-center gap-2"><Shield className="w-5 h-5" />Ley 1581 de 2012</h4>
              <ul className="text-sm text-primary-800 space-y-1">
                <li>• Consentimiento informado</li>
                <li>• Derecho a conocer, actualizar, rectificar</li>
                <li>• Retención máx. según finalidad (7 años)</li>
                <li>• Medidas de seguridad técnicas/organizativas</li>
                <li>• Registro Nacional de Bases de Datos</li>
              </ul>
            </div>
            <div className="space-y-4">
              <h4 className="font-medium text-surface-900">Retención de Datos</h4>
              <Controller
                name="dataRetentionDays"
                control={form.control}
                rules={{ required: 'Seleccione período', min: { value: 30, message: 'Mínimo 30 días' }, max: { value: 2555, message: 'Máximo 7 años' } }}
                render={({ field }) => (
                  <Select
                    label="Período retención"
                    options={RETENTION_OPTIONS}
                    error={form.formState.errors.dataRetentionDays?.message}
                    value={String(field.value)}
                    onChange={v => field.onChange(Number(v))}
                  />
                )}
              />
              <p className="text-sm text-surface-500">Ley 1581: conservar solo lo necesario. Para auditorías (Circular 007), mín. 3 años.</p>
            </div>
            <div className="bg-warning-50 border border-warning-100 rounded-lg p-4">
              <h4 className="font-medium text-warning-900 mb-2 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77-1.333.192 3 1.732 3z"/></svg>
                Circulares Superfinanciera
              </h4>
              <ul className="text-sm text-warning-800 space-y-1">
                <li>• Circular 007: Gobierno TI y Seguridad</li>
                <li>• Circular 012: Ciberseguridad y Riesgos</li>
                <li>• Circular 014: Continuidad del Negocio</li>
                <li>• Logs inmutables y auditables</li>
                <li>• Reportes mensuales incidentes</li>
              </ul>
            </div>
          </CardContent>
          <CardFooter><Button type="submit" loading={saving}><Save className="w-4 h-4 mr-2" />Guardar</Button></CardFooter>
        </Card>
      )
    case 'appearance':
      return (
        <Card>
          <CardHeader><CardTitle>Apariencia</CardTitle><CardDescription>Personalice kiosco y portal</CardDescription></CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h4 className="font-medium text-surface-900">Tema de Colores</h4>
              <div className="grid grid-cols-5 gap-3">
                {(['primary','blue','emerald','violet','amber'] as ThemeName[]).map((t) => (
                  <button key={t} type="button" aria-label={`Tema ${t}`} onClick={() => { form.setValue('theme', t); applyTheme(t) }} style={{ backgroundColor: THEME_PALETTES[t][500] }} className={`h-12 rounded-lg border-2 transition-shadow ${form.watch('theme')===t ? 'border-surface-900 ring-2 ring-surface-900 ring-offset-2' : 'border-surface-200 hover:border-surface-300'}`} />
                ))}
              </div>
              <p className="text-sm text-surface-500">El color se aplica al guardar y se mantiene por sede.</p>
            </div>
            <div className="space-y-4">
              <h4 className="font-medium text-surface-900">Logo</h4>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-surface-100 rounded-lg flex items-center justify-center border-2 border-dashed border-surface-300"><Building2 className="w-10 h-10 text-surface-400" /></div>
                <div><Button variant="secondary">Subir Logo</Button><p className="text-sm text-surface-500 mt-1">PNG/SVG, máx. 2MB, 1:1</p></div>
              </div>
            </div>
          </CardContent>
          <CardFooter><Button type="submit" loading={saving}><Save className="w-4 h-4 mr-2" />Guardar</Button></CardFooter>
        </Card>
      )
    case 'advanced':
      return (
        <Card>
          <CardHeader><CardTitle>Avanzado</CardTitle><CardDescription>Opciones para administradores técnicos</CardDescription></CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h4 className="font-medium text-surface-900">API Key</h4>
              <div className="bg-surface-50 rounded-lg p-4">
                <p className="text-sm text-surface-600 mb-3">Clave para integraciones externas</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input value="vst_live_••••••••••••••••" readOnly className="sm:flex-1 font-mono" />
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542 7z"/></svg></Button>
                    <Button variant="ghost" size="sm"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029"/></svg></Button>
                    <Button variant="secondary" size="sm" className="flex-1 sm:flex-none">Regenerar</Button>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="font-medium text-surface-900">Webhooks</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input placeholder="URL check-in webhook" />
                <Input placeholder="URL check-out webhook" />
                <Input placeholder="URL pre-registro webhook" />
                <Input placeholder="URL alerta seguridad webhook" />
              </div>
            </div>
            <div className="border-t border-surface-200 pt-6">
              <h4 className="font-medium text-danger-600 mb-4 flex items-center gap-2"><Trash2 className="w-5 h-5" />Zona de Peligro</h4>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <p className="font-medium text-surface-900">Eliminar Sede</p>
                  <p className="text-sm text-surface-500">Elimina permanentemente todos los datos. Irreversible.</p>
                </div>
                <Button type="button" variant="danger" onClick={onDeleteSite} className="w-full sm:w-auto">Eliminar Sede</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )
    default:
      return null
  }
}

const buildValues = (site: any) => ({
  name: site.name, address: site.address, city: site.city, timezone: site.timezone,
  requirePhoto: site.settings?.requirePhoto ?? true,
  requireDocument: site.settings?.requireDocument ?? true,
  maxVisitDurationHours: site.settings?.maxVisitDurationHours ?? 8,
  autoCheckoutEnabled: site.settings?.autoCheckoutEnabled ?? true,
  autoCheckoutTime: site.settings?.autoCheckoutTime ?? '18:00',
  dataRetentionDays: site.settings?.dataRetentionDays ?? 365,
  notifyHostOnArrival: site.settings?.notifyHostOnArrival ?? true,
  notifyHostOnDeparture: site.settings?.notifyHostOnDeparture ?? true,
  badgePrintingEnabled: site.settings?.badgePrintingEnabled ?? true,
  theme: site.settings?.theme ?? DEFAULT_THEME,
})

export function SettingsPage() {
  const { currentSite, setCurrentSite, sites, setSites } = useAppStore()
  const [activeSection, setActiveSection] = useState('general')
  const [saving, setSaving] = useState(false)
  const [confirmDeleteSite, setConfirmDeleteSite] = useState(false)
  const [deletingSite, setDeletingSite] = useState(false)
  const [showCreateSite, setShowCreateSite] = useState(false)
  const [creatingSite, setCreatingSite] = useState(false)
  const emptyNewSite = { name: '', address: '', city: '', timezone: 'America/Bogota' }
  const [newSite, setNewSite] = useState(emptyNewSite)

  const handleCreateSite = async () => {
    if (!newSite.name.trim() || newSite.address.trim().length < 5 || !newSite.city.trim()) {
      toast.error('Complete nombre, dirección (mín. 5 caracteres) y ciudad')
      return
    }
    setCreatingSite(true)
    try {
      const res = await api.createSite(newSite)
      if (res.success && res.data) {
        setSites([...sites, res.data])
        setCurrentSite(res.data)
        toast.success('Sede creada')
        setShowCreateSite(false)
        setNewSite(emptyNewSite)
      } else {
        toast.error(res.error?.message || 'No se pudo crear la sede')
      }
    } catch {
      toast.error('No se pudo crear la sede')
    } finally {
      setCreatingSite(false)
    }
  }

  const form = useForm<any>({
    resolver: zodResolver(z.object({
      name: z.string().min(2), address: z.string().min(5), city: z.string().min(2), timezone: z.string().min(1),
      requirePhoto: z.boolean(), requireDocument: z.boolean(), maxVisitDurationHours: z.number().min(1).max(24),
      autoCheckoutEnabled: z.boolean(), autoCheckoutTime: z.string().min(1), dataRetentionDays: z.number().min(30).max(2555),
      notifyHostOnArrival: z.boolean(), notifyHostOnDeparture: z.boolean(), badgePrintingEnabled: z.boolean(),
      theme: z.string(),
    })),
    defaultValues: currentSite ? buildValues(currentSite) : {},
  })

  // Recarga el formulario al cambiar de sede.
  useEffect(() => { if (currentSite) form.reset(buildValues(currentSite)) }, [currentSite?.id])

  // Al salir sin guardar, revierte una vista previa de tema no guardada.
  useEffect(() => () => {
    applyTheme((useAppStore.getState().currentSite?.settings as { theme?: string } | undefined)?.theme)
  }, [])

  const handleSave = async (data: any) => {
    if (!currentSite) return
    setSaving(true)
    try {
      const settings = {
        ...currentSite.settings,
        requirePhoto: data.requirePhoto,
        requireDocument: data.requireDocument,
        maxVisitDurationHours: data.maxVisitDurationHours,
        autoCheckoutEnabled: data.autoCheckoutEnabled,
        autoCheckoutTime: data.autoCheckoutTime,
        dataRetentionDays: data.dataRetentionDays,
        notifyHostOnArrival: data.notifyHostOnArrival,
        notifyHostOnDeparture: data.notifyHostOnDeparture,
        badgePrintingEnabled: data.badgePrintingEnabled,
        theme: data.theme,
      }
      const res = await api.updateSite(currentSite.id, { name: data.name, address: data.address, city: data.city, timezone: data.timezone, settings })
      if (res.success && res.data) {
        setCurrentSite(res.data)
        setSites(sites.map(s => (s.id === res.data!.id ? res.data! : s)))
        toast.success('Configuración guardada')
      } else {
        toast.error(res.error?.message || 'Error guardando')
      }
    } catch { toast.error('Error guardando') } finally { setSaving(false) }
  }

  const handleDeleteSite = () => setConfirmDeleteSite(true)

  const doDeleteSite = async () => {
    if (!currentSite) return
    setDeletingSite(true)
    try {
      const res = await api.deleteSite(currentSite.id)
      if (res.success) {
        const remaining = sites.filter(s => s.id !== currentSite.id)
        setSites(remaining)
        setCurrentSite(remaining[0] || null)
        toast.success('Sede eliminada')
      } else {
        toast.error(res.error?.message || 'No se pudo eliminar la sede')
      }
    } finally {
      setDeletingSite(false)
      setConfirmDeleteSite(false)
    }
  }

  if(!currentSite) return <div className="flex flex-col items-center justify-center h-64 text-center"><h2 className="text-2xl font-bold text-surface-900 mb-2">Seleccione una sede</h2><p className="text-surface-500">Use el menú lateral</p></div>

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-surface-900">Configuración</h1><p className="text-surface-500 mt-1">Gestione la configuración de: {currentSite.name}</p></div>
        <div className="flex items-center gap-2">
          <Select value={currentSite.id} onChange={v => { const s = sites.find(x => x.id === v); if (s) setCurrentSite(s) }} options={sites.map(s => ({value: s.id, label: s.name}))} className="w-56" />
          <Button type="button" variant="secondary" onClick={() => setShowCreateSite(true)} className="whitespace-nowrap"><Plus className="w-4 h-4 mr-1" aria-hidden="true" />Nueva sede</Button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="lg:col-span-1"><Card><nav className="p-2" aria-label="Secciones"><ul className="space-y-1">{sections.map(sec => (<li key={sec.id}><button onClick={()=>setActiveSection(sec.id)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-surface-600 hover:bg-surface-100 hover:text-surface-900" aria-current={activeSection===sec.id?'page':undefined}><sec.icon className="w-5 h-5 text-surface-400" />{sec.label}</button></li>))}</ul></nav></Card></aside>
        <div className="lg:col-span-3">
          <form onSubmit={form.handleSubmit(handleSave, () => toast.error('Revise los campos marcados en rojo antes de guardar'))} className="space-y-6">
            {renderSection(activeSection, form, saving, handleDeleteSite)}
          </form>
        </div>
      </div>
      <ConfirmDialog isOpen={confirmDeleteSite} onClose={() => setConfirmDeleteSite(false)} onConfirm={doDeleteSite} title="Eliminar sede" message={`¿Eliminar la sede "${currentSite?.name || ''}"? Esta acción no se puede deshacer.`} confirmText="Eliminar" variant="danger" loading={deletingSite} />

      <Modal isOpen={showCreateSite} onClose={() => setShowCreateSite(false)} title="Nueva sede" description="Cree una nueva sede. Podrá ajustar el resto de opciones después de crearla." size="md">
        <div className="space-y-4">
          <Input label="Nombre" value={newSite.name} onChange={e => setNewSite(s => ({ ...s, name: e.target.value }))} placeholder="Sede Centro" />
          <Input label="Dirección" value={newSite.address} onChange={e => setNewSite(s => ({ ...s, address: e.target.value }))} placeholder="Calle 10 # 5-20" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Ciudad" value={newSite.city} onChange={e => setNewSite(s => ({ ...s, city: e.target.value }))} placeholder="Bogotá" />
            <Select label="Zona horaria" options={TIMEZONES} value={newSite.timezone} onChange={v => setNewSite(s => ({ ...s, timezone: v }))} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowCreateSite(false)} disabled={creatingSite}>Cancelar</Button>
            <Button variant="primary" onClick={handleCreateSite} loading={creatingSite}><Plus className="w-4 h-4 mr-1" aria-hidden="true" />Crear sede</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}