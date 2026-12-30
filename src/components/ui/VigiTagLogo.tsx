/**
 * Bespoke futuristic geometric mark for VIGITAG.
 * An angular chamfered smart-ID silhouette containing a precision V telemetry
 * vector and horizon node — zero glow, razor-sharp architectural symmetry.
 */
export function VigiTagLogo({
  size = 34,
  emergency = false,
  showWordmark = true,
}: {
  size?: number;
  emergency?: boolean;
  showWordmark?: boolean;
}) {
  const frameColor = emergency ? '#DC2626' : '#14243B';
  const primaryAccent = emergency ? '#DC2626' : '#2563EB';
  const secondaryAccent = emergency ? '#EF4444' : '#38BDF8';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Chamfered smart-tag chassis */}
        <path
          d="M2 2H25L34 11V34H2V2Z"
          fill="#FFFFFF"
          stroke={frameColor}
          strokeWidth="1.75"
          strokeLinejoin="miter"
        />
        {/* Chamfer corner detail accent */}
        <path d="M25 2L34 11H25V2Z" fill={primaryAccent} />
        {/* Precision top ID slot bar */}
        <rect x="7" y="7" width="9" height="1.75" fill={secondaryAccent} />
        {/* Intersecting smart V telemetry mark */}
        <path
          d="M8.5 15L16.5 28L27.5 15"
          stroke={primaryAccent}
          strokeWidth="2.4"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        {/* Secondary horizon scan cut */}
        <path
          d="M16.5 28L22.25 15"
          stroke={frameColor}
          strokeWidth="1.4"
          strokeLinecap="square"
        />
        {/* Precision sensor vertex square */}
        <rect x="15" y="26.5" width="3" height="3" fill={secondaryAccent} />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className="text-[16px] font-extrabold tracking-[0.14em] text-[#14243B]">
              VIGITAG
            </span>
          </div>
          <span className="mt-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#64748B]">
            Smart ID Telemetry
          </span>
        </div>
      )}
    </div>
  );
}
