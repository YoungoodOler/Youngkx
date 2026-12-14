const paths = {
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0',
  moon: 'M20.7 13.3A9 9 0 1 1 10.7 3.3a7.3 7.3 0 0 0 10 10Z',
  search: 'M17.4 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15.6 15.6l5.6 5.6',
  left: 'M20 12H4m7-7-7 7 7 7',
  right: 'M4 12h16m-7-7 7 7-7 7',
  upRight: 'M5 19 19 5M6 5h13v13',
  down: 'M12 3v18m-7-7 7 7 7-7',
  close: 'M5 5l14 14m0-14L5 19',
  menu: 'M3 8h18M3 16h18',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  home: 'M3 10 12 3 21 10v10h-6v-7H9v7H3Z',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  check: 'm4 12 5 5L20 6',
  up: 'M12 21V3m-7 7 7-7 7 7',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z',
};

export default function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
