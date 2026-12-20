import { ComponentProps } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Category } from '../data';

export type IonName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color }: { name: string; size?: number; color: string }) {
  return <Ionicons name={name as IonName} size={size} color={color} />;
}

/** A category's icon on a soft tinted tile in the category colour. */
export function CategoryIcon({ category, size = 42 }: { category: Category; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: category.color + '1F', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={category.ion as IonName} size={size * 0.5} color={category.color} />
    </View>
  );
}

/** A plain icon on a tinted tile. */
export function IconTile({ name, color, bg, size = 36 }: { name: string; color: string; bg: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name as IonName} size={size * 0.52} color={color} />
    </View>
  );
}
