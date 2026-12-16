export default function Controls({
  index,
  count,
  change,
}: {
  index: number;
  count: number;
  change: (index: number, step: number) => void;
}) {
  return (
    <div className="gallery-controls">
      <span aria-live="polite">
        {String(index + 1).padStart(2, '0')} <span>/ {String(count).padStart(2, '0')}</span>
      </span>
      {[-1, 1].map((step) => (
        <button
          key={step}
          aria-label={step === 1 ? '下一件作品' : '上一件作品'}
          onClick={() => change((index + step + count) % count, step)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
            style={{ transform: step === 1 ? '' : 'rotate(180deg)' }}
          >
            <path d="M3 12h17m-7-7 7 7-7 7" />
          </svg>
        </button>
      ))}
    </div>
  );
}
