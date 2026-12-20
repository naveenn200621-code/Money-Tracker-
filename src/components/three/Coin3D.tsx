import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { themedStyles } from '../../theme';

/** A gold coin that spins and floats in 3D. Used for empty states and the welcome screen. */
export function Coin3D({ symbol, size = 96 }: { symbol: string; size?: number }) {
  const spin = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 3600, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }));
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [spin, float]);

  const rotateY = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const shadowScale = float.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] });
  const edge = Math.max(3, size * 0.06);

  return (
    <View style={{ alignItems: 'center', height: size + 30 }}>
      <Animated.View style={{ transform: [{ translateY }, { perspective: 600 }, { rotateY }] }}>
        {/* coin edge (thickness) */}
        <View style={[styles.face, { width: size, height: size, borderRadius: size / 2, backgroundColor: '#B7791F', position: 'absolute', left: edge, top: 0 }]} />
        <LinearGradient
          colors={['#FDE68A', '#F59E0B', '#B45309']}
          start={{ x: 0.1, y: 0.1 }}
          end={{ x: 0.9, y: 0.9 }}
          style={[styles.face, { width: size, height: size, borderRadius: size / 2 }]}
        >
          <View style={[styles.inner, { width: size * 0.78, height: size * 0.78, borderRadius: size }]}>
            <Text style={[styles.symbol, { fontSize: size * (symbol.length > 1 ? 0.24 : 0.42) }]}>{symbol}</Text>
          </View>
        </LinearGradient>
      </Animated.View>
      <Animated.View style={[styles.shadow, { width: size * 0.7, transform: [{ scaleX: shadowScale }] }]} />
    </View>
  );
}

const styles = themedStyles(() => ({
  face: { alignItems: 'center', justifyContent: 'center' },
  inner: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center' },
  symbol: { color: '#78350F', fontWeight: '900', textShadowColor: 'rgba(255,255,255,0.6)', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 1 },
  shadow: { height: 10, borderRadius: 10, backgroundColor: '#000', opacity: 0.4, marginTop: 14 },
}));
