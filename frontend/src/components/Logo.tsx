import Link from "next/link";

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo-mark">
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <rect x="8" y="8" width="4" height="15" rx="1.5" fill="#fff" />
      <rect x="14" y="8" width="4" height="9" rx="1.5" fill="#fff" />
      <rect x="20" y="8" width="4" height="12" rx="1.5" fill="#fff" />
    </svg>
  );
}

export default function Logo({ href = "/", size = 30, className = "" }: { href?: string; size?: number; className?: string }) {
  return (
    <Link href={href} className={`logo ${className}`.trim()} aria-label="Braidwork home">
      <LogoMark size={size} />
      <span className="logo-word">Braidwork</span>
    </Link>
  );
}
