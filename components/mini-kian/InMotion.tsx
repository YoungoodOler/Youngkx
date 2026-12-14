import { Front, skin, ease, progress } from './Drawing';
import { Arm, Head, FrontShirt, shoulderAt, type Point, Shorts, Calf, track } from './Pose';

// Distance from the collar to the divider on first contact. Both hands
// meet it before the shoulders disappear below it.
export const reach = 110;
export function sink(frame: number) {
  const impact = progress(frame, 50, 57);
  return (
    119 -
    (119 + reach) * (1 - impact) ** 2 -
    94 * ease(frame, 58, 70) -
    8 * Math.sin(Math.PI * progress(frame, 70, 76)) +
    229 * ease(frame, 76, 89)
  );
}

export function Jump({ frame }: { frame: number }) {
  const hip = track(frame, [31, -3, 103], [36, 0, 158], [41, 0, 151], [46, 0, 161]);
  const left = track(frame, [31, -42, 152], [36, -37, 213], [41, -47, 197], [46, -38, 217]);
  const right = track(frame, [31, 36, 150], [36, 39, 213], [41, 49, 208], [46, 38, 217]);
  const kick = ease(frame, 36, 41) - ease(frame, 41, 47);
  const leftAnkle = track(frame, [31, -46, 209], [36, -45, 295], [41, -68, 259], [47, -47, 302]);
  const rightAnkle = track(frame, [31, 40, 207], [36, 42, 293], [41, 66, 284], [47, 46, 302]);
  const spread = ease(frame, 32, 39);
  const gather = ease(frame, 40, 47);
  const rotate = 172 - 106 * spread + 97 * gather;
  const neck: Point = [0, 0];
  const [ex, ey] = track(
    frame,
    [31, 84, 70],
    [36, 114, 49],
    [40, 119, 30],
    [44, 114, 52],
    [48, 104, 63],
    [50, 102, 65],
    [53, 106, 52],
  );
  const [wx, wy] = track(
    frame,
    [31, 90, 118],
    [36, 161, 57],
    [40, 165, 9],
    [44, 160, 76],
    [46, 133, 95],
    [50, 110, reach - 14],
  );
  function arm(side: number) {
    const elbow: Point = [side * ex, ey];
    return { side, shoulder: shoulderAt(neck, side), elbow };
  }
  const a = arm(-1),
    b = arm(1);
  return (
    <>
      <Calf knee={left} ankle={leftAnkle} tilt={-10 * kick} facing={-0.34 - 0.2 * kick} />
      <Calf knee={right} ankle={rightAnkle} tilt={12 * kick} facing={0.24 + 0.2 * kick} />
      <Shorts hip={hip} left={left} right={right} />
      {[a, b].map((limb) => (
        <Arm
          key={limb.side}
          {...limb}
          sleeve={false}
          wrist={[limb.side * wx, frame > 50 ? -sink(frame) - 14 : wy]}
          hand={frame < 34 ? 'relaxed' : frame < 44 ? 'wave' : frame < 46 ? 'relaxed' : 'grip'}
          rotation={limb.side * rotate}
        />
      ))}
      <FrontShirt neck={neck} hip={hip} left={a} right={b} />
      <Head
        neck={neck}
        turn={1}
        tilt={4 - 6 * spread + 2 * gather}
        blink={Math.round(frame) === 32 || frame >= 50}
        happy={frame >= 34 && frame < 40}
        surprise={frame >= 43}
        down={6 * gather}
      />
    </>
  );
}

export function Ledge({ frame }: { frame: number }) {
  const look = -6 + 6 * ease(frame, 65, 71);
  return (
    <g transform={`translate(0 -114) rotate(${look * 0.36})`}>
      <Front blink={frame < 62 || frame > 82} look={look} smile={frame >= 72 && frame <= 77} />
    </g>
  );
}

// The knuckles pass in front of the divider. At release both hands
// uncurl and slip behind it, at full size even when scrolling backwards.
export function Grips({ frame, drop }: { frame: number; drop: number }) {
  const approach = ease(frame, 46, 50);
  const release = ease(frame, 78, 84);
  const y =
    frame < 50 ? drop + 109 + approach : -9 * ease(frame, 78, 80) + 53 * ease(frame, 80, 85);
  const x = 133 - 23 * approach;
  const open = 1 - approach + release;
  return (
    <>
      {frame >= 50 && (
        <path
          d="M-145 0H145"
          stroke="var(--pencil)"
          strokeWidth="2.6"
          opacity={0.72 * (1 - release)}
        />
      )}
      <clipPath id="kian-fingers">
        <rect x="-200" y="-900" width="400" height={926 - 26 * ease(frame, 79, 81)} />
      </clipPath>
      <g clipPath="url(#kian-fingers)">
        {[-1, 1].map((side) => (
          <g data-grip={side} key={side} transform={`translate(${side * x} ${y}) scale(${side} 1)`}>
            <path
              fill={skin}
              d={`M-29 0Q-31-30-2-31Q28-32 28-4
            L28 ${2 + 6 * open}Q26 ${14 + 6 * open} 14 ${11 + 6 * open}
            Q8 ${23 + 8 * open} -4 ${16 + 8 * open}Q-19 ${21 + 7 * open} -20 ${10 + 7 * open}Q-29 11-29 0Z`}
            />
            <path
              d={`M-20 ${10 + 7 * open}v-12m16 ${18 + open}v-16m18 ${11 - 2 * open}v-12`}
              strokeWidth="4.7"
            />
          </g>
        ))}
      </g>
      {frame > 50 && frame < 55 && (
        <path
          d="m-151-20-20-9m18 23h-28m334-15 20-10m-16 24 24-2"
          stroke="var(--pencil)"
          opacity={1 - ease(frame, 51, 55)}
        />
      )}
    </>
  );
}
