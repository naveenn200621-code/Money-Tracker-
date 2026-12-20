import { ReactNode, useEffect, useRef } from 'react';
import { Animated, PanResponder, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { DeviceMotion } from 'expo-sensors';
import { gradients, radius, themedStyles } from '../../theme';

/**
 * A glossy card that tilts in 3D as you tilt the phone (or drag it with a finger),
 * with a moving light reflection and parallax on its contents.
 */
export function TiltCard({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const tx = useRef(new Animated.Value(0)).current; // -1..1 left/right
  const ty = useRef(new Animated.Value(0)).current; // -1..1 up/down
  const dragging = useRef(false);

  useEffect(() => {
    let sub: { remove: () => void } | null = null;
    DeviceMotion.isAvailableAsync().then((ok) => {
      if (!ok) return;
      DeviceMotion.setUpdateInterval(50);
      sub = DeviceMotion.addListener(({ rotation }) => {
        if (!rotation || dragging.current) return;
        const clamp = (v: number) => Math.max(-1, Math.min(1, v));
        Animated.spring(tx, { toValue: clamp(rotation.gamma / 0.6), useNativeDriver: true, speed: 8, bounciness: 0 }).start();
        Animated.spring(ty, { toValue: clamp((rotation.beta - 0.7) / 0.6), useNativeDriver: true, speed: 8, bounciness: 0 }).start();
      });
    }).catch(() => {});
    return () => sub?.remove();
  }, [tx, ty]);

  const size = useRef({ w: 1, h: 1 });
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      onPanResponderGrant: () => { dragging.current = true; },
      onPanResponderMove: (_, g) => {
        tx.setValue(Math.max(-1, Math.min(1, g.dx / (size.current.w / 2))));
        ty.setValue(Math.max(-1, Math.min(1, g.dy / (size.current.h / 2))));
      },
      onPanResponderRelease: () => {
        dragging.current = false;
        Animated.spring(tx, { toValue: 0, useNativeDriver: true, friction: 4 }).start();
        Animated.spring(ty, { toValue: 0, useNativeDriver: true, friction: 4 }).start();
      },
      onPanResponderTerminate: () => { dragging.current = false; },
    })
  ).current;

  const rotateY = tx.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] });
  const rotateX = ty.interpolate({ inputRange: [-1, 1], outputRange: ['12deg', '-12deg'] });
  const shineX = tx.interpolate({ inputRange: [-1, 1], outputRange: [-220, 220] });
  const parX = tx.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] });
  const parY = ty.interpolate({ inputRange: [-1, 1], outputRange: [-6, 6] });

  return (
    <View style={styles.wrap} onLayout={(e) => (size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Animated.View {...pan.panHandlers} style={[styles.card, style, { transform: [{ perspective: 900 }, { rotateX }, { rotateY }] }]}>
        <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* decorative orbs */}
        <View style={[styles.orb, { width: 180, height: 180, right: -50, top: -70, opacity: 0.22 }]} />
        <View style={[styles.orb, { width: 110, height: 110, left: -30, bottom: -50, opacity: 0.14 }]} />
        {/* moving light reflection */}
        <Animated.View pointerEvents="none" style={[styles.shine, { transform: [{ translateX: shineX }, { rotate: '20deg' }] }]}>
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View style={{ transform: [{ translateX: parX }, { translateY: parY }] }}>{children}</Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = themedStyles(() => ({
  wrap: { marginVertical: 6 },
  glow: { position: 'absolute', left: 24, right: 24, top: 20, bottom: -4, borderRadius: radius, backgroundColor: '#7C5CFF', opacity: 0.35 },
  card: { borderRadius: radius + 4, padding: 20, overflow: 'hidden', minHeight: 190, elevation: 12, shadowColor: '#3B1FA8', shadowOpacity: 0.35, shadowRadius: 20, shadowOffset: { width: 0, height: 12 } },
  orb: { position: 'absolute', borderRadius: 999, backgroundColor: '#FFFFFF' },
  shine: { position: 'absolute', top: -80, bottom: -80, width: 120, left: '35%' },
}));
