export default function Sparkline({
  values,
  width = 96,
  height = 30,
  up,
}: {
  values: number[];
  width?: number;
  height?: number;
  up?: boolean;
}) {
  if (!values || values.length < 2) {
    return <svg className="spark" width={width} height={height} />;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pad = 2;
  const stepX = (width - pad * 2) / (values.length - 1);
  const pts = values.map((v, i) => {
    const x = pad + i * stepX;
    const y = pad + (1 - (v - min) / range) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const isUp = up ?? values[values.length - 1] >= values[0];
  const color = isUp ? "var(--up)" : "var(--down)";
  const gid = `sg-${isUp ? "u" : "d"}-${width}`;
  return (
    <svg className={`spark ${isUp ? "up" : "down"}`} width={width} height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`${pad},${height - pad} ${pts.join(" ")} ${width - pad},${height - pad}`} fill={`url(#${gid})`} />
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
