'use client'

import type React from 'react'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, ArrowRight, ShieldCheck, Star, Users, Zap, Home, Wrench, Building2, FileText, X } from 'lucide-react'
import { ChambistaLogo } from '@/components/chambista-logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TERMINOS_CHAPTERS, TERMINOS_META } from '@/lib/terminos-data'

const HERO_SLIDES = [
  {
    src: '/providers/alonso-medina.png',
    label: 'Gasfitería',
    caption: 'Instalaciones y reparaciones rápidas con especialistas verificados',
  },
  {
    src: '/providers/camila-vargas.png',
    label: 'Electricidad',
    caption: 'Instalaciones seguras y tableros certificados para tu tranquilidad',
  },
  {
    src: '/providers/jorge-delgado.png',
    label: 'Carpintería',
    caption: 'Muebles a medida, melamina y acabados de primera calidad',
  },
  {
    src: '/providers/elena-rivera.png',
    label: 'Limpieza',
    caption: 'Hogares y oficinas relucientes con profesionales de confianza',
  },
  {
    src: '/providers/bruno-caceres.png',
    label: 'Cerrajería',
    caption: 'Aperturas de emergencia, chapas de seguridad y copias al instante',
  },
  {
    src: '/providers/lucas-condori.png',
    label: 'Pintura',
    caption: 'Acabados perfectos e interiores renovados sin complicaciones',
  },
]

export function AuthScreen() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [emailHint, setEmailHint] = useState('')
  const [slideIndex, setSlideIndex] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Estados para Registro Directo
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regConfirmPassword, setRegConfirmPassword] = useState('')
  const [regRole, setRegRole] = useState<'cliente' | 'independiente' | 'empresa'>('cliente')
  const [regError, setRegError] = useState('')
  const [regLoading, setRegLoading] = useState(false)
  const [showGuidedOptions, setShowGuidedOptions] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(true)
  const [showTermsModal, setShowTermsModal] = useState(false)

  const pwdHasLen = regPassword.length >= 8
  const pwdHasUpper = /[A-Z]/.test(regPassword)
  const pwdHasLower = /[a-z]/.test(regPassword)
  const pwdHasNum = /[0-9]/.test(regPassword)
  const pwdMatch = regPassword.length > 0 && regPassword === regConfirmPassword
  const pwdStrong = pwdHasLen && pwdHasUpper && pwdHasLower && pwdHasNum

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 4500)
  }

  // Auto-advance carousel smoothly
  useEffect(() => {
    startTimer()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  // Detect active session and synchronize across browser tabs
  useEffect(() => {
    const checkSession = () => {
      if (typeof window === 'undefined') return
      const token = localStorage.getItem('chambista_token')
      const rol = localStorage.getItem('chambista_rol')
      const pending = localStorage.getItem('chambista_onboarding_pending')
      if (token && rol) {
        if (pending === 'cliente') {
          router.push('/onboarding-cliente?completar=1')
        } else if (pending === 'proveedor') {
          router.push('/onboarding')
        } else if (rol === 'cliente') {
          router.push('/cliente')
        } else {
          router.push('/dashboard')
        }
      }
    }
    checkSession()
    window.addEventListener('storage', checkSession)
    return () => window.removeEventListener('storage', checkSession)
  }, [router])

  const goToSlide = (index: number) => {
    setSlideIndex(index)
    startTimer()
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoginError('')
    const cleanEmail = email.trim()
    if (!cleanEmail || !cleanEmail.includes('@') || !password) {
      setLoginError('Ingresa un correo electrónico válido y tu contraseña.')
      return
    }
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ""}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        const data = await res.json()
        const errMsg = typeof data.detail === 'string' ? data.detail : (Array.isArray(data.detail) ? data.detail[0].msg : 'Credenciales incorrectas')
        throw new Error(errMsg)
      }
      const data = await res.json()
      ;[
        'chambista_proveedor_datos',
        'chambista_proveedor_registrado',
        'chambista_onboarding_draft',
        'chambista_onboarding_pending',
        'chambista_ai_history_local',
        'chambista_conversations_cache',
        'chambista_favorites',
      ].forEach((k) => localStorage.removeItem(k))
      localStorage.setItem('chambista_token', data.access_token)
      localStorage.setItem('chambista_rol', data.rol)
      localStorage.setItem('chambista_nombre', data.nombre || email.split('@')[0])
      if (data.rol && data.rol !== 'cliente') {
        localStorage.setItem('chambista_proveedor_registrado', 'true')
      }

      if (data.rol === 'cliente') {
        router.push('/cliente')
      } else {
        router.push('/dashboard')
      }
    } catch (err: any) {
      setLoginError(err.message || 'Error al iniciar sesión')
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setRegError('')
    if (!regName.trim() || !regEmail.trim() || !regPassword || !regConfirmPassword) {
      setRegError('Por favor completa todos los campos.')
      return
    }
    if (!pwdStrong) {
      setRegError('La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número.')
      return
    }
    if (!pwdMatch) {
      setRegError('Las contraseñas no coinciden.')
      return
    }
    if (!acceptTerms) {
      setRegError('Debes aceptar los Términos y Condiciones de Uso para crear tu cuenta.')
      return
    }

    setRegLoading(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ""}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: regName.trim(),
          email: regEmail.trim().toLowerCase(),
          password: regPassword,
          rol: regRole,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        let errMsg = 'Error al registrar'
        if (typeof data.detail === 'string') {
          errMsg = data.detail
        } else if (Array.isArray(data.detail)) {
          errMsg = data.detail.map((d: any) => d.msg || d.detail).join(', ')
        }
        throw new Error(errMsg)
      }

      // Auto-login
      const loginRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ""}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail.trim().toLowerCase(), password: regPassword }),
      })

      if (!loginRes.ok) {
        setTab('login')
        setEmail(regEmail)
        return
      }

      const loginData = await loginRes.json()
      localStorage.setItem('chambista_token', loginData.access_token)
      localStorage.setItem('chambista_rol', loginData.rol || regRole)
      localStorage.setItem('chambista_nombre', loginData.nombre || regName.trim())
      localStorage.setItem('chambista_onboarding_pending', regRole === 'cliente' ? 'cliente' : 'proveedor')

      if (regRole === 'cliente') {
        router.push('/onboarding-cliente?completar=1')
      } else {
        router.push(`/onboarding?tipo=${regRole}`)
      }
    } catch (err: any) {
      setRegError(err.message || 'Error al conectar con el servidor')
    } finally {
      setRegLoading(false)
    }
  }

  const accountTypes = [
    {
      id: 'cliente',
      title: 'Soy cliente',
      desc: 'Busco profesionales para mi hogar',
      icon: <Home className="size-6 text-white" />,
      href: '/onboarding-cliente',
      color: 'from-blue-500 to-indigo-600',
    },
    {
      id: 'independiente',
      title: 'Soy independiente',
      desc: 'Ofrezco mis servicios como persona natural',
      icon: <Wrench className="size-6 text-white" />,
      href: '/onboarding?tipo=independiente',
      color: 'from-orange-500 to-amber-600',
    },
    {
      id: 'empresa',
      title: 'Tengo una empresa',
      desc: 'Quiero captar más clientes para mi negocio',
      icon: <Building2 className="size-6 text-white" />,
      href: '/onboarding?tipo=empresa',
      color: 'from-purple-500 to-violet-600',
    },
  ]

  const currentSlide = HERO_SLIDES[slideIndex]

  return (
    <main className="flex min-h-dvh flex-col bg-background">
      {/* Header */}
      <header className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b border-border bg-card/95 backdrop-blur">
        <ChambistaLogo />
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <button
            type="button"
            aria-pressed={tab === 'login'}
            onClick={() => setTab('login')}
            className={`min-h-[40px] sm:min-h-9 text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${tab === 'login' ? 'bg-primary text-primary-foreground' : 'text-foreground/85 hover:text-foreground hover:bg-secondary/80'}`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            aria-pressed={tab === 'register'}
            onClick={() => setTab('register')}
            className={`min-h-[40px] sm:min-h-9 text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${tab === 'register' ? 'bg-primary text-primary-foreground' : 'text-foreground/85 hover:text-foreground hover:bg-secondary/80'}`}
          >
            Crear cuenta
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* ── Left Panel: Editorial Photography Carousel ── */}
        <section className="relative hidden lg:flex lg:w-1/2 overflow-hidden bg-[#171717]">
          {HERO_SLIDES.map((slide, i) => (
            <img
              key={slide.src}
              src={slide.src}
              alt={slide.label}
              className="absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-700 ease-in-out"
              style={{
                opacity: i === slideIndex ? 1 : 0,
                pointerEvents: i === slideIndex ? 'auto' : 'none',
              }}
            />
          ))}

          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />

          {/* Bottom editorial caption */}
          <div className="absolute bottom-0 left-0 right-0 z-10 p-10 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-orange-400 mb-2">
              {currentSlide.label} · Arequipa y Perú
            </p>

            <h2 className="text-3xl font-extrabold text-white leading-tight tracking-tight min-h-[76px] transition-all duration-300">
              {currentSlide.caption}
            </h2>
            <p className="mt-2 text-white/75 text-sm leading-relaxed mb-6">
              Especialistas y empresas locales con contacto directo y trato transparente.
            </p>

            {/* Minimal slide indicators */}
            <div className="flex items-center gap-1.5">
              {HERO_SLIDES.map((slide, i) => {
                const isActive = i === slideIndex
                return (
                  <button
                    key={slide.src}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => goToSlide(i)}
                    aria-label={`Ver ${slide.label} (${i + 1} de ${HERO_SLIDES.length})`}
                    className="flex h-7 items-center py-2 rounded-md focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all duration-300 ${
                        isActive
                          ? 'bg-primary w-8'
                          : 'bg-white/40 hover:bg-white/75 w-2.5'
                      }`}
                    />
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* Right Panel - Forms */}
        <section className="flex w-full flex-1 items-center justify-center p-5 sm:p-6 lg:w-1/2 bg-background">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 sm:p-8 shadow-sm">
            {/* Mobile Slider Preview */}
            <div className="lg:hidden mb-6 overflow-hidden rounded-xl border border-neutral-800 bg-[#171717] p-3.5 text-white">
              <div className="flex items-center gap-3">
                <img
                  src={currentSlide.src}
                  alt={currentSlide.label}
                  className="size-14 rounded-lg object-cover object-top shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                    {currentSlide.label}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold leading-snug line-clamp-2 text-white/90">
                    {currentSlide.caption}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-center gap-1.5 border-t border-white/10 pt-2">
                {HERO_SLIDES.map((slide, i) => (
                  <button
                    key={slide.src}
                    type="button"
                    aria-pressed={i === slideIndex}
                    onClick={() => goToSlide(i)}
                    aria-label={`Ver ${slide.label}`}
                    className="flex h-6 items-center px-0.5 rounded focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <span
                      className={`block h-1 rounded-full transition-all duration-300 ${
                        i === slideIndex ? 'bg-primary w-5' : 'bg-white/35 w-1.5'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {tab === 'login' ? (
              <>
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-foreground">Bienvenido de nuevo</h2>
                  <p className="mt-1 text-muted-foreground">Ingresa a tu cuenta para continuar.</p>
                </div>

                <form onSubmit={handleLogin} action="#" method="POST" className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Correo electrónico</Label>
                    <Input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={e => { setEmail(e.target.value); setLoginError(''); setEmailHint('') }}
                      onBlur={async () => {
                        if (email && email.includes('@')) {
                          try {
                            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ""}/api/auth/check-email?email=${encodeURIComponent(email)}`)
                            const data = await res.json()
                            if (!data.exists) setEmailHint('Este correo no está registrado. ¿Quieres crear una cuenta?')
                            else setEmailHint('')
                          } catch (e) { }
                        }
                      }}
                      placeholder="tucorreo@ejemplo.com"
                      required
                      className="h-12 rounded-xl border-border bg-muted/40 dark:bg-secondary/70 text-foreground focus:bg-card"
                    />
                    {emailHint && <p className="text-xs font-medium text-amber-700 dark:text-amber-400">{emailHint}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Contraseña</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Tu contraseña"
                        required
                        className="h-12 pr-12 rounded-xl border-border bg-muted/40 dark:bg-secondary/70 text-foreground focus:bg-card"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        onClick={() => setShowPassword(v => !v)}
                        className="absolute right-0.5 top-1/2 -translate-y-1/2 flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                      </button>
                    </div>
                  </div>
                  {loginError && (
                    <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{loginError}</p>
                  )}
                  <Button type="submit" size="lg" className="w-full gap-2">
                    Iniciar sesión <ArrowRight className="size-4" />
                  </Button>

                  <div className="relative my-4">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-2 text-muted-foreground font-semibold">o explora sin cuenta</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem('chambista_rol', 'cliente')
                      localStorage.setItem('chambista_nombre', 'Cliente Invitado')
                      router.push('/cliente')
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/5 py-3 text-sm font-bold text-primary transition hover:bg-primary/10 active:scale-[0.98]"
                  >
                    <span>Explorar como Cliente</span>
                    <ArrowRight className="size-4" />
                  </button>

                  <p className="text-center text-[11px] leading-relaxed text-muted-foreground pt-1">
                    Al continuar, aceptas los{' '}
                    <button
                      type="button"
                      onClick={() => setShowTermsModal(true)}
                      className="font-semibold text-primary hover:underline"
                    >
                      Términos y Condiciones de Uso
                    </button>
                    .
                  </p>
                </form>

                <p className="mt-6 text-center text-sm text-muted-foreground">
                  ¿No tienes cuenta?{' '}
                  <button type="button" onClick={() => setTab('register')} className="font-semibold text-primary hover:underline">
                    Crear cuenta gratis
                  </button>
                </p>
              </>
            ) : (
              <>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-foreground">Crear cuenta en Chambista</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Únete para contratar o prestar servicios en Perú.</p>
                </div>

                {!showGuidedOptions ? (
                  <form onSubmit={handleRegister} className="space-y-4">
                    {/* Selector de rol */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Tipo de cuenta</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'cliente', label: 'Cliente' },
                          { id: 'independiente', label: 'Especialista' },
                          { id: 'empresa', label: 'Empresa' },
                        ].map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            aria-pressed={regRole === r.id}
                            onClick={() => setRegRole(r.id as any)}
                            className={`min-h-[44px] sm:min-h-10 rounded-xl border py-2.5 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                              regRole === r.id
                                ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                                : 'border-border bg-card text-muted-foreground hover:border-primary/40'
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-name">Nombre completo o Razón Social</Label>
                      <Input
                        id="reg-name"
                        type="text"
                        value={regName}
                        onChange={(e) => { setRegName(e.target.value); setRegError('') }}
                        placeholder="Ej. Juan Pérez o Inversiones SAC"
                        required
                        className="h-11 rounded-xl border-border bg-muted/40 dark:bg-secondary/70 text-foreground focus:bg-card"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-email">Correo electrónico</Label>
                      <Input
                        id="reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => { setRegEmail(e.target.value); setRegError('') }}
                        placeholder="tucorreo@ejemplo.com"
                        required
                        className="h-11 rounded-xl border-border bg-muted/40 dark:bg-secondary/70 text-foreground focus:bg-card"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-password">Contraseña segura</Label>
                      <div className="relative">
                        <Input
                          id="reg-password"
                          type={showPassword ? 'text' : 'password'}
                          value={regPassword}
                          onChange={(e) => { setRegPassword(e.target.value); setRegError('') }}
                          placeholder="Mín. 8 caracteres, Mayús, minús y número"
                          required
                          className="h-11 pr-12 rounded-xl border-border bg-muted/40 dark:bg-secondary/70 text-foreground focus:bg-card"
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-0.5 top-1/2 -translate-y-1/2 flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                        </button>
                      </div>
                      {regPassword.length > 0 && (
                        <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                          <span className={pwdHasLen ? 'text-emerald-600 font-semibold' : 'text-muted-foreground'}>
                            {pwdHasLen ? '✓' : '○'} Mín. 8 caracteres
                          </span>
                          <span className={pwdHasUpper ? 'text-emerald-600 font-semibold' : 'text-muted-foreground'}>
                            {pwdHasUpper ? '✓' : '○'} 1 mayúscula
                          </span>
                          <span className={pwdHasLower ? 'text-emerald-600 font-semibold' : 'text-muted-foreground'}>
                            {pwdHasLower ? '✓' : '○'} 1 minúscula
                          </span>
                          <span className={pwdHasNum ? 'text-emerald-600 font-semibold' : 'text-muted-foreground'}>
                            {pwdHasNum ? '✓' : '○'} 1 número
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-confirm-password">Confirmar contraseña</Label>
                      <Input
                        id="reg-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        value={regConfirmPassword}
                        onChange={(e) => { setRegConfirmPassword(e.target.value); setRegError('') }}
                        placeholder="Repite tu contraseña"
                        required
                        className="h-11 rounded-xl border-border bg-muted/40 dark:bg-secondary/70 text-foreground focus:bg-card"
                      />
                      {regConfirmPassword.length > 0 && (
                        <p className={`text-[11px] font-semibold ${pwdMatch ? 'text-emerald-600' : 'text-destructive'}`}>
                          {pwdMatch ? '✓ Las contraseñas coinciden' : 'Las contraseñas no coinciden'}
                        </p>
                      )}
                    </div>

                    <label className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-muted/30 p-3 text-xs text-muted-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptTerms}
                        onChange={(e) => { setAcceptTerms(e.target.checked); setRegError('') }}
                        className="mt-0.5 size-4 rounded border-border accent-primary shrink-0"
                      />
                      <span className="leading-snug">
                        Acepto los{' '}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault()
                            setShowTermsModal(true)
                          }}
                          className="font-semibold text-primary hover:underline"
                        >
                          Términos y Condiciones de Uso de Chambista
                        </button>
                        {' '}(Versión 0.1).
                      </span>
                    </label>

                    {regError && (
                      <p className="rounded-xl bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive">{regError}</p>
                    )}

                    <Button type="submit" size="lg" disabled={regLoading} className="w-full h-12 rounded-xl font-bold gap-2">
                      {regLoading ? 'Creando cuenta...' : 'Crear cuenta gratis'} <ArrowRight className="size-4" />
                    </Button>

                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => setShowGuidedOptions(true)}
                        className="text-xs text-muted-foreground hover:text-primary transition underline underline-offset-4"
                      >
                        ¿Prefieres ver el registro guiado con asistente?
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs text-muted-foreground font-semibold">Selecciona la modalidad guiada:</p>
                      <button
                        type="button"
                        onClick={() => setShowGuidedOptions(false)}
                        className="text-xs text-primary font-bold hover:underline"
                      >
                        ← Formulario rápido
                      </button>
                    </div>
                    {accountTypes.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => router.push(type.href)}
                        className="group flex w-full items-center gap-4 rounded-2xl border-2 border-border bg-card p-3.5 text-left transition-all hover:border-primary hover:shadow-md hover:shadow-primary/10 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${type.color} shadow-sm`}>
                          {type.icon}
                        </span>
                        <div className="flex-1">
                          <p className="font-semibold text-foreground text-sm">{type.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{type.desc}</p>
                        </div>
                        <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </button>
                    ))}
                  </div>
                )}

                <p className="mt-6 text-center text-sm text-muted-foreground">
                  ¿Ya tienes cuenta?{' '}
                  <button type="button" onClick={() => setTab('login')} className="font-semibold text-primary hover:underline">
                    Iniciar sesión
                  </button>
                </p>
              </>
            )}
          </div>
        </section>
      </div>

      {/* Bottom trust bar */}
      <footer className="border-t border-border bg-muted/30 py-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-6 text-xs text-muted-foreground">
          {[
            { icon: ShieldCheck, text: 'Profesionales verificados' },
            { icon: Zap, text: 'Respuestas rápidas' },
            { icon: Star, text: 'Calificaciones reales' },
            { icon: Users, text: 'Hecho para tu comunidad' },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-2">
              <Icon className="size-3.5 text-primary" />
              {text}
            </div>
          ))}
          <div className="flex items-center gap-3 pl-2 border-l border-border">
            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-primary hover:underline"
            >
              <FileText className="size-3.5 text-primary" aria-hidden="true" />
              Términos y Condiciones
            </button>
            <Link
              href="/terminos"
              className="text-muted-foreground hover:text-primary hover:underline"
            >
              (Ver página completa)
            </Link>
          </div>
        </div>
      </footer>

      {/* Modal Términos y Condiciones */}
      {showTermsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="terminos-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Documento legal
                </p>
                <h2 id="terminos-modal-title" className="text-lg font-extrabold text-foreground">
                  {TERMINOS_META.titulo}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {TERMINOS_META.version} · {TERMINOS_META.vigencia}
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar Términos y Condiciones"
                onClick={() => setShowTermsModal(false)}
                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {TERMINOS_CHAPTERS.map((chapter) => (
                <section key={chapter.titulo} className="space-y-4">
                  <h3 className="border-b border-border pb-2 text-sm font-extrabold text-primary">
                    {chapter.titulo}
                  </h3>
                  <div className="space-y-4">
                    {chapter.articulos.map((art) => (
                      <article key={art.numero} className="space-y-1.5">
                        <h4 className="text-xs sm:text-sm font-bold text-foreground">
                          {art.numero}. {art.titulo}
                        </h4>
                        {art.contenido.map((p, idx) => (
                          <p key={idx} className="text-xs leading-relaxed text-muted-foreground">
                            {p}
                          </p>
                        ))}
                        {art.lista && (
                          <ul className="space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground list-disc">
                            {art.lista.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        )}
                        {art.cierre?.map((p, idx) => (
                          <p key={idx} className="text-xs leading-relaxed text-muted-foreground">
                            {p}
                          </p>
                        ))}
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-6 py-3.5">
              <Link
                href="/terminos"
                className="text-xs font-bold text-primary hover:underline"
              >
                Abrir en página dedicada (/terminos)
              </Link>
              <Button type="button" size="sm" onClick={() => setShowTermsModal(false)}>
                Entendido
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}


