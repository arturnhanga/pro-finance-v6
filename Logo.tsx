interface LogoProps {
  variant?: 'dark' | 'light';
  showMark?: boolean;
}

export function Logo({ variant = 'dark', showMark = true }: LogoProps) {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#3B2116]';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${textColor}`}>
      {showMark && (
        <svg
          width="28"
          height="28"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            width="32"
            height="32"
            rx="7"
            fill={variant === 'light' ? '#A77B5A' : '#3B2116'}
          />
          <path
            d="M9 22V14M16 22V10M23 22V16"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      )}
      <span className="text-lg font-semibold tracking-tight">Pro Finance</span>
    </span>
  );
}
