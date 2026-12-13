import {
  Droplets,
  Hammer,
  KeyRound,
  Paintbrush,
  Snowflake,
  Sparkles,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react"

const MALE_AVATARS = [
  "/providers/alonso-medina.png",
  "/providers/bruno-caceres.png",
  "/providers/diego-salazar.png",
  "/providers/ivan-lazo.png",
  "/providers/jorge-delgado.png",
  "/providers/lucas-condori.png",
  "/providers/mateo-quispe.png",
  "/providers/tecnico.png",
] as const

const FEMALE_AVATARS = [
  "/providers/camila-vargas.png",
  "/providers/elena-rivera.png",
  "/providers/mariana-gallegos.png",
  "/providers/paola-mamani.png",
  "/providers/renata-paredes.png",
  "/providers/sofia-nunez.png",
  "/providers/valeria-torres.png",
  "/providers/limpieza.png",
] as const

const ALL_AVATARS = [...MALE_AVATARS, ...FEMALE_AVATARS] as const

function guessAvatarGender(name?: string): "male" | "female" | "neutral" {
  if (!name) return "neutral"
  const first = name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/\s+/)[0]

  if (!first) return "neutral"
  const knownMale = new Set(["lucas", "borja", "joshua", "garcia", "mateo", "diego", "alonso", "bruno", "ivan", "jorge", "daniel", "miguel", "victor", "fernando", "carlos", "juan", "luis", "pedro", "jose"])
  const knownFemale = new Set(["patricia", "julia", "camila", "elena", "mariana", "paola", "renata", "sofia", "valeria", "maria", "ana", "laura", "lucia", "carmen", "rosa", "andrea"])
  if (knownMale.has(first)) return "male"
  if (knownFemale.has(first)) return "female"
  if (first.endsWith("a")) return "female"
  if (first.endsWith("o") || first.endsWith("el") || first.endsWith("or")) return "male"
  return "neutral"
}

/** Maps a trade or category string to the corresponding Lucide icon. */
export function getTradeIcon(trade?: string): LucideIcon {
  const t = (trade || "").toLowerCase()
  if (t.includes("gasfit") || t.includes("plom") || t.includes("agua")) return Droplets
  if (t.includes("electr") || t.includes("luz") || t.includes("cable")) return Zap
  if (t.includes("carpin") || t.includes("mader")) return Hammer
  if (t.includes("pint")) return Paintbrush
  if (t.includes("limp")) return Sparkles
  if (t.includes("refrig") || t.includes("lavad") || t.includes("clima")) return Snowflake
  if (t.includes("cerraj") || t.includes("llav") || t.includes("chapa")) return KeyRound
  return Wrench
}

/** Returns a real photo URL or deterministic name-consistent fallback image. */
export function getProviderPhoto(photo?: string | null, trade?: string, name?: string): string {
  if (photo && photo !== "/placeholder.svg" && !photo.includes("placeholder")) {
    return photo
  }

  if (name) {
    let hash = 0
    for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i)
    const gender = guessAvatarGender(name)
    if (gender === "female") return FEMALE_AVATARS[hash % FEMALE_AVATARS.length]
    if (gender === "male") return MALE_AVATARS[hash % MALE_AVATARS.length]
    return ALL_AVATARS[hash % ALL_AVATARS.length]
  }

  const cleanTrade = (trade || "").toLowerCase()
  if (cleanTrade.includes("gasfit") || cleanTrade.includes("plom")) return "/providers/plomero.png"
  if (cleanTrade.includes("electr")) return "/providers/electricista.png"
  if (cleanTrade.includes("carpin")) return "/providers/carpintero.png"
  if (cleanTrade.includes("pint")) return "/providers/pintor.png"
  if (cleanTrade.includes("limp")) return "/providers/limpieza.png"
  if (cleanTrade.includes("tec") || cleanTrade.includes("refrig") || cleanTrade.includes("lavad")) {
    return "/providers/tecnico.png"
  }
  if (cleanTrade.includes("cerraj")) return "/providers/bruno-caceres.png"
  return "/providers/alonso-medina.png"
}

/** Extracts up to 2 uppercase initials from a provider or business name. */
export function getInitials(name?: string): string {
  if (!name) return "CH"
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

/** Validates whether an image URL is usable and not a generic placeholder. */
export function isRealAssetUrl(url?: string | null): boolean {
  if (!url || url === "/placeholder.svg" || url.includes("placeholder")) return false
  if (url.startsWith("/") || url.startsWith("data:")) return true
  return /\.(png|jpe?g|webp|svg|gif)($|\?)/i.test(url)
}
