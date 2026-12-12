export function NexopsLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="#060D1F" />
      <path
        d="M16 4L26 8.5V15.5C26 21.5 21.7 26.6 16 28C10.3 26.6 6 21.5 6 15.5V8.5L16 4Z"
        stroke="#2563EB"
        strokeWidth="2"
        fill="#0B1736"
      />
      <line
        x1="16"
        y1="10.5"
        x2="11.5"
        y2="18.5"
        stroke="#22D3EE"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="16"
        y1="10.5"
        x2="20.5"
        y2="18.5"
        stroke="#22D3EE"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="11.5"
        y1="18.5"
        x2="20.5"
        y2="18.5"
        stroke="#3B82F6"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="16" cy="10.5" r="2.2" fill="#22D3EE" />
      <circle cx="11.5" cy="18.5" r="2" fill="#3B82F6" />
      <circle cx="20.5" cy="18.5" r="2" fill="#3B82F6" />
    </svg>
  );
}
