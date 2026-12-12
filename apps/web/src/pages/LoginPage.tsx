import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Building2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/services/api'
import { useAppStore } from '@/context/store'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

const loginSchema = z.object({
  email: z.string().email('Correo inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
})
type LoginForm = z.infer<typeof loginSchema>

export function LoginPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginForm) => {
    setLoading(true)
    try {
      const res = await api.login(data.email, data.password)
      if (!res.success || !res.data) {
        toast.error(res.error?.message || 'No se pudo iniciar sesión')
        return
      }
      const { user, tokens } = res.data
      useAppStore.getState().setAuth(user, tokens.accessToken, tokens.refreshToken)

      // Carga las sedes y selecciona la primera del usuario.
      const sitesRes = await api.getSites()
      if (sitesRes.success && sitesRes.data) {
        useAppStore.getState().setSites(sitesRes.data)
        const site = sitesRes.data.find(s => s.id === user.siteIds[0]) || sitesRes.data[0]
        if (site) useAppStore.getState().setCurrentSite(site)
      }

      toast.success(`Bienvenido, ${user.name}`)
      navigate('/admin', { replace: true })
    } catch {
      toast.error('Error de conexión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50 px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-primary-600 rounded-2xl flex items-center justify-center mb-4">
            <Building2 className="w-8 h-8 text-white" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-surface-900">VisitApp</h1>
          <p className="text-surface-500 mt-1">Sistema de gestión de visitantes</p>
        </div>

        <Card padding="lg">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <h2 className="text-lg font-semibold text-surface-900">Iniciar sesión</h2>
            <Input
              {...register('email')}
              label="Correo"
              type="email"
              placeholder="admin@empresa.com"
              autoComplete="username"
              error={errors.email?.message}
            />
            <Input
              {...register('password')}
              label="Contraseña"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              error={errors.password?.message}
            />
            <Button type="submit" fullWidth size="lg" loading={loading}>
              <LogIn className="w-5 h-5" aria-hidden="true" />
              Entrar
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
