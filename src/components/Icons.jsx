// 선으로만 그린 아이콘. 배경·테두리 없이 획 색만으로 존재를 드러낸다.

export function SearchIcon({ size = 22 }) {
  return (
    <svg
      className="icon-line" width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <line x1="15.4" y1="15.4" x2="20.5" y2="20.5" />
    </svg>
  )
}

export function SettingsIcon({ size = 22 }) {
  return (
    <svg
      className="icon-line" width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <line x1="4" y1="6" x2="20" y2="6" />
      <circle cx="15" cy="6" r="2.4" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <circle cx="9" cy="12" r="2.4" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="16" cy="18" r="2.4" />
    </svg>
  )
}

export function StarIcon({ size = 22, filled = false }) {
  return (
    <svg
      className="icon-line" width={size} height={size} viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <path d="M12 3.4l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.8l6-.8z" />
    </svg>
  )
}
