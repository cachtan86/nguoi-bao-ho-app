// Portrait photos for the people in the demo (Mẹ, Lan and who Mẹ can pick as a second contact).
// AI-generated illustrative portraits made by the team (not real people); in the real app this is the contact photo.
// Huy's feedback 30/11: older users recognise a face faster than a name.
const PHOTO: Record<string, string> = {
  'Mẹ': '/faces/me.webp',
  Lan: '/faces/lan.webp',
  'anh Nam': '/faces/nam.webp',
  'cháu Hương': '/faces/huong.webp',
  'bác Tư': '/faces/tu.webp',
}

export function Face({ who, size = 56, ring }: { who: string; size?: number; ring?: boolean }) {
  const src = PHOTO[who]
  const style = { width: size, height: size, boxShadow: ring ? '0 0 0 16px rgba(255,255,255,.08)' : undefined }
  if (!src) return <span className="face av" style={{ ...style, fontSize: size * 0.4, color: 'var(--brand-deep)' }} aria-hidden="true">{who[0]?.toUpperCase()}</span>
  return <img className="face" src={src} alt="" width={size} height={size} style={{ ...style, objectFit: 'cover' }} />
}
