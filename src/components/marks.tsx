import { cn } from "@/lib/utils";

function Icon({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("size-5", className)}>
      {children}
    </svg>
  );
}

const sw = 1.5;

export function HouseMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M4.5 11.2 12 4.8l7.5 6.4" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 10.8V18.2h10V10.8" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.2 18.2v-4.2h3.6v4.2" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </Icon>
  );
}

export function FlameMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path
        d="M6 19c2.2-2.8 3.2-5.2 3.2-8.2C9.2 7.4 10.4 5.5 12.6 5.5c1.8 0 3 1.4 3 3.2 0 4.4-5.2 4-5.2 8.6"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
      />
      <circle cx="12.6" cy="5.5" r="1.2" stroke="currentColor" strokeWidth={sw} />
    </Icon>
  );
}

export function BookMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M5 6.2c2.4-.8 4.4-.6 6.5.6v11.2c-2.1-1.2-4.1-1.4-6.5-.6V6.2Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
      <path d="M18.8 6.2c-2.4-.8-4.4-.6-6.5.6v11.2c2.1-1.2 4.1-1.4 6.5-.6V6.2Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
      <path d="M12.3 6.8v11.2" stroke="currentColor" strokeWidth={sw} />
    </Icon>
  );
}

export function ProgressMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M4.5 16.5 9 11.2l3.4 3.1 7.1-8.3" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 19.2h15" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </Icon>
  );
}

export function PeopleMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <circle cx="9" cy="12" r="3.2" stroke="currentColor" strokeWidth={sw} />
      <circle cx="15" cy="12" r="3.2" stroke="currentColor" strokeWidth={sw} />
    </Icon>
  );
}

export function LampMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M6.4 9.4 12 7.4l5.6 2v1.8L12 13.2 6.4 11.2V9.4Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
      <path d="M12 13.2v4.2" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
      <path d="M8 18.2h8" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </Icon>
  );
}

export function ClockMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="7.2" stroke="currentColor" strokeWidth={sw} />
      <path d="M12 8.2v4.2l2.6 1.6" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </Icon>
  );
}

export function StarMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path
        d="M12 5.2 13.8 9l4.2.4-3.2 2.8.9 4.1L12 14.4 8.3 16.3l.9-4.1L6 9.4 10.2 9 12 5.2Z"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinejoin="round"
      />
    </Icon>
  );
}

function FootPrint({ side }: { side: "left" | "right" }) {
  const left = side === "left";
  return (
    <g fill="currentColor">
      <ellipse cx="0" cy="3.55" rx="1.82" ry="2.28" />
      <ellipse cx={left ? 0.12 : -0.12} cy="1.55" rx="1.28" ry="1.35" />
      <ellipse cx={left ? 0.18 : -0.18} cy="-0.35" rx="2.2" ry="2.42" />
      <ellipse cx={left ? 1.82 : -1.82} cy="-3.02" rx="0.78" ry="1.1" />
      <ellipse cx={left ? 0.68 : -0.68} cy="-3.52" rx="0.68" ry="1.02" />
      <ellipse cx={left ? -0.38 : 0.38} cy="-3.48" rx="0.62" ry="0.94" />
      <ellipse cx={left ? -1.32 : 1.32} cy="-3.08" rx="0.55" ry="0.82" />
      <ellipse cx={left ? -2.12 : 2.12} cy="-2.42" rx="0.46" ry="0.66" />
    </g>
  );
}

export function FootprintsMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <g transform="translate(6.3 14.4) rotate(-24)">
        <FootPrint side="left" />
      </g>
      <g transform="translate(16.9 8.5) rotate(20)">
        <FootPrint side="right" />
      </g>
    </Icon>
  );
}

export function CheckCircleMark({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="7.2" stroke="currentColor" strokeWidth={sw} />
      <path d="M8.4 12.2 11 14.8l4.8-5.4" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Icon>
  );
}

export function CheckMark({ className }: { className?: string }) {
  return (
    <Icon className={cn("size-4", className)}>
      <path d="M5 12.2 10 17l9-11" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Icon>
  );
}

export function CrossMark({ className }: { className?: string }) {
  return (
    <Icon className={cn("size-4", className)}>
      <path d="M7 7 17 17" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M17 7 7 17" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
    </Icon>
  );
}

export function BrandMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 22.5 44 41.5" stroke="#7A4E14" strokeWidth="3" />
        <path d="M44 22.5 20 41.5" stroke="#7A4E14" strokeWidth="3" />
        <path d="M32 12.5v39" stroke="#1A334F" strokeWidth="3.1" />
        <path d="M32 14.2c8.2 0 13.6 4.6 13.6 11.1 0 6.4-5.2 11-13.6 11" stroke="#1A334F" strokeWidth="3.1" />
      </g>
    </svg>
  );
}

export function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5", className)} aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.26 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.45.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.95l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

export function XMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5", className)} aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.244 2H21.5l-7.5 8.57L22.5 22h-6.56l-5.14-6.71L5.2 22H1.94l8.02-9.16L1.5 2h6.72l4.64 6.15L18.244 2Zm-1.15 18.07h1.8L6.99 3.83H5.05l12.04 16.24Z"
      />
    </svg>
  );
}

export function LiveDot({ color }: { color: string }) {
  return <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} aria-hidden />;
}
