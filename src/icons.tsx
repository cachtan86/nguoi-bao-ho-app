import type { ReactNode } from 'react'

type P = { size?: number; sw?: number }

function Svg({ size = 24, sw = 2, children, fill = 'none' }: P & { children: ReactNode; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={fill === 'none' ? 'currentColor' : 'none'}
      strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const Shield = (p: P) => <Svg {...p}><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /></Svg>
export const ShieldCheck = (p: P) => <Svg {...p}><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path d="M9 12l2 2 4-4" /></Svg>
export const ShieldPause = (p: P) => (
  <Svg {...p}><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
    <rect x="9" y="9" width="2" height="6" rx="1" fill="currentColor" stroke="none" /><rect x="13" y="9" width="2" height="6" rx="1" fill="currentColor" stroke="none" /></Svg>
)
export const Reset = (p: P) => <Svg {...p}><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4" /></Svg>
export const Bulb = (p: P) => <Svg {...p} sw={2.4}><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" /></Svg>
export const Speaker = (p: P) => <Svg {...p}><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></Svg>
export const Lock = (p: P) => <Svg {...p}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></Svg>
export const Mic = (p: P) => <Svg {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></Svg>
export const Stop = (p: P) => <Svg {...p}><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none" /></Svg>
export const Check = (p: P) => <Svg {...p} sw={2.4}><path d="M5 12l5 5L20 7" /></Svg>
export const Send = (p: P) => <Svg {...p} sw={2.2}><path d="M7 17L17 7M9 7h8v8" /></Svg>
export const Sparkle = (p: P) => (
  <Svg {...p}><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z" /><path d="M18.5 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" /></Svg>
)
export const Phone = (p: P) => <Svg {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></Svg>
export const Back = (p: P) => <Svg {...p} sw={2.2}><path d="M15 18l-6-6 6-6" /></Svg>
export const Home = (p: P) => <Svg {...p} sw={2.2}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h5v-6h4v6h5V10" /></Svg>
export const Copy = (p: P) => <Svg {...p}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></Svg>
export const Ban = (p: P) => <Svg {...p} sw={2.2}><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></Svg>
export const Plus = (p: P) => <Svg {...p} sw={2.4}><path d="M12 5v14M5 12h14" /></Svg>
export const QrIc = (p: P) => <Svg {...p}><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2v2M20 14v6h-4M14 18v2" /></Svg>
export const Sliders = (p: P) => <Svg {...p}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></Svg>
export const Chevron = (p: P) => <Svg {...p} sw={2.2}><path d="M9 6l6 6-6 6" /></Svg>
export const Play = (p: P) => <Svg {...p} fill="currentColor"><path d="M7 4v16l13-8z" /></Svg>
export const Camera = (p: P) => <Svg {...p}><rect x="3" y="6" width="18" height="14" rx="3" /><circle cx="12" cy="13" r="3.5" /><path d="M8 6l1.5-2h5L16 6" /></Svg>
export const LinkIc = (p: P) => (
  <Svg {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></Svg>
)
export const Alert = (p: P) => <Svg {...p} sw={2.4}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.5" /></Svg>
export const Exclaim = (p: P) => <Svg {...p} sw={2.4}><path d="M12 7v6M12 17v.5" /></Svg>
export const Close = (p: P) => <Svg {...p} sw={2.4}><path d="M6 6l12 12M18 6L6 18" /></Svg>
