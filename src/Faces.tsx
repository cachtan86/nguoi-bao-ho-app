// Illustrated faces for the people Mẹ picks (drawn by the team; no real photos). In the real app this is the contact photo.
// Huy's feedback 30/11: older users recognise a face faster than a name.
type FaceId = 'lan' | 'nam' | 'huong' | 'tu'

const SKIN = '#F6D2B8'
const CHEEK = '#F4A6A6'

function Eyes({ y = 50, glasses = false }: { y?: number; glasses?: boolean }) {
  return (<>
    <circle cx="40" cy={y} r="3.2" fill="#313131" /><circle cx="60" cy={y} r="3.2" fill="#313131" />
    {glasses && <g fill="none" stroke="#5A4A3A" strokeWidth="2.2"><circle cx="40" cy={y} r="7.5" /><circle cx="60" cy={y} r="7.5" /><path d={`M47.5 ${y} h5`} /></g>}
    <circle cx="33" cy={y + 9} r="4" fill={CHEEK} opacity=".55" /><circle cx="67" cy={y + 9} r="4" fill={CHEEK} opacity=".55" />
  </>)
}
const Smile = ({ y = 62 }: { y?: number }) => <path d={`M42 ${y} q8 7 16 0`} fill="none" stroke="#B5524A" strokeWidth="2.6" strokeLinecap="round" />

const FACES: Record<FaceId, { bg: string; art: React.ReactNode }> = {
  // Lan: young woman, long dark hair.
  lan: {
    bg: '#FACEDD',
    art: (<>
      <path d="M22 58 C18 20 82 20 78 58 L80 92 H20 Z" fill="#3B2A26" />
      <circle cx="50" cy="52" r="24" fill={SKIN} />
      <path d="M26 46 C30 26 70 22 76 46 C64 38 44 36 26 46 Z" fill="#3B2A26" />
      <Eyes /><Smile />
      <path d="M28 100 C30 82 70 82 72 100 Z" fill="#EC2F96" />
    </>),
  },
  // Nam: young man, short spiky hair.
  nam: {
    bg: '#CFEFEF',
    art: (<>
      <circle cx="50" cy="52" r="24" fill={SKIN} />
      <path d="M26 46 C24 24 76 22 75 44 L70 38 L64 42 L58 34 L52 41 L45 34 L39 41 L33 36 Z" fill="#2B2522" />
      <Eyes /><Smile />
      <path d="M26 100 C28 80 72 80 74 100 Z" fill="#24B8B8" />
    </>),
  },
  // Hương: woman with a hair bun.
  huong: {
    bg: '#FDE3C8',
    art: (<>
      <circle cx="50" cy="20" r="11" fill="#4A3027" />
      <circle cx="50" cy="52" r="24" fill={SKIN} />
      <path d="M26 50 C24 26 76 26 74 50 C66 40 58 34 50 34 C42 34 34 40 26 50 Z" fill="#4A3027" />
      <Eyes /><Smile />
      <path d="M26 100 C28 80 72 80 74 100 Z" fill="#F28715" />
    </>),
  },
  // Tư: older man, grey hair, glasses.
  tu: {
    bg: '#E4E1F6',
    art: (<>
      <circle cx="50" cy="52" r="24" fill={SKIN} />
      <path d="M26 48 C26 30 74 30 74 48 C70 38 30 38 26 48 Z" fill="#C9C9C9" />
      <path d="M26 50 q-3 8 2 14 M74 50 q3 8 -2 14" stroke="#C9C9C9" strokeWidth="5" fill="none" strokeLinecap="round" />
      <Eyes glasses /><Smile y={64} />
      <path d="M26 100 C28 80 72 80 74 100 Z" fill="#6B5FB5" />
    </>),
  },
}

export const FACE_OF: Record<string, FaceId> = { Lan: 'lan', 'anh Nam': 'nam', 'cô Hương': 'huong', 'bác Tư': 'tu' }

export function Face({ who, size = 56 }: { who: string; size?: number }) {
  const f = FACES[FACE_OF[who] ?? 'lan']
  return (
    <span className="face" style={{ width: size, height: size, background: f.bg }} aria-hidden="true">
      <svg viewBox="0 0 100 100">{f.art}</svg>
    </span>
  )
}
