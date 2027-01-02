import type { ReactNode } from 'react'

// Flat tools for the wall, the same drawings as on geargrid.live. `gone` draws only the dashed outline left behind when a tool is out.

export type ToolName = 'breaker' | 'ladder' | 'camera' | 'speaker' | 'grinder' | 'generator'
const INK = '#17383A'

const SHAPES: Record<ToolName, { body: string; color: string; detail: ReactNode }> = {
  breaker: {
    color: '#E8795B',
    body: 'M22 8h56a7 7 0 0 1 0 14H66v34a8 8 0 0 1-8 8h-1v10H43V64h-1a8 8 0 0 1-8-8V22H22a7 7 0 0 1 0-14z',
    detail: <><path d="M46 74h8v14l-4 8-4-8z" fill={INK} /><path d="M42 34h16M42 44h16" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" /></>,
  },
  ladder: {
    color: '#F0B94A',
    body: 'M24 4a5 5 0 0 1 10 0v10h32V4a5 5 0 0 1 10 0v92a5 5 0 0 1-10 0V86H34v10a5 5 0 0 1-10 0zM34 23v13h32V23zM34 45v13h32V45zM34 67v10h32V67z',
    detail: null,
  },
  camera: {
    color: '#5C86B8',
    body: 'M10 32h20l6-11a5 5 0 0 1 4-2h20a5 5 0 0 1 4 2l6 11h20a6 6 0 0 1 6 6v38a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V38a6 6 0 0 1 6-6z',
    detail: <><circle cx="50" cy="56" r="19" fill="#fff" /><circle cx="50" cy="56" r="12" fill={INK} /><circle cx="54" cy="52" r="3.5" fill="#fff" /><circle cx="82" cy="42" r="4" fill="#FFD36B" /></>,
  },
  speaker: {
    color: '#8A7BC8',
    body: 'M30 6h40a8 8 0 0 1 8 8v72a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8V14a8 8 0 0 1 8-8z',
    detail: <><circle cx="50" cy="29" r="10" fill="#fff" opacity=".9" /><circle cx="50" cy="63" r="19" fill="#fff" opacity=".9" /><circle cx="50" cy="63" r="9" fill={INK} /></>,
  },
  grinder: {
    color: '#F5A623',
    body: 'M28 42a23 23 0 0 1 20 11l32-29a8 8 0 0 1 11 1l4 5a8 8 0 0 1-1 11L51 76a23 23 0 1 1-23-34z',
    detail: <circle cx="28" cy="65" r="8" fill="#fff" />,
  },
  generator: {
    color: '#D9677E',
    body: 'M22 16h34a6 6 0 0 1 6 6v8h28a7 7 0 0 1 7 7v38a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7V37a7 7 0 0 1 7-7h6v-8a6 6 0 0 1 6-6z',
    detail: <><path d="M50 38 37 58h12l-5 16 16-21H48z" fill="#FFE08A" /><circle cx="22" cy="85" r="9" fill={INK} /><circle cx="78" cy="85" r="9" fill={INK} /></>,
  },
}

export function Tool({ name, gone = false }: { name: ToolName; gone?: boolean }) {
  const s = SHAPES[name]
  return (
    <svg viewBox="-4 -12 108 114" aria-hidden="true" style={{ display: "block", width: "100%" }}>
      {gone ? (
        <>
          <path d={s.body} fill="rgba(255,255,255,.55)" stroke={INK} strokeWidth="2.6" strokeDasharray="6 6" strokeLinejoin="round" strokeLinecap="round" />
        </>
      ) : (
        <><path d={s.body} fill={s.color} fillRule="evenodd" />{s.detail}</>
      )}
      <circle cx="50" cy="-5" r="5" fill={INK} />
    </svg>
  )
}
