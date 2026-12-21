// Coastal network vignette. All marks are decorative, never outage data.
export function Skyline() {
  return (
    <svg
      aria-hidden="true"
      className="skyline"
      viewBox="0 0 510 188"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <pattern
          id="windows"
          width="5"
          height="7"
          patternUnits="userSpaceOnUse"
        >
          <rect x="1" y="1" width="2" height="4" fill="var(--dusk)" />
        </pattern>
        <g id="tree">
          <path
            d="M0 0v-18m0 9-6-6m6 9 5-7"
            stroke="var(--land)"
            strokeWidth="2"
          />
          <path
            d="M-8-14c-6-2-2-9 2-9-2-5 6-9 9-5 6-2 9 5 6 8 5 6-3 7-6 6l-5-3Z"
            fill="var(--leaf)"
          />
        </g>
      </defs>
      <circle cx="359" cy="90" r="70" fill="var(--sky)" />
      <path
        d="M101 84h60m-51-5h14c4-12 17-10 21 0h30m177-47h28c2-11 15-13 20-5 9-2 10 5 10 5h31M55 116h38m303-45h67"
        stroke="var(--mist)"
        strokeWidth="2"
      />
      <path
        d="M26 150q65-44 124-25t111 5q105-18 152 2t85 17"
        fill="var(--sky)"
      />
      <path d="M36 150q70-22 114-15t83-6l191 4 68 17" fill="var(--mist)" />
      <g stroke="var(--dusk)" strokeWidth="1.2">
        <path
          d="M204 148v-46h19V89h17v14h8V77h15v17h13V55h18v55h14V87h17v25h24v36"
          fill="var(--mist)"
        />
        <path
          d="M271 148V49l10-5v104m-4-105v-7m-25 112V90l9-5v63m33 0V73h8v75"
          fill="var(--paper)"
        />
        <path
          d="M212 148v-30h16V96h13v52m24 0V66h10v82m10 0V75h7v73"
          fill="url(#windows)"
        />
      </g>
      <g stroke="var(--land)" strokeWidth="1.6">
        <path fill="var(--mist)" d="M313 148l4-80h3l5 80" />
        <path d="M318 69V13m-2 28h5m-5 5h5" />
        <path fill="var(--land)" d="M312 52h13l-2 14-5 5-5-5z" />
        <path stroke="var(--paper)" d="M313 56h11m-11 4h10" />
      </g>
      <g stroke="var(--land)" strokeWidth="1.5" fill="var(--paper)">
        <path d="M126 135Q195 34 265 135Q195 51 126 135Z" fill="var(--mist)" />
        {Array.from({ length: 15 }, (_, i) => {
          const x = 132 + 9 * i;
          const y = 93 + 42 * ((x - 195) / 69) ** 2;
          return (
            <path key={i} d={"M" + x + " " + y + "V134"} strokeWidth="1" />
          );
        })}
        <path
          d="M102 134H279v4H102zM126 151l2-42h11l2 42m105 0 2-42h11l2 42"
          fill="var(--dusk)"
        />
        <path d="M134 109v-6m119 6v-6m-61-18V73m7 12V73" />
      </g>
      <g stroke="var(--land)" strokeWidth="1.4" fill="var(--paper)">
        <path d="M320 146q3-17-13-28 26 4 39 26M340 144q0-25-17-43 31 6 42 41" />
        <path d="M351 144q12-36 37-39-13 19-13 39M368 144q14-26 35-21-13 9-15 21" />
        <path
          d="M326 144q10-16 31-17l11 17m-6 0q12-14 28-13l-3 12"
          fill="var(--mist)"
        />
        <path d="M307 144H398l4 6H300z" fill="var(--land)" />
      </g>
      <path
        fill="var(--leaf)"
        d="M38 150q60-12 83-2l41 5H39m340-1q35-19 69-13l52 14Z"
      />
      <g stroke="var(--land)" strokeWidth="2">
        <path d="M410 142l10-73 11 73m-17-26 14 15h-16l14-17h-12l10-14h-8l6-10m-2-20V58" />
      </g>
      <g stroke="var(--leaf)" strokeWidth="2.5">
        {[10, 18, 26].map((r) => (
          <path
            key={r}
            d={
              "M" +
              (420 - r * 0.72) +
              " " +
              (58 - r * 0.71) +
              " a" +
              r +
              " " +
              r +
              " 0 0 0 0 " +
              r * 1.42 +
              "M" +
              (420 + r * 0.72) +
              " " +
              (58 - r * 0.71) +
              " a" +
              r +
              " " +
              r +
              " 0 0 1 0 " +
              r * 1.42
            }
          />
        ))}
        <circle cx="420" cy="58" r="3" fill="var(--leaf)" />
      </g>
      <use href="#tree" transform="translate(447 146) scale(.84)" />
      <use href="#tree" transform="translate(467 149) scale(.57)" />
      <use href="#tree" transform="translate(89 149) scale(.85)" />
      <use href="#tree" transform="translate(111 149) scale(.55)" />
      <path
        d="M29 153h456m-440 6h142m98 0h174m-362 6h45m241 0h39m-249 5h160m-110 7h33m71-11h44"
        stroke="var(--dusk)"
        strokeWidth="1.5"
      />
      <path
        d="M122 153h69m62 0h145m-43 7h61m-203 3h35m-81 4h24"
        stroke="var(--leaf)"
        strokeWidth="2.5"
      />
      <path
        d="M164 48q5-2 9 4 3-7 10-7m-38 16q5-1 7 3 1-4 6-5m201 16q4-2 7 3 2-5 8-6"
        stroke="var(--land)"
        strokeWidth="1.6"
      />
    </svg>
  );
}
