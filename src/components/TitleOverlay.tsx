interface TitleOverlayProps {
  bestCourseTotal: number | null;
  totalCoursePar: number;
  onStart: () => void;
  onOpenHoles: () => void;
}

export function TitleOverlay({
  bestCourseTotal,
  totalCoursePar,
  onStart,
  onOpenHoles,
}: TitleOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-7 sm:p-12 lg:p-16">
      <div className="flex flex-1 items-center">
        <div className="pointer-events-auto max-w-[360px]">
          <svg
            viewBox="0 0 360 112"
            className="h-auto w-[280px] sm:w-[356px]"
            role="img"
            aria-label="Tabletop Links"
          >
            {/* Circular brass-rimmed green emblem */}
            <g transform="translate(4, 14)">
              <circle cx="40" cy="40" r="39" fill="#c99e4c" stroke="#6d5120" strokeWidth="1.5" />
              <circle cx="40" cy="40" r="34" fill="#235739" stroke="#f4ebda" strokeWidth="1.6" />
              <ellipse cx="42" cy="57" rx="12" ry="3.5" fill="#132519" />
              <ellipse cx="42" cy="57" rx="12" ry="3.5" fill="none" stroke="#e4bc69" strokeWidth="1.2" />
              <line x1="42" y1="57" x2="42" y2="19" stroke="#f6efe2" strokeWidth="2.4" strokeLinecap="round" />
              <polygon points="43,19 64,27 43,35" fill="#c84532" />
              <circle cx="26" cy="54" r="5" fill="#f8f4ec" stroke="#1a241d" strokeWidth="1" />
            </g>

            {/* Primary serif title lockup */}
            <text
              x="98"
              y="52"
              fill="#1f1b16"
              fontFamily="Fraunces, Georgia, serif"
              fontWeight="700"
              fontSize="45"
              letterSpacing="-0.02em"
            >
              Tabletop
            </text>
            <text
              x="98"
              y="88"
              fill="#235c3c"
              fontFamily="Fraunces, Georgia, serif"
              fontWeight="700"
              fontSize="39"
              letterSpacing="-0.02em"
            >
              Links
            </text>
            <line x1="98" y1="99" x2="210" y2="99" stroke="#c99e4c" strokeWidth="2.2" strokeLinecap="round" />
            <text
              x="220"
              y="103"
              fill="#6a5a44"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="700"
              fontSize="12"
              letterSpacing="0.08em"
            >
              9 HOLES
            </text>
          </svg>

          <p className="mt-4 text-[14px] leading-relaxed text-[#52463a] sm:text-[15px]">
            Nine handcrafted miniature diorama holes with sloped ramps, spinning windmills, moving brass
            bumpers, and crisp drag-to-putt physics.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="cursor-pointer whitespace-nowrap rounded-lg bg-[#245c3c] px-6 py-3 text-[14px] font-semibold text-[#faf6ef] shadow-[0_3px_10px_rgba(32,48,36,0.22)] transition-colors hover:bg-[#1c4a30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245c3c]"
            >
              Play Course
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenHoles();
              }}
              className="cursor-pointer whitespace-nowrap rounded-lg border border-[#d6c9b2] bg-[#f8f3e9] px-5 py-3 text-[14px] font-semibold text-[#2d261e] shadow-[0_2px_8px_rgba(40,30,18,0.1)] transition-colors hover:bg-[#efe7d8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245c3c]"
            >
              Select Hole
            </button>
          </div>

          {bestCourseTotal !== null && (
            <div className="mt-4 text-[12px] font-semibold text-[#6a5a44]">
              Best Round: {bestCourseTotal} (Par {totalCoursePar})
            </div>
          )}
        </div>
      </div>

      <div className="pointer-events-none flex flex-wrap items-center gap-2">
        <a
          href="https://instagram.com/latticevoid"
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto inline-flex items-center rounded-lg border border-[#ddd1bc] bg-[#f8f3e9]/95 px-3 py-1.5 text-[11.5px] font-semibold text-[#235c3c] shadow-[0_2px_8px_rgba(35,25,15,0.1)] transition-colors hover:bg-[#efe7d8] hover:text-[#1c4a30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245c3c]"
        >
          @latticevoid
        </a>
        <div className="rounded-lg border border-[#ddd1bc] bg-[#f8f3e9]/95 px-3.5 py-1.5 text-[11.5px] font-medium text-[#3d342a] shadow-[0_2px_8px_rgba(35,25,15,0.1)]">
          Drag to Aim &amp; Power · Right-Drag or Q/E Orbit · Arrows + Space Putt · R Reset · Esc Pause
        </div>
      </div>
    </div>
  );
}
