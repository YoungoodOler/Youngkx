import { ease, progress, hair, Front, skin, shirt } from './Drawing';
import { Head, Arm, Tee, Calf, at, angle, type Point } from './Pose';

// Coordinates are relative to the card, with the pavement at y=0.
// A foot stays at one spot for the entire supporting half of a step.
const stride = 73,
  start = -202,
  stepFrames = 16;
function step(frame: number, near: boolean, lean: number) {
  const offset = near ? 1 : 0;
  const beat = frame / stepFrames + offset;
  const cycle = Math.floor(beat / 2) * 2 - offset;
  const swing = progress(frame / stepFrames - cycle, 1, 2);
  const forward = ease(swing, 0, 1);
  const lift = Math.sin(swing * Math.PI);
  const foot = start + (cycle + 0.5 + 2 * forward) * stride;
  const ankle: Point = [foot, -34 - 30 * lift];
  const tilt = lift * (33 - 46 * swing);
  const hipX = start + (frame / stepFrames) * stride - 10 * lean;
  const hipY = -150 - 9 * Math.sin((frame / stepFrames) * Math.PI) ** 2 + 3 * lean;
  const hip: Point = [hipX + (near ? -1 : 1) * (6 + 5 * lean), hipY];
  const dx = ankle[0] - hip[0],
    dy = ankle[1] - hip[1];
  const distance = Math.hypot(dx, dy);
  const thigh = 56,
    shin = 70;
  const along = (thigh * thigh + distance * distance - shin * shin) / (2 * distance);
  const bend = Math.sqrt(Math.max(0, thigh ** 2 - along ** 2));
  const knee: Point = [
    hip[0] + (along * dx + bend * dy) / distance,
    hip[1] + (along * dy - bend * dx) / distance,
  ];
  return { hip, knee, ankle, tilt };
}

function WalkingLeg({ leg }: { leg: ReturnType<typeof step> }) {
  const { hip, knee } = leg;
  return (
    <>
      <Calf {...leg} />
      <g transform={`${at(hip)} rotate(${angle(hip, knee)})`}>
        <path fill={hair} d="M-38-14Q-40 16-35 48Q-6 57 35 49Q41 29 34-16Z" />
        <path d="M-14 12l-7 11" strokeWidth="4" />
      </g>
    </>
  );
}

// The card edge masks the rest of his body. Finish retracting before
// replacing the face, so the viewer never sees a turn during the walk.
function Peek({ frame }: { frame: number }) {
  const reach = ease(frame, 0, 13) - ease(frame, 19, 31);
  const grip = ease(frame, 2, 8) - ease(frame, 24, 30);
  return (
    <g data-cadence={frame < 19 ? 'peek' : 'retract'}>
      <g transform={`translate(${-144 + 216 * reach} ${-358 - 20 * reach}) rotate(15)`}>
        <path fill={shirt} d="M-120 92Q-45 86-21 117L-16 182L-121 160Z" />
        <Front
          look={-6 + ease(frame, 11, 17) * 6}
          blink={Math.round(frame) === 10}
          smile={frame >= 17 && frame <= 22}
        />
      </g>
      <g transform={`translate(${-38 + 41 * grip} -232) rotate(-6)`}>
        <path d="M-25-32Q20-41 18-19Q31-11 23 3Q30 20 15 26Q9 36-24 30Z" fill={skin} />
        <path d="M18-19l-20 1M23 3H0M15 26L-1 24" strokeWidth="4.5" />
      </g>
    </g>
  );
}

export default function Walk({ frame }: { frame: number }) {
  if (frame < 34) return <Peek frame={frame} />;

  const f = progress(frame, 34, 82) * 4 * stepFrames;
  const lean = ease(frame, 82, 98);
  const near = step(f, true, lean),
    far = step(f, false, lean);
  const hip: Point = [(near.hip[0] + far.hip[0]) / 2, near.hip[1]];
  const [x, y] = hip;
  const neck: Point = [x + 14 - 21 * lean, y - 160 + 3 * lean];
  const swing = Math.cos((f / stepFrames) * Math.PI) * (1 - ease(frame, 74, 86));

  function arm(side: number) {
    const shoulder: Point = [neck[0] + side * 10, neck[1] + 25];
    const sway = -side * swing;
    const elbow: Point = [
      shoulder[0] + 26 * sway + (side < 0 ? -43 : 27) * lean,
      shoulder[1] + 53 - 7 * sway * sway - 20 * lean,
    ];
    const wrist: Point = [
      elbow[0] + 9 + 23 * sway + (side < 0 ? 32 : 11) * lean,
      elbow[1] + 51 - 9 * sway - (side < 0 ? 18 : 4) * lean,
    ];
    return (
      <Arm
        shoulder={shoulder}
        elbow={elbow}
        wrist={wrist}
        side={side}
        hand={side < 0 && lean > 0.6 ? 'rest' : 'relaxed'}
        rotation={170 - 30 * sway - (side < 0 ? 25 : 14) * lean}
      />
    );
  }
  return (
    <g data-cadence={frame < 82 ? 'walk' : 'lean'}>
      <path
        transform={`translate(${x + 10 * lean} 0)`}
        d="M-94 0l45-7-20 10 78-7-14 7 93-8-18 10 48-8"
        stroke="var(--pencil)"
        strokeWidth="4"
      />
      {arm(1)}
      <WalkingLeg leg={far} />
      <WalkingLeg leg={near} />
      <Tee neck={neck} hip={hip} turn={0} />
      {arm(-1)}
      <Head neck={neck} turn={0} tilt={-5} blink={frame >= 95} />
    </g>
  );
}
