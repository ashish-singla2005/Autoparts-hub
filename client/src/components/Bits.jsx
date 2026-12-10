import { ICONS } from '../icons';
import { useCountUp } from '../hooks';

export const Svg = ({ html, className }) => <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
export { ICONS };

export function Stat({ to, suffix = '', label }) {
  const [ref, v] = useCountUp(to);
  return <div className="stat"><strong ref={ref}>{v.toLocaleString('en-IN')}{suffix}</strong><span>{label}</span></div>;
}

export function Stars({ value = 0, size = 16, onPick }) {
  return (
    <span className="stars" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24" className={n <= Math.round(value) ? 'on' : ''} onClick={onPick ? () => onPick(n) : undefined} style={onPick ? { cursor: 'pointer' } : null}>
          <path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18l-6.5 4 1.7-7.4-5.7-5 7.5-.7z" />
        </svg>
      ))}
    </span>
  );
}

export const Empty = ({ title, hint, children }) => (
  <div className="empty"><h3>{title}</h3>{hint && <p>{hint}</p>}{children}</div>
);
