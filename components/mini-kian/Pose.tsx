import {
  Front,
  Profile,
  Turning,
  Palm,
  Shoe,
  ease,
  skin,
  hair,
  ink,
  shirt,
  paper,
} from './Drawing';

export type Point = [x: number, y: number];

// Each key is an anatomical landmark in the same drawing, in pencil units.
// The slower ends of the curve let the hand or foot pause on contact.
export function track(frame: number, ...keys: [number, number, number][]): Point {
  for (let i = 1; i < keys.length; i++) {
    const [from, x, y] = keys[i - 1],
      [to, u, v] = keys[i];
    if (frame <= to) {
      const t = ease(frame, from, to);
      return [x + (u - x) * t, y + (v - y) * t];
    }
  }
  const [, x, y] = keys[keys.length - 1];
  return [x, y];
}

export function at([x, y]: Point) {
  return `translate(${x} ${y})`;
}

export function angle([x, y]: Point, [u, v]: Point) {
  return (Math.atan2(x - u, v - y) * 180) / Math.PI;
}

// The head pivots around the base of the skull.
// The offset from the ear to the neck shortens as he turns to face us.
export function Head({
  neck,
  turn,
  tilt = 0,
  happy = false,
  blink = false,
  look = 0,
  down = 0,
  surprise = false,
}: {
  neck: Point;
  turn: number;
  tilt?: number;
  happy?: boolean;
  blink?: boolean;
  look?: number;
  down?: number;
  surprise?: boolean;
}) {
  const [x, y] = track(turn, [0, 53, -100], [0.35, 33, -108], [0.72, 11, -112], [1, 0, -114]);
  const slant = 1 - ease(turn, 0, 0.35);
  return (
    <g transform={at(neck)}>
      <path d={`M${-23 + 16 * slant} -59L-22-1Q-4 14 22-2L${23 + 36 * slant} -60`} fill={skin} />
      <g transform={`rotate(${tilt} 0 -10) translate(${x} ${y})`}>
        {turn < 0.17 ? (
          <Profile blink={blink} />
        ) : turn < 0.86 ? (
          <Turning turn={turn} blink={blink} look={look} />
        ) : (
          <Front
            yaw={0.52 * (1 - ease(turn, 0.84, 1))}
            blink={blink}
            look={look}
            down={down}
            surprise={surprise}
            smile={happy}
          />
        )}
      </g>
    </g>
  );
}

// Torso runs from the collar to the waistband. In profile the collar is
// closer to the chest and the near sleeve sits over the centre of the ribcage.
export function Tee({ neck, hip, turn }: { neck: Point; hip: Point; turn: number }) {
  const x = neck[0] - hip[0],
    y = neck[1] - hip[1],
    back = 55 + 14 * ease(x, 14, 32);
  const chest = 25 + 29 * turn;
  return (
    <g transform={at(hip)} data-shirt={turn}>
      <path
        fill={shirt}
        d={`M${x - 21} ${y - 5} Q${-back + 8 + Math.min(0, x)} ${y + 26} ${-back} -2 Q-42 13 3 9Q48 9 ${back - 2} -2 Q${back - 3 + Math.min(x, 0) * 0.68} ${y + 61} ${x + chest} ${y + 26} L${x + 21} ${y - 5}Z`}
      />
      <path
        d={`M${x - 29} ${y + 1}q7 12 14 14m${32 + turn * 6} -3q6-2 10-9M${-back + 25} -24q21 13 47 9m-43 9q21-1 38-8`}
        strokeWidth="4.4"
      />
    </g>
  );
}

type Sleeve = { shoulder: Point; elbow: Point };

export function shoulderAt(neck: Point, side: number): Point {
  return [neck[0] + side * 70, neck[1] + 24];
}

// Cut the sleeve across the upper arm. Its hem follows the elbow while
// the shoulder seam stays on the outside of the ribcage.
function cuff({ shoulder: [x, y], elbow: [ex, ey] }: Sleeve, side: number) {
  const length = Math.hypot(ex - x, ey - y);
  const dx = (ex - x) / length,
    dy = (ey - y) / length;
  const sleeve = Math.min(31, length * 0.62);
  const cx = x + dx * sleeve,
    cy = y + dy * sleeve;
  return {
    outer: [cx + side * dy * 25, cy - side * dx * 25],
    inner: [cx - side * dy * 25, cy + side * dx * 25],
    seam: [cx - 2 * dx, cy - 2 * dy],
    start: [cx + dx, cy + dy],
  };
}

// Both garments use the same hip anchor. Even with the knees spread,
// the waistband tucks inside the tee. Only the trouser legs flare out.
const waist = 62;
const hem = waist + 7;

// A single outline from collar to cuffs keeps sleeve caps off the chest.
export function FrontShirt({
  neck,
  hip,
  left,
  right,
}: {
  neck: Point;
  hip: Point;
  left: Sleeve;
  right: Sleeve;
}) {
  const [x, y] = neck,
    [hx, hy] = hip;
  const center = (left.shoulder[0] + right.shoulder[0]) / 2;
  const a = cuff(left, -1),
    b = cuff(right, 1);
  return (
    <g data-shirt="1">
      <path
        fill={shirt}
        d={`M${x - 20} ${y - 5}
        C${x - 48} ${y - 4} ${a.outer[0] + 14} ${Math.min(a.outer[1], y + 6)} ${a.outer}
        Q${a.seam} ${a.inner}
        Q${x - 66} ${y + 48} ${x - 65} ${y + 55}
        C${center - 60} ${y + 82} ${hx - 64} ${hy - 26} ${hx - hem} ${hy + 2}
        Q${hx - 8} ${hy + 16} ${hx + hem} ${hy + 3}
        C${hx + 65} ${hy - 27} ${center + 61} ${y + 75} ${center + 65} ${y + 55}
        Q${center + 66} ${y + 48} ${b.inner}
        Q${b.seam} ${b.outer}
        C${b.outer[0] - 14} ${Math.min(b.outer[1], y + 6)} ${center + 48} ${y - 4} ${x + 20} ${y - 5}Z`}
      />

      <path
        d={`M${x - 29} ${y}q8 13 17 14m28-1q10-4 13-13M${hx - 42} ${hy - 27}q12 8 32 7m-30 9q20 0 33-7`}
        strokeWidth="4"
      />
    </g>
  );
}

type Hand = 'wave' | 'relaxed' | 'keyboard' | 'grip' | 'rest';

function Fingers({ hand }: { hand: Hand }) {
  if (hand === 'wave') return <Palm />;
  if (hand === 'keyboard')
    return (
      <>
        <path
          fill={skin}
          data-fingers=""
          d="M-13-13Q8-23 24-18Q41-18 47 0Q50 12 39 10Q33 17 25 10Q17 17 8 12L-10 14"
        />
        <path d="M20 1Q24 3 25 10M33-2Q39 1 39 10" strokeWidth="4.5" />
      </>
    );
  if (hand === 'grip') return null;
  if (hand === 'rest')
    return (
      <>
        <path fill={skin} d="M-15 1Q-22-20-8-33Q0-41 7-32L18-21Q27-9 15 4" />
        <path d="M-12-27q8 3 11 9" strokeWidth="4.2" />
      </>
    );
  return (
    <>
      <path fill={skin} d="M-16 3Q-24-21-15-33Q-7-43 0-38Q11-48 17-35Q32-37 28-16L15 2" />
      <path d="M0-38v14m17-11-2 14" strokeWidth="4.4" />
    </>
  );
}

// The upper arm, sleeve and forearm use the same shoulder and elbow.
// Drawing the two outlines first leaves a soft continuous inside elbow.
export function Arm({
  shoulder,
  elbow,
  wrist,
  hand,
  rotation,
  side = 1,
  marks = false,
  tap,
  idleTap,
  sleeve = true,
}: {
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  hand: Hand;
  rotation: number;
  side?: number;
  marks?: boolean;
  tap?: number;
  idleTap?: 'near' | 'far';
  sleeve?: boolean;
}) {
  const line = `M${elbow}L${wrist}`;
  const start = sleeve ? shoulder : cuff({ shoulder, elbow }, side).start;
  const upper = `M${start}L${elbow}`;
  const cap = sleeve ? 'round' : 'butt';
  const handScale = hand === 'wave' ? 0.69 : hand === 'keyboard' ? 1 : 0.86;
  return (
    <g data-arm={side}>
      <path d={upper} strokeLinecap={cap} strokeWidth="40" />
      <g
        data-idle-tap={idleTap}
        style={tap ? { transformOrigin: `${elbow[0]}px ${elbow[1]}px` } : undefined}
        transform={tap ? `rotate(${tap})` : undefined}
      >
        <path d={line} strokeWidth="40" />
        <path d={line} strokeWidth="29" stroke={skin} />
        <g transform={`${at(wrist)} rotate(${rotation}) scale(${side * handScale} ${handScale})`}>
          <circle r="14.6" fill={skin} stroke="none" />
          <Fingers hand={hand} />
          {marks && (
            <path d="M41-86q23 8 30 30M57-106q30 9 39 39" stroke="var(--pencil)" strokeWidth="5" />
          )}
        </g>
      </g>
      <path d={upper} strokeLinecap={cap} strokeWidth="29" stroke={skin} />
      {sleeve && (
        <g transform={`${at(shoulder)} rotate(${angle(shoulder, elbow)}) scale(${-side} 1)`}>
          <path d="M8-18Q27-12 29 43Q-1 39-29 45L-25 1Q-20-16-7-18" fill={shirt} />
          <path d="M-24 33q8-3 15-3" strokeWidth="3.5" opacity=".7" />
        </g>
      )}
    </g>
  );
}

// A shoe has a different silhouette when the toe points toward us.
// Keeping the ankle in place also allows a heel to lift without sliding.
function Sneaker({
  ankle,
  tilt = 0,
  facing = 1,
}: {
  ankle: Point;
  tilt?: number;
  facing?: number;
}) {
  const dx = facing * 21;
  return (
    <g transform={`${at(ankle)} rotate(${tilt})`} data-shoe="">
      {facing === 1 ? (
        <Shoe />
      ) : (
        <>
          <path
            fill={paper}
            d={`M-19-9Q-8-5 19-10C${45 + dx} -6 ${53 + dx} 21 ${40 + dx} 30Q${dx} 41 ${dx - 40} 30C${dx - 51} 24 ${dx - 43} -4 -19-9Z`}
          />
          <path
            strokeWidth="4"
            d={`M${dx - 41} 23Q${dx} 31 ${dx + 42} 22M${dx * 0.4 - 14} 2q13-6 28-1m${dx * 0.25 - 32} 9q18-7 36 0`}
          />
        </>
      )}
    </g>
  );
}

export function Calf({
  knee,
  ankle,
  tilt = 0,
  facing = 1,
}: {
  knee: Point;
  ankle: Point;
  tilt?: number;
  facing?: number;
}) {
  return (
    <>
      <path d={`M${knee}L${ankle}`} strokeWidth="44" stroke={ink} />
      <path d={`M${knee}L${ankle}`} strokeWidth="32" stroke={skin} />
      <g transform={`${at(ankle)} rotate(${angle(knee, ankle)})`}>
        <path fill={paper} d="M-21-26L-21 6H21L21-26Q0-21-21-26Z" />
      </g>
      <Sneaker ankle={ankle} tilt={tilt} facing={facing} />
    </>
  );
}

// Each row traces the seat, the visible knee opening, the inseam and the
// far cuff in the artist's first-row drawings. Coordinates are desk-local.
type Cuffs = [Point, Point, Point, Point, Point, Point, Point, Point, Point, Point, Point, Point];
const seatedCuffs: Cuffs[] = [
  [
    [205, 259],
    [242, 268],
    [255, 223],
    [274, 228],
    [281, 230],
    [285, 239],
    [293, 235],
    [304, 237],
    [317, 237],
    [319, 252],
    [322, 201],
    [246, 208],
  ],
  [
    [189, 261],
    [226, 264],
    [251, 218],
    [263, 238],
    [270, 289],
    [280, 253],
    [283, 236],
    [296, 236],
    [316, 236],
    [319, 247],
    [324, 206],
    [246, 208],
  ],
  [
    [181, 262],
    [199, 261],
    [213, 236],
    [243, 231],
    [258, 226],
    [255, 252],
    [268, 275],
    [276, 254],
    [293, 230],
    [312, 241],
    [312, 205],
    [246, 210],
  ],
  [
    [180, 266],
    [207, 259],
    [227, 241],
    [235, 248],
    [239, 250],
    [244, 255],
    [250, 262],
    [269, 262],
    [287, 262],
    [292, 248],
    [296, 210],
    [246, 211],
  ],
];
function trouserEdge(frame: number, base: Cuffs) {
  let points = base;
  if (frame > 5 && frame < 10) {
    const from = Math.floor(frame);
    const a = seatedCuffs[from - 6] ?? base;
    const b = seatedCuffs[from - 5] ?? base;
    const t = ease(frame, from, from + 1);
    points = a.map(([x, y], i) => [x + (b[i][0] - x) * t, y + (b[i][1] - y) * t]) as Cuffs;
  }
  return `Q${points.join(' ')}`;
}

export function Shorts({
  hip,
  left,
  right,
  profile = 0,
  farProfile = 0,
  turnFrame = 0,
}: {
  hip: Point;
  left: Point;
  right: Point;
  profile?: number;
  farProfile?: number;
  turnFrame?: number;
}) {
  const [x, y] = hip;
  const [l, ly] = left,
    [r, ry] = right;
  // The inseam follows the turn of the hips. Both cuffs stay centred
  // on the knees, with a little more length visible on the near thigh.
  const middle = (l + r) / 2;
  const seam = middle + (x - middle) * (1 - profile) * (1 - farProfile);
  const low = ly + 4 - 11 * profile;
  const high = ry + 3 - 14 * farProfile;
  const outer = Math.min(l - 28, x - waist + 2);
  const rightEdge = r + 29 - 8 * farProfile;
  const innerX = Math.max(seam + 3, r - 31),
    innerY = high - 6 * farProfile;
  const joinY = y + 34 - 31 * profile;
  const mx = r + 4,
    my = high + 6 - 11 * farProfile;
  const endY = high - 3;
  const cuffs = trouserEdge(turnFrame, [
    [(outer + l) / 2 + 23, ly + 9 + 7 * profile],
    [l + 30 - 49 * profile, low + 21 * profile],
    [l + 32 - 48 * profile, low - 5 - 13 * profile],
    [seam, joinY],
    [(seam + innerX) / 2, (joinY + innerY) / 2],
    [innerX, innerY],
    [(innerX + mx) / 2, (innerY + my) / 2],
    [(innerX + 2 * mx + rightEdge) / 4, (innerY + 2 * my + endY) / 4],
    [(mx + rightEdge) / 2, (my + endY) / 2],
    [rightEdge, endY],
    [rightEdge - 2, y + 16 - 36 * farProfile],
    [x + waist, y + 5 - 17 * farProfile],
  ]);
  const fold = ease(turnFrame, 7, 8) - ease(turnFrame, 8, 9);
  return (
    <g data-shorts="">
      <path
        fill={hair}
        d={`M${x - waist} ${y - 6}
        Q${x - waist - 3} ${y + 8} ${outer} ${ly - 8}
        Q${outer - 1} ${ly + 7 + 8 * profile} ${outer + 13} ${ly + 6 + 8 * profile}
        ${cuffs}
        L${x + waist} ${y - 12}Z`}
      />
      {fold > 0 && (
        <path
          transform={`translate(${l + 15} ${ly - 15}) scale(${fold} 1)`}
          d="M0 0Q8 10 0 33Q21 30 18 7Q17-10 0 0Z"
          fill={hair}
          opacity={fold}
        />
      )}
      <path
        d={`M${seam} ${y + 34}l3-12 6-4m-47 2-8 7`}
        opacity={(1 - farProfile) * (1 - ease(turnFrame, 5, 6) + ease(turnFrame, 9, 10))}
        strokeWidth="4.2"
      />
    </g>
  );
}
