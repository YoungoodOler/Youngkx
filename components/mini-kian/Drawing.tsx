// All the drawings share one set of ink and paper fills, including the smaller
// figure at the topic cards. Coordinates are in the original drawing's units.
const paints = {
  skin: ['#ffdab3', 0.34],
  blue: ['#315697', 0.98],
  black: ['#382f29', 0.82],
  white: ['#fff3d9', 0.32],
  wood: ['#f8ba55', 0.6],
  grey: ['#ded9ce', 0.38],
} as const;

export function Paper() {
  return (
    <defs>
      <image id="kian-grain" href="/illustrations/paper-grain.webp" width="192" height="192" />
      {Object.entries(paints).map(([name, [color, opacity]]) => (
        <pattern
          key={name}
          id={`kian-${name}`}
          patternUnits="userSpaceOnUse"
          width="192"
          height="192"
        >
          <rect width="192" height="192" fill={color} stroke="none" />
          <use href="#kian-grain" opacity={opacity} />
        </pattern>
      ))}
      <clipPath id="kian-edge">
        <rect x="-10" y="-400" width="660" height="960" />
      </clipPath>
      <clipPath id="kian-behind">
        <rect x="-200" y="-300" width="400" height="300" />
      </clipPath>
    </defs>
  );
}

export const skin = 'url(#kian-skin)';
export const shirt = 'url(#kian-blue)';
export const hair = 'url(#kian-black)';
export const paper = 'url(#kian-white)';
export const wood = 'url(#kian-wood)';
export const ink = '#19130f';

export function progress(n: number, start: number, end: number) {
  return Math.min(1, Math.max(0, (n - start) / (end - start)));
}
export function ease(n: number, start: number, end: number) {
  const t = progress(n, start, end);
  return t * t * (3 - 2 * t);
}

// Both ears, cheeks and eyes are visible when he faces the reader. Only the
// gaze changes when he checks his grip, before looking back at the reader.
export function Front({
  blink = false,
  look = 0,
  down = 0,
  yaw = 0,
  surprise = false,
  smile = false,
}: {
  blink?: boolean;
  look?: number;
  down?: number;
  yaw?: number;
  surprise?: boolean;
  smile?: boolean;
}) {
  return (
    <g data-view="front">
      <path
        fill={hair}
        d="M-93 42Q-111 24-108-8L-117 3Q-116-22-96-51L-104-47Q-87-79-49-90L-61-91Q-31-105 12-99Q59-98 85-71L75-74Q106-59 113-29L105-36Q117-17 107 16L103 10 89 43Q71 80 37 86L-53 82Q-86 71-93 42Z"
      />
      <path
        fill={ink}
        strokeWidth="3.5"
        d="M-26-94Q-18-118 10-117Q-13-107-22-91M-26-94Q-37-113-61-103Q-41-103-29-89"
      />
      <path
        fill={skin}
        d="M-89 18Q-112 7-108 36Q-104 55-85 52C-69 95-32 108-1 107Q62 109 87 52C110 54 119 13 92 17L87 21Q84-28 36-61L18-43 22-55Q-2-32-23-30L-14-42Q-47-24-66-17L-58-29Q-81-16-86 22Z"
      />
      <path
        strokeWidth="4.5"
        d="M-90 31q-12-8-10 5m193-5q9-7 9 4M-91-29q-8 15-5 27m13-16-4 14M85-36Q96-24 97-5"
      />
      <g
        transform={`translate(${yaw * 23} ${down - yaw * 10}) rotate(${-5 * yaw}) scale(${1 - yaw * 0.12} 1)`}
      >
        <path
          fill={ink}
          strokeWidth="3.6"
          d="M-61-2Q-49-18-24-14L-23-6Q-43-8-60 3ZM20-14Q44-18 60-4L59 2Q45-7 22-6Z"
        />
        {blink || smile ? (
          <path
            d={smile ? 'M-51 25Q-44 7-31 21M29 21Q42 6 50 24' : 'M-53 17q9 10 21 1m61 0q12 8 22-2'}
            strokeWidth="5.5"
          />
        ) : (
          <g transform={`translate(${look} 0)`} fill={ink} stroke="none">
            <ellipse cx="-40" cy="18" rx="6.8" ry="11.5" />
            <ellipse cx="39" cy="18" rx="6.8" ry="11.5" />
          </g>
        )}
        <path d="M-3 18Q1 28 4 34Q4 38-4 39" strokeWidth="5" />
        {surprise ? (
          <ellipse cx="0" cy="62" rx="7" ry="9" fill={ink} stroke="none" />
        ) : (
          <path
            d={smile ? 'M-32 56Q0 83 32 55m-4-3 8 7' : 'M-26 60Q-1 72 25 57m-4-2 7 6'}
            strokeWidth="5"
          />
        )}
      </g>
    </g>
  );
}

export function Profile({ blink = false }: { blink?: boolean }) {
  return (
    <g data-view="profile">
      <path
        fill={hair}
        d="M-65 73Q-91 60-91 44L-87 60Q-105 52-109 11L-113 19Q-119-1-104-33L-119-16Q-107-51-81-68L-88-67Q-59-91-27-95Q36-107 86-73L68-77Q107-60 116-33L108-37Q119-18 112 10L108 1Q107 24 84 35Z"
      />
      <path
        fill={ink}
        strokeWidth="3"
        d="M-31-90Q-21-122 9-112Q-14-111-29-91M-32-91Q-43-111-67-100Q-49-99-32-91"
      />
      <path
        fill={skin}
        d="M-65 73-55 62Q-74 50-62 27Q-49 7-28 25L-22 17-21 23-6 11-10 25 18-11Q40-15 63-38L58-23 78-39Q102 3 74 56C91 64 93 80 70 80Q47 125 4 119Q-15 117-31 104"
      />
      <path d="M-56 62Q-48 68-36 63M-45 48Q-51 40-39 36Q-48 30-54 36M18-11Q-17-2 27-32M-65 32Q-67 14-55-4M-78 27Q-82 13-73-6M-85 45Q-81 62-69 69M-40 16-26-4" />
      <path d="M42 7Q54-3 77 6L74 13Q54 6 42 9Z" fill={ink} strokeWidth="4" />
      {blink ? (
        <path d="M45 42q7 7 16 4" />
      ) : (
        <ellipse
          transform="rotate(23 55 41)"
          cx="55"
          cy="41"
          rx="6.4"
          ry="12.3"
          stroke="none"
          fill={ink}
        />
      )}
      <path d="M28 85Q36 98 57 102" />
    </g>
  );
}

// The visible ear moves towards the outside of the head as the far
// cheek turns into view. The nose is either on the silhouette or inside
// the cheek, never both. All landmarks share the same eye line.
export function Turning({ turn, blink, look }: { turn: number; blink: boolean; look: number }) {
  const t = progress(turn, 0.17, 0.92);
  const cheek = ease(t, 0.22, 0.92);
  const profile = turn < 0.53;
  const ear = -50 - 40 * t;
  const earY = 43 - 10 * t;
  const fringe = 68 - 30 * t;
  const forehead = 82 + 10 * cheek;
  // Follow the redrawn cheek and exposed neck at poses 07 and 08.
  // At 08 the bridge moves inside the cheek, before the eyes reopen.
  const turnIn = ease(turn, ease(7, 4, 13), ease(8, 4, 13));
  const tip = 5 * (1 - turnIn);
  const bridge = ease(turnIn, 0.32, 0.86);
  const jaw = profile
    ? `M${-20 - 17 * turnIn} ${97 - 6 * turnIn}
       Q${-2 - 20 * turnIn} ${105 + 7 * turnIn} ${22 - 17 * turnIn} ${111 + 1.5 * turnIn}
       Q${62 + 4 * turnIn} ${114 - 2 * turnIn} ${forehead - 4} ${60 - 2 * turnIn}`
    : `M${ear + 8} ${earY + 19}
       C${ear + 19} 94 -25 ${115 - 8 * t} ${10 - 10 * t} ${115 - 8 * t}
       Q${67 - 5 * t} ${115 - 8 * t} ${forehead - 4} ${61 - 6 * t}`;
  const eyeY = 38 - 20 * ease(t, 0, 1);
  const near = 47 - 80 * t;
  const far = 70 - 22 * cheek;
  const farWidth = 0.46 + 0.54 * cheek;
  const mouth = 47 - 40 * t;
  const nose = 82 - 68 * t;
  const farEar = ease(t, 0.78, 1);
  return (
    <g data-view={profile ? 'turning' : 'three-quarter'}>
      <path
        fill={hair}
        d="M-76 67Q-98 59-104 20L-110 36Q-118 13-107-17L-118-1Q-114-34-91-51L-103-46Q-85-80-42-89L-54-92Q-12-104 29-96Q71-91 91-64L79-70Q107-55 115-23L106-31Q116-9 107 12L104 5Q102 32 79 48L12 88Q-40 96-76 67Z"
      />
      <path
        fill={ink}
        strokeWidth="3.4"
        d="M-30-91Q-20-117 9-115Q-14-109-26-90M-31-91Q-44-111-65-99Q-45-102-34-89"
      />
      {farEar > 0 && (
        <g transform={`translate(87 34) scale(${farEar} 1)`}>
          <path fill={skin} d="M-5-12Q17-24 20-6Q23 17-6 19" />
          <path d="M3 0q10-9 9 3" strokeWidth="4" />
        </g>
      )}
      <path
        fill={skin}
        d={`${jaw}
     C${forehead + tip} ${54 - 6 * t} ${forehead + tip + 1} ${48 - 8 * t} ${forehead + 1} ${41 - 10 * t}
     Q${forehead + 7} -11 ${fringe} ${-43 - 17 * t}
     L${fringe - 16} ${-29 - 11 * t}l4-13
     Q${fringe - 29} -20 ${fringe - 55} ${-10 - 18 * t}l7-13
     Q${ear + 47} ${6 - 19 * t} ${ear + 26} ${12 - 23 * t}l5-12
     Q${ear + 12} ${8 - 19 * t} ${ear + 11} ${earY - 11}
     C${ear - 19} ${earY - 31} ${ear - 23} ${earY + 21} ${ear + 8} ${earY + 19}${profile ? '' : 'Z'}`}
      />
      {profile && (
        <>
          <path
            fill={skin}
            stroke="none"
            d={`M${ear + 5} ${earY + 21}
          Q${-70 + 5 * turnIn} 58 ${-68 + 4 * turnIn} 73
          Q-55 84 -57 104
          Q-41 115 -18 103
          L-15 93L-25 72L${ear + 10} ${earY + 20}Z`}
          />
          <path d={jaw} fill="none" />
          <path d={`M${-68 + 4 * turnIn} 73Q-55 84 -57 104`} />
        </>
      )}
      <path
        transform={`translate(${ear} ${earY})`}
        d="M-5-1q6-7 13-2q-7 4-1 9M-16-8q-4-9 0-25m10 15q-3-8 2-19"
        strokeWidth="4.5"
      />
      <g transform={`translate(${near} ${eyeY})`}>
        <path fill={ink} strokeWidth="3.3" d="M-18-25Q-4-38 17-32L16-25Q-4-29-18-21Z" />
        {blink ? (
          <path d="M-10 0q9 10 20 0" strokeWidth="5" />
        ) : (
          <ellipse fill={ink} stroke="none" cx={look * 0.4} cy="0" rx="6.6" ry="11" />
        )}
      </g>
      {t > 0.28 && (
        <g transform={`translate(${far} ${eyeY}) scale(${farWidth} 1)`}>
          <path fill={ink} strokeWidth="3.4" d="M-16-32Q2-37 18-24L18-20Q1-29-16-25Z" />
          {blink ? (
            <path d="M-10 0q10 9 20 0" strokeWidth="5" />
          ) : (
            <ellipse fill={ink} stroke="none" cx={look * 0.4} cy="0" rx="6.6" ry="11" />
          )}
        </g>
      )}
      {bridge > 0 && (
        <path
          d={`M${nose} ${eyeY + 1}q3 9 7 14q2 5-7 6`}
          strokeWidth={profile ? 4 : 5}
          opacity={bridge}
        />
      )}
      {bridge < 1 && <path d="M76 40q6 2 8 8" strokeWidth="5" opacity={1 - bridge} />}
      <path
        transform={`translate(${mouth} ${80 - 20 * t}) scale(${0.73 + 0.27 * t} 1)`}
        d="M-26 0Q-2 13 25-2m-4-3 7 7"
        strokeWidth="5.4"
      />
    </g>
  );
}

export function Palm() {
  return (
    <g>
      <path
        fill={skin}
        d="M-19 7Q-34-7-40-31C-47-56-29-59-22-36L-19-28-21-58C-21-79-4-79-4-59L-2-43 3-68Q6-83 17-76Q23-72 16-43L25-60C34-74 45-65 39-51L29-33Q47-52 51-39Q56-29 27-1L19 6"
      />
      <path d="M-20-30q15 3 17 17" stroke="#da8750" strokeOpacity=".45" strokeWidth="3" />
    </g>
  );
}

export function Shoe() {
  return (
    <g>
      <path fill={paper} d="M-20-7Q-30 5-28 24Q-26 35 27 34Q77 35 70 14Q65-6 23-13Q13-7 6-7Z" />
      <path d="M12 0Q23-8 31-7M24 5Q34-3 44-3M-24 24Q11 29 65 23" strokeWidth="4" />
    </g>
  );
}
