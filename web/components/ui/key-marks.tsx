/** Small key symbols that match the nightly timeline picture. Decorative: each has a text label beside it. */
export function LegendKey({ kind, size = 24 }: { kind: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true, focusable: false } as const;
  switch (kind) {
    case "detected":
      return <svg {...common}><rect x="2" y="2" width="20" height="20" rx="3" fill="#f28c28" stroke="#a8570a" strokeWidth="1.2" /></svg>;
    case "not_detected":
      return <svg {...common}><rect x="3" y="3" width="18" height="18" rx="3" fill="#fff" stroke="#12202b" strokeWidth="2" /><path d="M7 7l10 10M17 7L7 17" stroke="#12202b" strokeWidth="2" strokeLinecap="round" /></svg>;
    case "not_observable":
      return (
        <svg {...common}>
          <defs><pattern id="key-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#eceae3" /><line x1="0" y1="0" x2="0" y2="6" stroke="#9aa1ab" strokeWidth="1.4" /></pattern></defs>
          <rect x="2" y="2" width="20" height="20" rx="3" fill="url(#key-hatch)" stroke="#9aa1ab" strokeWidth="1" />
        </svg>
      );
    case "witness":
      return <svg {...common}><circle cx="12" cy="12" r="6" fill="#0a5560" stroke="#fff" strokeWidth="1.5" /></svg>;
    case "unlit":
      return <svg {...common}><path d="M12 3.5l8.5 8.5-8.5 8.5L3.5 12z" fill="#0a5560" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>;
    default:
      return <svg {...common}><rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="none" stroke="#5e2a8c" strokeWidth="3" /></svg>;
  }
}
