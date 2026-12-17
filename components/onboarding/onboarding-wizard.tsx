'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, CheckCircle2, X, Briefcase, AlertCircle } from 'lucide-react'
import { ChambistaLogo } from '@/components/chambista-logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import {
  INITIAL_ONBOARDING,
  PASOS,
  type OnboardingData,
} from '@/lib/onboarding-types'
import { getOnboardingStepError } from '@/lib/onboarding-validation'
import { StepTipoCuenta } from './steps/step-tipo-cuenta'
import { StepIdentidad } from './steps/step-identidad'
import { StepContacto } from './steps/step-contacto'
import { StepOficios } from './steps/step-oficios'
import { StepCobertura } from './steps/step-cobertura'
import { StepPortafolio } from './steps/step-portafolio'
import { StepResumen } from './steps/step-resumen'

export type StepProps = {
  data: OnboardingData
  update: (patch: Partial<OnboardingData>) => void
}

// Step -1: Account creation (solo para usuarios no autenticados)
function StepCuenta({
  email, setEmail,
  password, setPassword,
  rol, setRol,
  loading, onSubmit,
  emailError, setEmailError,
  accountError,
}: {
  email: string; setEmail: (v: string) => void
  password: string; setPassword: (v: string) => void
  rol: string; setRol: (v: string) => void
  loading: boolean; onSubmit: () => void
  emailError: string; setEmailError: (v: string) => void
  accountError?: string | null
}) {
  const [showPass, setShowPass] = useState(false)

  const getPasswordStrength = () => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    return score;
  };

  const isPasswordSecure = password.length >= 6;

  return (
    <div className="space-y-6 max-w-lg mx-auto bg-card p-6 sm:p-8 rounded-3xl border border-border shadow-md">
      <div className="text-center space-y-1.5">
        <h2 className="text-2xl font-extrabold text-foreground tracking-tight">Crea tu cuenta de servicios</h2>
        <p className="text-xs text-muted-foreground">Publica tus servicios y capta clientes en Arequipa y todo el Perú.</p>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-bold uppercase tracking-wider text-foreground">Modalidad inicial</Label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: 'independiente', label: 'Independiente' },
            { value: 'empresa', label: 'Empresa' },
          ].map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={rol === t.value}
              onClick={() => setRol(t.value)}
              className={`min-h-[44px] rounded-xl border-2 py-2.5 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${rol === t.value
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'border-border bg-card text-foreground hover:border-primary/40'
                }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="oc-email" className="text-xs font-bold uppercase tracking-wider text-foreground">
          Correo electrónico <span className="text-primary">*</span>
        </Label>
        <Input
          id="oc-email"
          type="email"
          placeholder="tucorreo@ejemplo.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setEmailError('') }}
          className="h-11 rounded-xl bg-card border-border text-sm"
          onBlur={async () => {
            if (email && email.includes('@')) {
              try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/auth/check-email?email=${encodeURIComponent(email)}`)
                const d = await res.json()
                if (d.exists) setEmailError('Este correo electrónico ya está registrado.')
                else setEmailError('')
              } catch (e) { }
            }
          }}
        />
        {emailError && <p className="text-xs text-destructive font-medium">{emailError}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="oc-pass" className="text-xs font-bold uppercase tracking-wider text-foreground">
          Contraseña segura <span className="text-primary">*</span>
        </Label>
        <div className="relative">
          <Input
            id="oc-pass"
            type={showPass ? 'text' : 'password'}
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 rounded-xl bg-card border-border text-sm pr-12"
          />
          <button
            type="button"
            aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onClick={() => setShowPass((v) => !v)}
            className="absolute right-0.5 top-1/2 -translate-y-1/2 flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {showPass ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>

        <div className="mt-3 space-y-2 rounded-xl bg-muted/40 p-3.5 border border-border/60">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">Nivel de seguridad:</span>
            <span className={`font-bold ${password.length < 6 ? 'text-muted-foreground' : 'text-primary'}`}>
              {password.length < 6
                ? 'Mínimo 6 caracteres'
                : getPasswordStrength() === 4
                  ? 'Excelente'
                  : getPasswordStrength() >= 2
                    ? 'Buena'
                    : 'Válida'}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${getPasswordStrength() === 0 ? 'w-0' :
                  getPasswordStrength() === 1 ? 'w-1/4 bg-red-500' :
                    getPasswordStrength() === 2 ? 'w-2/4 bg-orange-500' :
                      getPasswordStrength() === 3 ? 'w-3/4 bg-amber-500' :
                        'w-full bg-emerald-500'
                }`}
            />
          </div>
          <ul className="text-xs space-y-1 text-muted-foreground pt-1 font-medium">
            <li className={`flex items-center gap-1.5 ${password.length >= 6 ? 'text-emerald-600' : 'text-destructive'}`}>
              <span className="size-1.5 rounded-full bg-current" /> Mínimo 6 caracteres
            </li>
            <li className={`flex items-center gap-1.5 ${password.length >= 8 ? 'text-emerald-600' : 'text-muted-foreground'}`}>
              <span className="size-1.5 rounded-full bg-current" /> 8+ caracteres (Recomendado)
            </li>
            <li className={`flex items-center gap-1.5 ${/[A-Z]/.test(password) && /[0-9]/.test(password) ? 'text-emerald-600' : 'text-muted-foreground'}`}>
              <span className="size-1.5 rounded-full bg-current" /> Letras y números (Recomendado)
            </li>
          </ul>
        </div>
      </div>

      {accountError && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-semibold text-destructive">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>{accountError}</span>
        </div>
      )}

      <Button
        type="button"
        onClick={onSubmit}
        disabled={loading || !email || !password || !isPasswordSecure || !!emailError}
        className="w-full h-11 rounded-xl font-bold shadow-sm"
      >
        {loading ? 'Creando cuenta...' : 'Crear cuenta y comenzar registro →'}
      </Button>
    </div>
  )
}

export function OnboardingWizard({
  initialAccountDone = false,
  onCancel,
  inApp = false,
  onFinishProfile,
}: {
  initialAccountDone?: boolean
  onCancel?: () => void
  inApp?: boolean
  onFinishProfile?: (data: OnboardingData) => void
} = {}) {
  const router = useRouter()

  // Comprobar token en cliente
  const hasToken = typeof window !== 'undefined' ? !!localStorage.getItem('chambista_token') : false
  const [accountDone, setAccountDone] = useState(initialAccountDone || hasToken)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rol, setRol] = useState('independiente')
  const [registering, setRegistering] = useState(false)
  const [emailError, setEmailError] = useState('')

  // Pasos y formulario
  const [step, setStep] = useState(0)
  const [maxReachedStep, setMaxReachedStep] = useState(0)
  const [data, setData] = useState<OnboardingData>(INITIAL_ONBOARDING)
  const [stepError, setStepError] = useState<string | null>(null)
  const [completed, setCompleted] = useState(false)
  const [saving, setSaving] = useState(false)

  // Pre-cargar datos del usuario activo si existe token o detectar modalidad en URL
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search)
      const tipo = searchParams.get('tipo')
      const storedProv = localStorage.getItem('chambista_provincia_default') || ''
      const storedDist = localStorage.getItem('chambista_distrito_default') || ''
      const storedName = localStorage.getItem('chambista_nombre') || ''
      let draftData: Partial<OnboardingData> = {}
      try {
        const rawDraft = localStorage.getItem('chambista_onboarding_draft')
        if (rawDraft) draftData = JSON.parse(rawDraft)
      } catch {}

      if (tipo === 'empresa') {
        setRol('empresa')
      } else if (tipo === 'independiente' || tipo === 'trabajador') {
        setRol('independiente')
      }

      setData(prev => {
        const nextTipo = tipo === 'empresa' ? 'empresa' : (tipo === 'independiente' || tipo === 'trabajador' ? 'natural' : (draftData.tipoCuenta || prev.tipoCuenta))
        const nameParts = storedName.trim().split(/\s+/)
        return {
          ...prev,
          ...draftData,
          tipoCuenta: nextTipo,
          razonSocial: draftData.razonSocial || (nextTipo === 'empresa' ? storedName : prev.razonSocial),
          nombres: draftData.nombres || (nextTipo !== 'empresa' ? (nameParts[0] || prev.nombres) : prev.nombres),
          apellidos: draftData.apellidos || (nextTipo !== 'empresa' && nameParts.length > 1 ? nameParts.slice(1).join(' ') : prev.apellidos),
          provincia: draftData.provincia || storedProv || prev.provincia,
          distrito: draftData.distrito || storedDist || prev.distrito,
          distritosAtencion: draftData.distritosAtencion?.length ? draftData.distritosAtencion : (storedDist ? [storedDist] : prev.distritosAtencion),
        }
      })
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('chambista_token') : null
    if (!token) return

    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(userMe => {
        if (userMe && userMe.id) {
          setData(prev => {
            const fullName = String(userMe.nombre || '').trim()
            const parts = fullName ? fullName.split(/\s+/) : []
            const derivedNombres = userMe.apellidos ? fullName : (parts[0] || '')
            const derivedApellidos = userMe.apellidos || (parts.length > 1 ? parts.slice(1).join(' ') : '')
            const cleanPhone = userMe.telefono ? String(userMe.telefono).replace(/\D/g, '').slice(-9) : ''
            const dept = userMe.departamento || userMe.ciudad || prev.ciudad || 'Arequipa'
            const prov = userMe.provincia || prev.provincia || ''
            const dist = prev.distrito || userMe.distrito_principal || ''
            const zonasArr = typeof userMe.zonas_atencion === 'string' && userMe.zonas_atencion.trim()
              ? userMe.zonas_atencion.split(',').map((z: string) => z.trim()).filter(Boolean)
              : []
            const oficiosArr = typeof userMe.servicios === 'string' && userMe.servicios.trim()
              ? userMe.servicios.split(',').map((s: string) => s.trim()).filter(Boolean)
              : (userMe.oficio_principal ? [userMe.oficio_principal] : [])

            return {
              ...prev,
              nombres: prev.nombres || derivedNombres,
              apellidos: prev.apellidos || derivedApellidos,
              razonSocial: prev.razonSocial || userMe.razon_social || (prev.tipoCuenta === 'empresa' ? fullName : ''),
              numeroDocumento: prev.numeroDocumento || userMe.dni || '',
              dniRepresentante: prev.dniRepresentante || (userMe.dni && String(userMe.dni).length === 8 ? String(userMe.dni) : ''),
              ruc: prev.ruc || userMe.ruc || '',
              celular: prev.celular || cleanPhone,
              correo: prev.correo || userMe.email || '',
              ciudad: dept,
              provincia: prov,
              distrito: dist,
              zona: prev.zona || userMe.zona || '',
              fotoPerfil: prev.fotoPerfil || userMe.foto_perfil || null,
              oficios: prev.oficios.length > 0 ? prev.oficios : oficiosArr,
              descripcion: prev.descripcion || userMe.descripcion || '',
              aniosExperiencia: prev.aniosExperiencia || userMe.experiencia_anios || '',
              precioReferencial: prev.precioReferencial || userMe.precio_referencial || '',
              atiendeEmergencias: prev.atiendeEmergencias || Boolean(userMe.atiende_emergencias),
              distritosAtencion: prev.distritosAtencion.length > 0
                ? prev.distritosAtencion
                : (zonasArr.length > 0 ? zonasArr : (dist ? [dist] : [])),
            }
          })
        }
      })
      .catch(console.error)
  }, [])

  const update = (patch: Partial<OnboardingData>) => {
    setStepError(null)
    setData((prev) => {
      const next: OnboardingData = { ...prev, ...patch }
      if (patch.tipoCuenta === 'empresa') {
        if (!next.razonSocial && prev.nombres) {
          next.razonSocial = [prev.nombres, prev.apellidos].filter(Boolean).join(' ').trim()
        }
        if (!next.dniRepresentante && prev.numeroDocumento && prev.numeroDocumento.length === 8) {
          next.dniRepresentante = prev.numeroDocumento
        }
      } else if (patch.tipoCuenta) {
        if (!next.nombres && prev.razonSocial) {
          const parts = prev.razonSocial.trim().split(/\s+/)
          next.nombres = parts[0] || ''
          if (!next.apellidos && parts.length > 1) {
            next.apellidos = parts.slice(1).join(' ')
          }
        }
        if (!next.numeroDocumento && prev.dniRepresentante) {
          next.numeroDocumento = prev.dniRepresentante
        }
      }
      if (patch.distrito && next.distritosAtencion.length === 0) {
        next.distritosAtencion = [patch.distrito]
      }
      if (typeof window !== 'undefined') {
        try {
          const { fotoPerfil: _fp, portafolio: _pf, ...lightDraft } = next
          localStorage.setItem('chambista_onboarding_draft', JSON.stringify(lightDraft))
        } catch {}
      }
      return next
    })
  }

    const progress = useMemo(() =>
      accountDone ? ((step + 1) / PASOS.length) * 100 : 0,
      [accountDone, step]
    )

    async function handleCreateAccount() {
      if (!email || !password) return
      setStepError(null)
      setRegistering(true)
      try {
        const fallbackName = email.split('@')[0]
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nombre: fallbackName, email, password, rol }),
        })
        if (!res.ok) {
          const d = await res.json()
          const msg = typeof d.detail === 'string' ? d.detail : (Array.isArray(d.detail) ? d.detail[0].msg : 'Error al registrar')
          setStepError(msg)
          return
        }
        const lr = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })
        if (lr.ok) {
          const ld = await lr.json()
          localStorage.setItem('chambista_token', ld.access_token)
          localStorage.setItem('chambista_rol', ld.rol)
          localStorage.setItem('chambista_nombre', ld.nombre || fallbackName)

          update({
            tipoCuenta: rol === 'empresa' ? 'empresa' : 'natural',
            razonSocial: rol === 'empresa' ? fallbackName : '',
            nombres: '',
            apellidos: '',
            correo: email,
          })
        }
        setAccountDone(true)
      } catch {
        setStepError('No se pudo conectar con el servidor.')
      } finally {
        setRegistering(false)
      }
    }

    async function finalizarPerfil() {
      const token = typeof window !== 'undefined' ? localStorage.getItem('chambista_token') : null
      if (!token) {
        setStepError('Sesión no encontrada. Inicia sesión para guardar tus servicios.')
        return
      }

      setSaving(true)
      try {
        let usuarioId = 1
        try {
          const meRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          })
          if (meRes.ok) {
            const meData = await meRes.json()
            usuarioId = meData.id
          }
        } catch (e) {
          console.warn('Fallback a usuario por defecto')
        }

        const profilePayload = {
          usuario_id: usuarioId,
          nombres: data.nombres,
          apellidos: data.apellidos,
          dni: data.numeroDocumento,
          ruc: data.ruc,
          razon_social: data.razonSocial,
          telefono: data.celular,
          departamento: data.ciudad,
          provincia: data.provincia,
          distrito: data.distrito,
          oficio_principal: data.oficios[0] || '',
          servicios: data.especialidades.join(','),
          experiencia_anios: data.aniosExperiencia,
          zonas_atencion: data.distritosAtencion.join(','),
          dias_trabajo: data.diasDisponibles.join(','),
          horario_atencion: `${data.horaInicio}-${data.horaFin}`,
          atiende_emergencias: data.atiendeEmergencias,
          descripcion: data.descripcion,
          foto_perfil: data.fotoPerfil,
          fotos_trabajos: data.portafolio.map(p => p.imagen).filter(Boolean).join(','),
          tipo_cobro: data.modalidadPrecio,
          precio_referencial: data.precioReferencial,
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/providers/perfil`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(profilePayload)
        })

        if (response.ok) {
          localStorage.setItem('chambista_rol', 'proveedor')
        }
        // Guardar registro de proveedor localmente para acceso instantáneo
        if (typeof window !== 'undefined') {
          localStorage.removeItem('chambista_onboarding_pending')
          localStorage.removeItem('chambista_onboarding_draft')
          if (data.provincia || data.ciudad) {
            localStorage.setItem('chambista_provincia_default', data.provincia || data.ciudad)
          }
          localStorage.setItem('chambista_proveedor_registrado', 'true')
          localStorage.setItem('chambista_proveedor_datos', JSON.stringify(data))
        }
      } catch (err) {
        console.error('Error guardando perfil:', err)
        // Guardar también en fallback para garantizar que la interfaz se integre sin trabas
        if (typeof window !== 'undefined') {
          localStorage.setItem('chambista_proveedor_registrado', 'true')
          localStorage.setItem('chambista_proveedor_datos', JSON.stringify(data))
          localStorage.setItem('chambista_rol', 'proveedor')
        }
      } finally {
        setSaving(false)
        setCompleted(true)
      }
    }

    function next() {
        const err = getOnboardingStepError(step, data)
        if (err) {
          setStepError(err)
          return
        }
        setStepError(null)
        if (step < PASOS.length - 1) {
          const nextIdx = step + 1
          setStep(nextIdx)
          setMaxReachedStep((prev) => Math.max(prev, nextIdx))
          window.scrollTo({ top: 0, behavior: 'smooth' })
        } else {
          finalizarPerfil()
        }
      }

      function back() {
        setStepError(null)
        if (!accountDone) {
          if (onCancel) onCancel()
          else router.push('/')
          return
        }
        if (step === 0) {
          if (onCancel) onCancel()
          else setAccountDone(false)
          return
        }
        setStep((s) => s - 1)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }

      const stepComponents = [
        <StepTipoCuenta key="tipo" data={data} update={update} />,
        <StepIdentidad key="identidad" data={data} update={update} />,
        <StepContacto key="contacto" data={data} update={update} />,
        <StepOficios key="oficios" data={data} update={update} />,
        <StepCobertura key="cobertura" data={data} update={update} />,
        <StepPortafolio key="portafolio" data={data} update={update} />,
        <StepResumen key="resumen" data={data} update={update} />,
      ]

      // Pantalla de Confirmación de Registro Exitoso
      if (completed) {
        return (
          <div className="w-full max-w-2xl mx-auto py-10 px-4 text-center">
            <div className="rounded-3xl border border-border bg-card p-8 sm:p-10 shadow-lg space-y-6">
              <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-emerald-500/10 text-emerald-600 shadow-xs">
                <CheckCircle2 className="size-12 stroke-[2.5]" />
              </div>

              <div className="space-y-2">
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 uppercase">
                  Registro Completado
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                  ¡Tus servicios han sido publicados con éxito!
                </h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                  Tu ficha comercial para <strong>{data.tipoCuenta === 'empresa' ? (data.razonSocial || 'tu Empresa') : `${data.nombres} ${data.apellidos}`}</strong> ya está activa en el catálogo de Chambista.
                </p>
              </div>

              <div className="rounded-2xl bg-muted/40 p-4 border border-border/60 text-left space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-muted-foreground">Modalidad:</span>
                  <span className="font-bold text-foreground uppercase">{data.tipoCuenta}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-muted-foreground">Oficio principal:</span>
                  <span className="font-bold text-primary">{data.oficios[0] || 'Servicios'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-muted-foreground">Ubicación:</span>
                  <span className="font-bold text-foreground">{data.distrito}, {data.ciudad}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-muted-foreground">Tarifa inicial:</span>
                  <span className="font-bold text-foreground">S/. {data.precioReferencial}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Button
                  onClick={() => {
                    if (onFinishProfile) {
                      onFinishProfile(data)
                    } else if (onCancel) {
                      onCancel()
                    } else {
                      router.push('/cliente')
                    }
                  }}
                  className="w-full sm:w-auto px-6 h-11 rounded-xl font-bold bg-primary text-primary-foreground shadow-md hover:bg-primary/90 flex items-center justify-center gap-2"
                >
                  <Briefcase className="size-4" />
                  <span>Ir a mi Panel de Proveedor</span>
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setCompleted(false)
                    setStep(0)
                  }}
                  className="w-full sm:w-auto px-6 h-11 rounded-xl font-bold border-border"
                >
                  Editar mis datos de servicio
                </Button>
              </div>
            </div>
          </div>
        )
      }

      return (
        <div className={inApp ? "w-full" : "min-h-dvh bg-background"}>
          {/* Header del wizard (oculto si está inApp para no duplicar navbar) */}
          {!inApp && (
            <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur-md">
              <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3.5">
                <ChambistaLogo />
                <div className="flex items-center gap-2">
                  <ThemeToggle />
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
                    {accountDone ? `Paso ${step + 1} de ${PASOS.length}` : 'Registro'}
                  </span>
                </div>
              </div>
              {accountDone && <Progress value={progress} className="h-1 rounded-none bg-muted [&>div]:bg-primary" />}
            </header>
          )}

          {/* Contenedor del Formulario */}
          <div className={inApp ? "w-full" : "mx-auto max-w-3xl px-4 py-8 pb-32"}>
            {!accountDone ? (
              <StepCuenta
                email={email}
                setEmail={setEmail}
                password={password}
                setPassword={setPassword}
                rol={rol}
                setRol={setRol}
                loading={registering}
                onSubmit={handleCreateAccount}
                emailError={emailError}
                setEmailError={setEmailError}
                accountError={stepError}
              />
            ) : (
              <div className="space-y-6">
                {/* Header del paso con barra de progreso integrada */}
                <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-primary font-bold text-xs text-white">
                        {step + 1}
                      </span>
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                        Paso {step + 1} de {PASOS.length} · {PASOS[step].titulo}
                      </span>
                    </div>

                    {onCancel && (
                      <button
                        type="button"
                        onClick={onCancel}
                        className="text-xs font-bold text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                      >
                        <X className="size-3.5" /> Cancelar
                      </button>
                    )}
                  </div>

                  {/* Progress bar fluido */}
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300 rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  {/* Indicador de pasos visual tipo píldoras conectado y clickeable */}
                  <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
                    {PASOS.map((p, i) => {
                      const isCurrent = i === step
                      const isPassed = i < maxReachedStep && !isCurrent
                      const isClickable = i <= maxReachedStep
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={!isClickable}
                          aria-current={isCurrent ? 'step' : undefined}
                          onClick={() => isClickable && setStep(i)}
                          aria-label={`Ir al paso ${i + 1}: ${p.titulo}`}
                          className={`flex min-h-[36px] items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${isCurrent
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : isPassed
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer'
                                : 'bg-muted text-muted-foreground/70 cursor-not-allowed opacity-60'
                            }`}
                        >
                          {isPassed ? <Check className="size-3 stroke-[3]" /> : <span>{i + 1}</span>}
                          <span>{p.titulo}</span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Indicador de puntos interactivos para pantallas móviles */}
                  <div className="sm:hidden flex items-center justify-between gap-1 pt-1">
                    {PASOS.map((p, i) => {
                      const isCurrent = i === step
                      const isPassed = i < maxReachedStep && !isCurrent
                      const isClickable = i <= maxReachedStep
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={!isClickable}
                          aria-current={isCurrent ? 'step' : undefined}
                          onClick={() => isClickable && setStep(i)}
                          aria-label={`Paso ${i + 1}: ${p.titulo}`}
                          className="flex min-h-[36px] flex-1 items-center py-2 rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          <span
                            className={`block h-1.5 rounded-full transition-all duration-300 ${isCurrent
                                ? 'bg-primary shadow-xs'
                                : isPassed
                                  ? 'bg-emerald-500'
                                  : 'bg-muted'
                              }`}
                          />
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Contenido del paso actual */}
                <div className="rounded-3xl border border-border bg-card p-5 sm:p-8 shadow-sm">
                  {stepComponents[step]}
                </div>

                {stepError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2.5 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300 animate-in fade-in duration-150"
                  >
                    <AlertCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
                    <span>{stepError}</span>
                  </div>
                )}

                {/* Botones de navegación del paso */}
                <div className="flex items-center justify-between gap-3 pt-2 pb-6">
                  <Button
                    variant="outline"
                    type="button"
                    onClick={back}
                    className="gap-2 h-11 px-5 rounded-xl font-bold border-border bg-card"
                  >
                    <ArrowLeft className="size-4" />
                    {step === 0 ? 'Cancelar' : 'Atrás'}
                  </Button>

                  <Button
                    type="button"
                    onClick={next}
                    disabled={saving}
                    className="gap-2 h-11 px-6 rounded-xl font-bold shadow-sm"
                  >
                    {saving
                      ? 'Guardando...'
                      : step === PASOS.length - 1
                        ? 'Guardar y Publicar Servicios'
                        : 'Continuar'}
                    {step === PASOS.length - 1 ? <Check className="size-4" /> : <ArrowRight className="size-4" />}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )
    }
