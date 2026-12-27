import { useTilt } from '../lib/useTilt.js';

export default function GlassCard({ children, className = '', tilt = 0, as: Tag = 'div', ...rest }) {
  const ref = useTilt(tilt);
  return (
    <Tag
      ref={tilt ? ref : undefined}
      className={`card ${tilt ? 'tilt' : ''} ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
