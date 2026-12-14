import { useEffect, useState } from 'react'
import { Mail, Save, Send } from 'lucide-react'
import { api, type MailConfigPublic } from '@/services/api'
import { useAppStore } from '@/context/store'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { toast } from 'sonner'

const SOURCE_BADGE: Record<MailConfigPublic['source'], { text: string; cls: string }> = {
  db: { text: 'Activo — configurado en este panel', cls: 'bg-success-50 text-success-700 border-success-100' },
  env: { text: 'Activo — variables de entorno del servidor', cls: 'bg-success-50 text-success-700 border-success-100' },
  none: { text: 'Inactivo — los correos se registran pero no se entregan', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
}

export function MailSettingsPanel() {
  const currentUser = useAppStore(s => s.currentUser)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [config, setConfig] = useState<MailConfigPublic | null>(null)
  const [testTo, setTestTo] = useState('')

  const [host, setHost] = useState('')
  const [port, setPort] = useState('587')
  const [secure, setSecure] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [from, setFrom] = useState('')
  const [enabled, setEnabled] = useState(false)

  const apply = (c: MailConfigPublic) => {
    setConfig(c)
    setHost(c.host)
    setPort(String(c.port))
    setSecure(c.secure)
    setUsername(c.username)
    setFrom(c.from)
    setEnabled(c.enabled)
    setPassword('')
  }

  useEffect(() => {
    let active = true
    api.getMailConfig()
      .then(res => { if (active && res.data) apply(res.data) })
      .catch(() => toast.error('No se pudo cargar la configuración de correo'))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => { if (!testTo && currentUser?.email) setTestTo(currentUser.email) }, [currentUser, testTo])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await api.saveMailConfig({
        host: host.trim(),
        port: Number(port) || 587,
        secure,
        username: username.trim(),
        from: from.trim(),
        enabled,
        password: password.length > 0 ? password : undefined,
      })
      if (res.data) { apply(res.data); toast.success('Configuración de correo guardada') }
    } catch {
      toast.error('No se pudo guardar la configuración')
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    const to = testTo.trim()
    if (!to) { toast.error('Indique un correo de destino para la prueba'); return }
    setTesting(true)
    try {
      const res = await api.sendTestEmail(to)
      const r = res.data
      if (r?.delivered) toast.success(`Correo de prueba enviado a ${to}`)
      else if (r?.error) toast.error(`No se pudo enviar: ${r.error}`)
      else toast.warning('Sin SMTP configurado: el correo se registró pero no se entregó. Active y guarde la configuración.')
    } catch {
      toast.error('No se pudo enviar el correo de prueba')
    } finally {
      setTesting(false)
    }
  }

  const badge = config ? SOURCE_BADGE[config.source] : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Mail className="w-5 h-5 text-surface-400" />Correo (SMTP)</CardTitle>
        <CardDescription>Servidor de correo saliente para los avisos de check-in (aviso al anfitrión y QR de salida al visitante).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {loading ? (
          <p className="text-surface-500">Cargando…</p>
        ) : (
          <>
            {badge && (
              <div className={`text-sm rounded-lg border px-3 py-2 ${badge.cls}`}>{badge.text}</div>
            )}

            <Switch
              label="Activar envío por SMTP"
              description="Si está desactivado, se usa el servidor definido por variables de entorno (si existe) o se registra sin entregar."
              checked={enabled}
              onCheckedChange={setEnabled}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <Input label="Servidor (host)" value={host} onChange={e => setHost(e.target.value)} placeholder="smtp.gmail.com" />
              </div>
              <Input label="Puerto" type="number" value={port} onChange={e => setPort(e.target.value)} placeholder="587" />
            </div>

            <Switch
              label="Conexión segura (SSL/TLS directo)"
              description="Actívelo solo para el puerto 465. Para 587 (STARTTLS) déjelo desactivado."
              checked={secure}
              onCheckedChange={setSecure}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Usuario" value={username} onChange={e => setUsername(e.target.value)} placeholder="tu-correo@gmail.com" autoComplete="off" />
              <Input
                label="Contraseña"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={config?.hasPassword ? '•••••••• (sin cambios)' : 'Clave de aplicación'}
                helperText={config?.hasPassword ? 'Déjela en blanco para conservar la actual.' : 'Para Gmail, use una “clave de aplicación”, no la contraseña normal.'}
                autoComplete="new-password"
              />
            </div>

            <Input label="Remitente (From)" value={from} onChange={e => setFrom(e.target.value)} placeholder="VisitApp <tu-correo@gmail.com>" helperText="Con Gmail debe coincidir con el usuario autenticado." />

            <div className="border-t border-surface-200 pt-4">
              <p className="font-medium text-surface-900 mb-2">Correo de prueba</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input className="sm:flex-1" type="email" value={testTo} onChange={e => setTestTo(e.target.value)} placeholder="destino@ejemplo.com" aria-label="Correo de destino de la prueba" />
                <Button type="button" variant="secondary" onClick={handleTest} loading={testing} className="w-full sm:w-auto"><Send className="w-4 h-4 mr-2" />Enviar prueba</Button>
              </div>
              <p className="text-sm text-surface-500 mt-2">Guarde los cambios antes de probar: la prueba usa la configuración ya guardada.</p>
            </div>
          </>
        )}
      </CardContent>
      <CardFooter>
        <Button type="button" onClick={handleSave} loading={saving} disabled={loading}><Save className="w-4 h-4 mr-2" />Guardar</Button>
      </CardFooter>
    </Card>
  )
}
