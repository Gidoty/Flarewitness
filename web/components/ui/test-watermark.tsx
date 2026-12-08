/**
 * Diagonal "TEST DATA" watermark. Shown over the map and every site card while the published data is
 * synthetic. It is decorative (hidden from screen readers, which get a text notice instead) and lets
 * clicks and taps through to the content underneath.
 */
export function TestWatermark({ label = "TEST DATA" }: { label?: string }) {
  return <div aria-hidden="true" data-test-watermark={label} className="fw-watermark" />;
}
