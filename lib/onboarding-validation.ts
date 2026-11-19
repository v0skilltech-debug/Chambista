import type { OnboardingData } from './onboarding-types'

export const PERU_PHONE_REGEX = /^9\d{8}$/
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const RUC_REGEX = /^(10|20)\d{9}$/
export const DNI_REGEX = /^\d{8}$/
export const HAS_LETTERS_REGEX = /[a-zA-ZáéíóúÁÉÍÓÚñÑ]{2,}/
export const HAS_REAL_WORDS_REGEX = /[a-zA-ZáéíóúÁÉÍÓÚñÑ]{3,}/

export function isRepeatedDigits(value: string): boolean {
  return value.length >= 6 && /^(\d)\1+$/.test(value)
}

export function isValidPeruPhone(celular: string): boolean {
  const digits = celular.replace(/\D/g, '')
  return PERU_PHONE_REGEX.test(digits) && !isRepeatedDigits(digits)
}

export function isValidEmail(correo: string): boolean {
  return EMAIL_REGEX.test(correo.trim())
}

export function isValidDni(dni: string): boolean {
  const digits = dni.replace(/\D/g, '')
  return DNI_REGEX.test(digits) && !isRepeatedDigits(digits)
}

export function isValidRuc(ruc: string): boolean {
  const digits = ruc.replace(/\D/g, '')
  return RUC_REGEX.test(digits) && !isRepeatedDigits(digits)
}

export function isValidDescription(desc: string): boolean {
  const clean = desc.trim()
  return clean.length >= 20 && clean.length <= 500 && HAS_REAL_WORDS_REGEX.test(clean)
}

export function isValidExperienceYears(val: string): boolean {
  if (!val.trim()) return true // optional
  if (!/^\d{1,2}$/.test(val.trim())) return false
  const n = Number(val.trim())
  return Number.isInteger(n) && n >= 0 && n <= 60
}

export function isValidPrice(val: string): boolean {
  const clean = val.trim()
  if (!clean) return false
  const n = Number(clean)
  return Number.isFinite(n) && n >= 10 && n <= 5000
}

/**
 * Returns a specific Spanish validation error for the current step, or null if valid.
 */
export function getOnboardingStepError(step: number, data: OnboardingData): string | null {
  switch (step) {
    case 0:
      if (!data.tipoCuenta) return 'Selecciona el tipo de cuenta para continuar.'
      return null

    case 1:
      if (data.tipoCuenta === 'empresa') {
        if (data.razonSocial.trim().length < 3 || !HAS_LETTERS_REGEX.test(data.razonSocial)) {
          return 'Ingresa una Razón Social válida (mínimo 3 letras).'
        }
        if (!isValidRuc(data.ruc)) {
          return 'El RUC debe tener 11 dígitos válidos y empezar con 10 o 20.'
        }
        if (!isValidDni(data.dniRepresentante)) {
          return 'El DNI del representante legal debe tener exactamente 8 dígitos válidos.'
        }
        return null
      }
      if (data.nombres.trim().length < 2 || !HAS_LETTERS_REGEX.test(data.nombres)) {
        return 'Ingresa tus nombres reales (solo letras, mínimo 2 caracteres).'
      }
      if (data.apellidos.trim().length < 2 || !HAS_LETTERS_REGEX.test(data.apellidos)) {
        return 'Ingresa tus apellidos reales (solo letras, mínimo 2 caracteres).'
      }
      if (data.tipoDocumento === 'dni') {
        if (!isValidDni(data.numeroDocumento)) {
          return 'El DNI debe tener exactamente 8 dígitos válidos.'
        }
      } else if (data.numeroDocumento.trim().length < 8 || data.numeroDocumento.trim().length > 12) {
        return 'El número de documento debe tener entre 8 y 12 caracteres.'
      }
      if (data.ruc.trim() && !isValidRuc(data.ruc)) {
        return 'Si ingresas RUC, debe tener 11 dígitos y empezar con 10 o 20.'
      }
      return null

    case 2:
      if (!isValidPeruPhone(data.celular)) {
        return 'Ingresa un celular peruano válido de 9 dígitos que empiece con 9 (ej. 987654321).'
      }
      if (!isValidEmail(data.correo)) {
        return 'Ingresa un correo electrónico válido (ej. contacto@ejemplo.com).'
      }
      if (!data.ciudad || !data.provincia || !data.distrito) {
        return 'Selecciona tu departamento, provincia y distrito principal.'
      }
      if (data.zona.trim().length < 4 || !HAS_LETTERS_REGEX.test(data.zona)) {
        return 'Ingresa una dirección o zona válida (mínimo 4 caracteres).'
      }
      return null

    case 3:
      if (data.oficios.length < 1) {
        return 'Selecciona al menos 1 oficio principal.'
      }
      if (!isValidDescription(data.descripcion)) {
        return 'La descripción profesional debe tener al menos 20 caracteres con texto real (no solo números).'
      }
      if (!isValidExperienceYears(data.aniosExperiencia)) {
        return 'Los años de experiencia deben ser un número realista entre 0 y 60.'
      }
      if (!isValidPrice(data.precioReferencial)) {
        return 'Ingresa una tarifa referencial válida entre S/ 10 y S/ 5,000.'
      }
      return null

    case 4:
      if (data.distritosAtencion.length < 1) {
        return 'Selecciona al menos un distrito de cobertura.'
      }
      if (data.diasDisponibles.length < 1) {
        return 'Selecciona al menos un día de atención semanal.'
      }
      if (data.horaInicio && data.horaFin && data.horaFin <= data.horaInicio) {
        return 'El horario de cierre debe ser posterior al horario de inicio.'
      }
      return null

    default:
      return null
  }
}
