import { ease, shirt, paper, wood } from './Drawing';
import { Arm, Calf, Head, Tee, Shorts, FrontShirt, shoulderAt, track, type Point } from './Pose';

function Table() {
  return (
    <>
      <path
        d="M46 353Q110 326 62 351L96 345 71 357 137 345 101 357 202 345 166 354 265 344 223 352 380 343 348 352 411 342 390 356 457 342 429 353 488 343 456 354 546 347 504 358Q553 347 578 351"
        strokeWidth="3.4"
        stroke="var(--pencil)"
      />
      <g fill={wood}>
        <path d="M130 284 111 348Q110 357 128 354L154 284M174 284 192 349Q199 356 209 350L196 284" />
        <path
          data-seat=""
          d="M105 279Q101 257 170 259Q223 255 236 270Q244 293 200 292Q102 293 105 279Z"
        />
        <path d="M490 206 500 348Q502 359 518 350L511 201M346 208 332 348Q333 358 350 351L374 208" />
      </g>
      <path
        d="m350 232 22-11m-21 16 20-9m121-2 17 7m-17 1 17 6m-378 63 13-5m27-5 23 4"
        strokeWidth="3.8"
      />
    </>
  );
}

function Computer() {
  return (
    <>
      <path
        d="M277 198Q272 184 369 181L540 188Q559 186 555 201Q557 214 539 214Q421 222 286 213Q274 211 277 198Z"
        fill={wood}
      />
      <path data-keyboard="" fill="url(#kian-grey)" d="M281 188L302 173 425 173 410 192 285 192Z" />
      <path strokeWidth="3.2" d="M312 180h89m-95 6h90" strokeDasharray="9 6" />
      <path
        fill="url(#kian-grey)"
        d="M413 191Q407 190 412 181L454 74Q455 66 469 67L532 69Q540 69 535 80L494 185Z"
      />
      <path stroke={paper} strokeWidth="11" d="M477 89 464 103 471 113M490 89 496 102 482 113" />
      <path stroke={shirt} strokeWidth="5" d="M477 89 464 103 471 113M490 89 496 102 482 113" />
    </>
  );
}

export function Desk() {
  return (
    <>
      <Table />
      <Computer />
    </>
  );
}

function SeatedLegs({ frame, hip }: { frame: number; hip: Point }) {
  // Each foot follows its knee. The nearer foot clears the stool before
  // the far one pivots. The shin never swings through the other leg.
  const near = ease(frame, 5, 12);
  const far = ease(frame, 6.8, 13.6);
  const plant = ease(frame, 22, 31);
  const lift = Math.sin(near * Math.PI);
  const left: Point = [273 - 128 * near + 9 * plant, 247 + 12 * near - 5 * lift + 4 * plant];
  const tuck = ease(frame, 8, 9) - ease(frame, 9, 10);
  const right: Point = [298 - 74 * far + 8 * plant - 9 * tuck, 252 + 7 * far + 2 * plant];
  const nearAnkle: Point = [left[0] - 15 + 12 * near - plant, 320 - 12 * lift];
  const farAnkle: Point = [
    right[0] + 5 + 3 * far - 4 * plant,
    316 + 2 * far - 7 * Math.sin(far * Math.PI),
  ];
  return (
    <>
      <Calf knee={right} ankle={farAnkle} facing={1 - 0.7 * far - 0.06 * plant} />
      <Calf
        knee={left}
        ankle={nearAnkle}
        tilt={-3 * lift}
        facing={1 - 1.26 * near - 0.08 * plant}
      />
      <Shorts
        hip={hip}
        left={left}
        right={right}
        profile={1 - near}
        farProfile={1 - far}
        turnFrame={frame}
      />
    </>
  );
}

export const takeoffNeck: Point = [196, 111];
const takeoffHip: Point = [193, 214];

export default function AtDesk({ frame }: { frame: number }) {
  // The pelvis rests on the stool. The upper body straightens over it
  // before the wave. From frames 13–21 only the raised forearm moves.
  const turn = ease(frame, 4, 13);
  const ready = ease(frame, 22, 31);
  const neck = track(frame, [4, 237, 107], [13, 184, 91], [22, 184, 91], [31, ...takeoffNeck]);
  const hip = track(frame, [5, 184, 222], [13, 184, 214], [22, 184, 214], [31, ...takeoffHip]);
  const tilt = 4 * ready;
  const cel = Math.round(frame);
  // Leave the keys first, settle the near hand on the knee, then lift the
  // other hand. Keep the wrist outside the rotating shoulder throughout.
  const front = frame >= 6.65;
  const angle = 1 - ease(frame, 6.65, 11);
  const open = ease(frame, 4.4, 9.5);
  const farShoulder: Point = front
    ? shoulderAt([neck[0] - 31 * angle, neck[1]], 1)
    : [neck[0] + 22 + 30 * open, neck[1] + 24];
  const nearShoulder: Point = front
    ? shoulderAt([neck[0] + 7 * angle, neck[1]], -1)
    : [neck[0] - 24 - 40 * open, neck[1] + 24];
  const farElbow = track(
    frame,
    [5, 284, 164],
    [6.65, 283, 169],
    [7.25, 286, 172],
    [8, 289, 171],
    [10, 287, 159],
    [13, 299, 137],
    [22, 299, 137],
    [25, 285, 157],
    [28, 272, 164],
    [31, 280, 181],
  );
  const farWrist = track(
    frame,
    [5, 327, 164],
    [8, 333, 158],
    [10, 333, 144],
    [13, 326, 94],
    [22, 326, 94],
    [24, 334, 127],
    [26, 311, 186],
    [28, 277, 212],
    [31, 286, 229],
  );
  const nearElbow = track(
    frame,
    [4, 232, 181],
    [6, 195, 179],
    [6.65, 165, 174],
    [7.25, 149, 171],
    [8, 138, 172],
    [10, 112, 168],
    [13, 97, 160],
    [22, 97, 160],
    [31, 111, 181],
  );
  const nearWrist = track(
    frame,
    [4, 279, 172],
    [6, 239, 187],
    [7.25, 190, 197],
    [8, 177, 204],
    [10, 144, 205],
    [13, 127, 198],
    [22, 127, 198],
    [26, 115, 211],
    [31, 106, 229],
  );
  const swing =
    Math.sin(((frame - 13) * Math.PI) / 4) * (ease(frame, 11, 14) - ease(frame, 20, 23));
  farWrist[0] += 8 * swing;
  farWrist[1] += 6 * swing;
  const hold = cel >= 13 && cel <= 21;
  const rot = 84 - 56 * ease(frame, 9, 13) + 15 * swing + 144 * ease(frame, 22, 28);
  const typing = 1 - ease(frame, 3, 4);
  const tap = 1.5 * Math.cos(Math.PI * frame);
  const left = { shoulder: nearShoulder, elbow: nearElbow };
  const right = { shoulder: farShoulder, elbow: farElbow };
  const nearArm = (
    <Arm
      {...left}
      wrist={nearWrist}
      sleeve={!front}
      hand={frame < 6.5 ? 'keyboard' : 'relaxed'}
      rotation={
        frame < 6.5
          ? 20 * ease(frame, 4, 7)
          : 114 + 28 * ease(frame, 7, 12) + 46 * ease(frame, 22, 30)
      }
      side={frame < 6.5 ? 1 : -1}
      tap={typing * (-0.5 - tap)}
      idleTap={frame === 0 ? 'near' : undefined}
    />
  );
  return (
    <>
      <Table />
      <SeatedLegs hip={hip} frame={frame} />
      <Computer />
      <Arm
        {...right}
        wrist={farWrist}
        sleeve={!front}
        hand={frame < 8 ? 'keyboard' : frame < 10 ? 'relaxed' : frame < 25 ? 'wave' : 'relaxed'}
        rotation={frame < 8 ? -8 * ease(frame, 5, 8) : rot}
        tap={typing * (-0.5 + tap)}
        idleTap={frame === 0 ? 'far' : undefined}
        marks={hold}
      />
      {front ? (
        <FrontShirt hip={hip} neck={neck} left={left} right={right} />
      ) : (
        <Tee hip={hip} neck={neck} turn={turn} />
      )}
      <Head
        turn={turn}
        neck={neck}
        tilt={tilt}
        happy={hold}
        blink={cel === 7 || cel === 8 || cel === 25 || cel === 26}
        down={ready * 6}
      />
      {nearArm}
      {frame < 0.5 && (
        <path
          opacity={1 - ease(frame, 0, 0.5)}
          d="M339 133l-3-8m16 6 4-12m7 16 9-8"
          stroke="var(--pencil)"
          strokeWidth="4"
        />
      )}
    </>
  );
}
