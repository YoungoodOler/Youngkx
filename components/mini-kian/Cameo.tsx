import { Front, hair, ink, Palm, Paper, paper, skin, wood } from './Drawing';
import { Calf, FrontShirt, Shorts, type Point } from './Pose';
import './cameo.css';

type Scene = 'articles' | 'links' | 'repo';
const hip: Point = [0, -34];
const neck: Point = [0, -146];
const left: { shoulder: Point; elbow: Point } = { shoulder: [-67, -122], elbow: [-83, -76] };
const right: typeof left = { shoulder: [67, -122], elbow: [83, -76] };

function Legs() {
  return (
    <>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 43} -4) scale(${side} 1)`}>
          <Calf knee={[0, 0]} ankle={[6, 69]} facing={0.48} tilt={-5} />
        </g>
      ))}
      <Shorts hip={hip} left={[-43, -4]} right={[43, -4]} />
    </>
  );
}

function Book() {
  return (
    <g transform="translate(0 -9) scale(.86)">
      <path
        fill="#408ecb"
        d="M0-117Q-42-145-112-144L-93-41Q-43-44 0-22Q43-44 93-41L112-144Q42-145 0-117Z"
      />
      <path
        fill={paper}
        d="M-101-144L-96-156Q-37-158 0-127Q37-158 96-156L101-144Q42-144 0-117Q-42-144-101-144Z"
      />
      <path d="M0-117V-24M-10-120L-9-29" />
      <path stroke={paper} strokeWidth="7" d="M26-96L83-110M28-79L64-88" />
      <path fill="#ff795a" d="M-74-142L-68-100L-57-111L-45-99L-51-137Z" />
    </g>
  );
}

function Letter() {
  return (
    <g transform="translate(-21 -83) rotate(10) scale(.89)">
      <rect x="-76" y="-46" width="152" height="92" rx="10" fill={paper} />
      <path d="M-72 40L-19-5M72 40L19-5M-72-40L0 10L72-40" />
      <path fill="#ff745d" d="M0 24C-54-8-16-32 0-12C16-32 54-8 0 24Z" />
    </g>
  );
}

function Folder() {
  return (
    <g transform="translate(0 -8) scale(.88)">
      <path
        fill="#e59332"
        d="M-94-37L-105-134Q-106-146-94-146H-38L-19-126H91Q104-126 102-112L93-37Z"
      />
      <g transform="translate(19 21) rotate(5)">
        <path fill={paper} d="M-64-100V-170H31L62-141V-100Z" />
        <path d="M31-170V-141H62M-39-143H4M-39-124H28" />
      </g>
      <path
        fill={wood}
        d="M-85-29Q-95-29-96-40L-107-103Q-108-112-98-112H98Q109-112 107-103L96-40Q95-29 85-29Z"
      />
      <path fill={paper} d="M-10-96H10V-75H27L0-48L-27-75H-10Z" />
    </g>
  );
}

// Keep the homepage's three-quarter silhouette, with the fringe and
// features lowered together as he looks down at the open pages.
function ReadingHead() {
  return (
    <g>
      <path
        fill={hair}
        d="M-78 66Q-101 55-103 23L-110 35Q-118 14-106-17L-118-1Q-113-33-90-52L-101-47Q-82-79-42-90L-53-93Q-14-104 30-96Q68-92 91-64L81-69Q108-54 115-23L106-31Q117-9 108 15L105 6Q103 34 81 51L14 90Q-41 95-78 66Z"
      />
      <path
        fill={ink}
        strokeWidth="3.4"
        d="M-30-91Q-20-117 9-115Q-14-109-26-90M-31-91Q-44-111-65-99Q-45-102-34-89"
      />
      <path
        fill={skin}
        d="M-70 57C-59 93-19 111 11 111Q70 111 88 60Q105 8 46-32L31-15L34-27Q17-4-9-1L-2-15Q-23 5-52 10L-46-2Q-64-1-68 32C-99 13-104 57-70 57Z"
      />
      <path d="M-88 41q6-8 14-2q-8 5-2 10M-92 26q-5-13 0-28m10 19q-3-10 3-21" strokeWidth="4.5" />
      <path
        fill={ink}
        strokeWidth="3.5"
        d="M-36 21Q-22 8 1 13L0 20Q-20 16-36 25ZM35 13Q54 8 68 23L67 27Q52 17 35 20Z"
      />
      <g fill={ink} stroke="none">
        <ellipse cx="-22" cy="50" rx="6.7" ry="10" />
        <ellipse cx="46" cy="50" rx="6.3" ry="10" />
      </g>
      <path d="M25 46q3 9 7 14q2 5-7 6M-8 83Q10 86 32 76m-3-2 5 5" strokeWidth="5" />
    </g>
  );
}

function Face({ scene }: { scene: Scene }) {
  return (
    <g strokeWidth="6">
      <path fill={skin} d="M-21-202L-22-148Q0-126 22-148L21-202Z" />
      {scene === 'articles' && (
        <g transform="translate(3 -276) scale(-1 1) rotate(6)">
          <ReadingHead />
        </g>
      )}
      {scene === 'links' && (
        <g transform="translate(-4 -271) rotate(-5)">
          <Front smile />
        </g>
      )}
      {scene === 'repo' && (
        <g transform="translate(0 -273)">
          <Front />
        </g>
      )}
    </g>
  );
}

export default function Cameo({ scene }: { scene: Scene }) {
  const waving = scene === 'links';
  return (
    <svg
      className="kian-cameo"
      aria-hidden="true"
      viewBox="-250 -400 500 500"
      stroke={ink}
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <Paper />
      <Legs />
      <path d="M-67-122L-83-76M67-122L83-76" strokeWidth="42" />
      <path d="M-67-122L-83-76M67-122L83-76" strokeWidth="29" stroke={skin} />
      <FrontShirt neck={neck} hip={hip} left={left} right={right} />
      <Face scene={scene} />
      {scene === 'articles' && <Book />}
      {scene === 'repo' && <Folder />}
      {waving && (
        <>
          <Letter />
          <g transform="translate(83 -76) rotate(-13)">
            <path d="M0 0L37-43" strokeWidth="42" />
            <path d="M0 0L37-43" stroke={skin} strokeWidth="29" />
            <g transform="translate(37 -43) rotate(24) scale(.7)">
              <Palm />
            </g>
          </g>
        </>
      )}
      {(waving ? [-1] : [-1, 1]).map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <g transform="translate(0 -10) scale(.86)">
            <path
              fill={skin}
              d="M112-59Q129-94 100-101Q79-106 76-85Q73-63 96-61M78-88L92-85M79-77L91-75"
            />
          </g>
        </g>
      ))}
    </svg>
  );
}
