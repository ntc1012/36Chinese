// Layered ink landscape, drawn in a fixed coordinate system.
function Pine({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="currentColor">
      <path d="M-2 0L0 -62L2 0Z" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          transform={`translate(0 ${-63 + i * 8}) scale(${0.35 + i * 0.16})`}
          d="M0 -8Q-4 2 -17 8L-10 7L-14 10L0 6L13 10L10 7L18 9Q5 2 0 -8"
        />
      ))}
    </g>
  );
}
export default function Landscape() {
  return (
    <svg
      className="land"
      aria-hidden="true"
      viewBox="0 0 720 280"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="mist" x2="0" y2="1">
          <stop stopColor="#88a19a" />
          <stop offset="1" stopColor="#f5eddb" />
        </linearGradient>
        <filter id="paper">
          <feTurbulence
            baseFrequency=".55"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <circle cx="436" cy="92" r="56" fill="#e36b50" />
      <path
        fill="#fff5dd"
        opacity=".68"
        d="M283 88l107 -4 82 3ZM443 62l100 -4 74 3ZM322 116l105 -6 120 5Z"
      />
      {[0, 1, 2].map((i) => {
        const height = (x: number) =>
          [152, 186, 220][i] -
          x * 0.1 +
          25 * Math.sin(x / 48 + i * 3) +
          12 * Math.cos(x / 22 + i * 6) +
          4 * Math.sin(x / 6) +
          2 * Math.cos(x * 3);
        return (
          <path
            key={i}
            fill="url(#mist)"
            opacity={0.35 + i * 0.28}
            d={
              "M0 260 " +
              Array.from(
                { length: 361 },
                (_, j) => "L" + j * 2 + " " + height(j * 2),
              ).join(" ") +
              "V260Z"
            }
          />
        );
      })}
      <path fill="#edf0df" d="M0 216Q360 201 720 217V280H0Z" />
      {Array.from({ length: 34 }, (_, i) => (
        <path
          key={i}
          stroke="#b2c7b9"
          d={`M${(i * 137) % 660} ${218 + ((i * 17) % 62)}h${20 + i * 2}`}
        />
      ))}
      <g color="#76948b">
        {Array.from({ length: 50 }, (_, i) => (
          <Pine
            key={i}
            x={10 + i * 6}
            y={201 + 17 * Math.sin(i / 11)}
            s={0.32 + 0.2 * Math.cos(i * 13)}
          />
        ))}
      </g>
      <path fill="#78998d" d="M0 160Q152 151 241 205L354 222H0Z" />
      <g transform="translate(564 171)">
        <path d="M0 -126L-4 -97H4Z" fill="#284c49" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g
            key={i}
            transform={`translate(0 ${-95 + i * 19}) scale(${0.62 + i * 0.13} 1)`}
          >
            <path fill="#8c4837" d="M-25 0H25V21H-25Z" />
            {[-18, -9, 0, 9, 18].map((x) => (
              <rect
                key={x}
                fill="#f6c488"
                x={x - 2}
                y="5"
                width="4"
                height="10"
              />
            ))}
            <path
              fill="#243f40"
              d="M0 -15Q-29 5 -46 -5L-36 4Q0 0 36 4L46 -5Q29 5 0 -15"
            />
            <path stroke="#d39964" fill="none" d="M-40 0Q0 -5 40 0" />
          </g>
        ))}
      </g>
      <g color="#395e59">
        {Array.from({ length: 60 }, (_, i) => (
          <Pine
            key={i}
            x={425 + i * 5}
            y={215 - i * 0.92 + 9 * Math.cos(i / 5)}
            s={0.24 + (i % 9) * 0.046 + (i > 40 ? 0.55 : 0)}
          />
        ))}
      </g>
      <path
        fill="#365b55"
        d="M340 237L448 201L472 203L519 178L560 169L624 181L720 110V280H557L452 251Z"
      />
      <g color="#203f3f">
        {[665, 707, 628, 580, 490, 517, 400].map((x, i) => (
          <Pine key={x} x={x} y={238 + i * 3} s={2.5 - i * 0.31} />
        ))}
      </g>
      <path
        fill="#203f3f"
        d="M720 166L641 207L601 230L558 226L491 252L466 248L328 280H720Z"
      />
      <g fill="#344842">
        {[
          [284, 73],
          [322, 47],
          [348, 63],
          [260, 53],
        ].map(([x, y], i) => (
          <path
            key={i}
            transform={`translate(${x} ${y}) scale(${1 - i * 0.13})`}
            d="M-14 -4Q-3 -3 0 2Q5 -6 15 -7Q4 -3 0 6Q-6 -1 -14 -4"
          />
        ))}
      </g>
      <path
        fill="#394d46"
        d="M245 241q35 4 60 -2l-10 7h-38zM269 241v-11l-6 10zm0 -12h-4l2 -4z"
      />
      <rect width="720" height="280" opacity=".13" filter="url(#paper)" />
    </svg>
  );
}
