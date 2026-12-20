import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, G as SvgGroup, LinearGradient, Polygon, Stop, Text as SvgText } from 'react-native-svg';
import { colors } from '../../theme';

type Bar = { label: string; value: number; highlight?: boolean };

/** Isometric 3D bar chart: every bar has a lit front, a shaded side and a bright top. */
export function Bars3D({ data, height = 190, format }: { data: Bar[]; height?: number; format: (n: number) => string }) {
  const [w, setW] = useState(0);
  const [p, setP] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / 700);
      setP(1 - Math.pow(1 - t, 3));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    setP(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [data.map((d) => d.value).join(',')]);

  const max = Math.max(1, ...data.map((d) => d.value));
  const top = 22, bottom = 24, depth = 10;
  const chartH = height - top - bottom;
  const slot = w / Math.max(1, data.length);
  const bw = Math.min(34, slot * 0.5);

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      {w > 0 && (
        <Svg width={w} height={height}>
          <Defs>
            <LinearGradient id="hi" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#A78BFA" />
              <Stop offset="1" stopColor="#6D4BFF" />
            </LinearGradient>
            <LinearGradient id="lo" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.barLoTop} />
              <Stop offset="1" stopColor={colors.barLoBottom} />
            </LinearGradient>
          </Defs>
          {/* floor */}
          <Polygon
            points={`0,${top + chartH} ${depth},${top + chartH - depth} ${w},${top + chartH - depth} ${w - depth},${top + chartH}`}
            fill={colors.cardHi}
          />
          {data.map((d, i) => {
            const h = Math.max(3, (d.value / max) * (chartH - depth - 8) * p);
            const x = i * slot + (slot - bw - depth) / 2;
            const yBase = top + chartH;
            const yTop = yBase - h;
            const side = d.highlight ? '#4C2FD1' : colors.barLoSide;
            const lid = d.highlight ? '#C4B5FD' : colors.barLoLid;
            return (
              <SvgGroup key={i}>
                <Polygon points={`${x},${yTop} ${x + bw},${yTop} ${x + bw},${yBase} ${x},${yBase}`} fill={d.highlight ? 'url(#hi)' : 'url(#lo)'} />
                <Polygon points={`${x + bw},${yTop} ${x + bw + depth},${yTop - depth} ${x + bw + depth},${yBase - depth} ${x + bw},${yBase}`} fill={side} />
                <Polygon points={`${x},${yTop} ${x + depth},${yTop - depth} ${x + bw + depth},${yTop - depth} ${x + bw},${yTop}`} fill={lid} />
                {d.value > 0 && (
                  <SvgText x={x + (bw + depth) / 2} y={yTop - depth - 5} fill={d.highlight ? colors.text : colors.muted} fontSize="10" fontWeight="700" textAnchor="middle">
                    {format(d.value)}
                  </SvgText>
                )}
                <SvgText x={x + bw / 2} y={height - 6} fill={d.highlight ? colors.text : colors.muted} fontSize="11" fontWeight={d.highlight ? '700' : '500'} textAnchor="middle">
                  {d.label}
                </SvgText>
              </SvgGroup>
            );
          })}
        </Svg>
      )}
    </View>
  );
}
