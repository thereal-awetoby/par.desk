export default function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="logo-mark">
      <rect x="7" y="11.5" width="16" height="9" rx="4.5" stroke="currentColor" strokeWidth="3" />
      <rect x="16.5" y="8" width="9" height="16" rx="4.5" stroke="#c8f542" strokeWidth="3" />
    </svg>
  );
}
