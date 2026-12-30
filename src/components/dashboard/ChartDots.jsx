export function JobDot({ cx, cy, payload }) {
  if (
    payload?.ctc == null ||
    payload?._break ||
    !Number.isFinite(cx) ||
    !Number.isFinite(cy)
  ) {
    return null;
  }

  const color = payload.color || '#38bdf8';

  if (payload.isCurrent) {
    return (
      <g>
        <circle className="pulse-ring" cx={cx} cy={cy} r={9} fill={color} />
        <circle cx={cx} cy={cy} r={8} fill={color} opacity={0.22} />
        <circle
          cx={cx}
          cy={cy}
          r={5}
          fill={color}
          stroke="#ffffff"
          strokeWidth={2}
        />
      </g>
    );
  }

  if (payload.kind === 'exit') {
    return (
      <g>
        <circle cx={cx} cy={cy} r={8} fill={color} opacity={0.18} />
        <circle
          cx={cx}
          cy={cy}
          r={4.5}
          fill="#12151b"
          stroke={color}
          strokeWidth={2.2}
        />
      </g>
    );
  }

  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill={color} opacity={0.18} />
      <circle
        cx={cx}
        cy={cy}
        r={4.5}
        fill={color}
        stroke="#12151b"
        strokeWidth={2}
      />
    </g>
  );
}

export function ActiveJobDot({ cx, cy, payload }) {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || payload?.ctc == null) {
    return null;
  }
  const color = payload.color || '#38bdf8';
  return (
    <g>
      <circle cx={cx} cy={cy} r={12} fill={color} opacity={0.22} />
      <circle
        cx={cx}
        cy={cy}
        r={6}
        fill={color}
        stroke="#ffffff"
        strokeWidth={2}
      />
    </g>
  );
}