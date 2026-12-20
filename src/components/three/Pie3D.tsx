import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import { colors, shade } from '../../theme';

type Slice = { value: number; color: string };

/**
 * Extruded 3D pie: slices on a tilted disc with visible thickness.
 * It spins into place when the data changes.
 */
export function Pie3D({ data, size = 220, tilt = 0.55, thickness = 18 }: { data: Slice[]; size?: number; tilt?: number; thickness?: number }) {
  const [spin, setSpin] = useState(1);
  useEffect(() => {
    let raf = 0;
    const start = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / 900);
      setSpin(1 - Math.pow(1 - t, 3));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [data.map((d) => d.value).join(',')]);

  const total = data.reduce((t, d) => t + d.value, 0) || 1;
  const rx = size / 2 - 4;
  const ry = rx * tilt;
  const cx = size / 2;
  const cy = ry + 4;
  const h = ry * 2 + thickness + 8;
  const offset = -Math.PI / 2 + (1 - spin) * Math.PI * 1.5;
  const pt = (a: number, dy = 0) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a) + dy] as const;

  let acc = 0;
  const slices = data.map((d) => {
    const a0 = offset + (acc / total) * Math.PI * 2 * spin;
    acc += d.value;
    const a1 = offset + (acc / total) * Math.PI * 2 * spin;
    return { ...d, a0, a1 };
  });

  const topPath = (a0: number, a1: number) => {
    const [x0, y0] = pt(a0);
    const [x1, y1] = pt(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${cx},${cy} L${x0},${y0} A${rx},${ry} 0 ${large} 1 ${x1},${y1} Z`;
  };

  // The visible outer wall is the front half of the ellipse (angles 0..PI, measured from +x).
  const wallPath = (a0: number, a1: number) => {
    const norm = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const parts: string[] = [];
    // split the slice into pieces that fall in [0, PI]
    let s = a0;
    while (s < a1 - 1e-6) {
      const ns = norm(s);
      const nextBoundary = s + (ns < Math.PI ? Math.PI - ns : Math.PI * 2 - ns);
      const e = Math.min(a1, nextBoundary);
      if (norm(s) < Math.PI - 1e-6) {
        const [x0, y0] = pt(s);
        const [x1, y1] = pt(e);
        const [x1b, y1b] = pt(e, thickness);
        const [x0b, y0b] = pt(s, thickness);
        parts.push(`M${x0},${y0} A${rx},${ry} 0 0 1 ${x1},${y1} L${x1b},${y1b} A${rx},${ry} 0 0 0 ${x0b},${y0b} Z`);
      }
      s = e;
    }
    return parts.join(' ');
  };

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={h}>
        {/* shadow */}
        <Ellipse cx={cx} cy={cy + thickness + 4} rx={rx * 0.96} ry={ry * 0.9} fill={colors.shadow} opacity={colors.shadowOpacity * 0.6} />
        {/* base wall in case of gaps */}
        <G>
          {slices.map((s, i) => (
            <Path key={`w${i}`} d={wallPath(s.a0, s.a1)} fill={shade(s.color, -0.38)} />
          ))}
        </G>
        <G>
          {slices.map((s, i) => (
            <Path key={`t${i}`} d={topPath(s.a0, s.a1)} fill={s.color} stroke={colors.card} strokeWidth={1.2} />
          ))}
        </G>
        {/* gloss */}
        <Ellipse cx={cx - rx * 0.25} cy={cy - ry * 0.35} rx={rx * 0.45} ry={ry * 0.3} fill="#fff" opacity={0.08} />
      </Svg>
    </View>
  );
}
