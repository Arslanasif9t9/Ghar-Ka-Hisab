import { Text, TextProps } from 'react-native';
import { C, F } from '@/theme/tokens';

type TxtProps = TextProps & {
  size?: number;
  color?: string;
  weight?: 'med' | 'reg' | 'bold';
};

// Urdu text (Nastaliq) — RTL, right-aligned
export function Ur({ size = 18, color = C.ink, weight = 'reg', style, ...p }: TxtProps) {
  const font = weight === 'bold' ? F.urduBold : weight === 'med' ? F.urduMed : F.urdu;
  return (
    <Text
      {...p}
      style={[
        { fontFamily: font, color, fontSize: size, writingDirection: 'rtl', textAlign: 'right', lineHeight: size * 1.9 },
        style,
      ]}
    />
  );
}

// Numbers — simple Western digits, clean system font, tabular
export function Num({ size = 18, color = C.ink, weight = 'reg', style, ...p }: TxtProps) {
  const fontWeight = weight === 'bold' ? '800' : weight === 'med' ? '600' : '600';
  return (
    <Text
      {...p}
      style={[{ color, fontSize: size, fontWeight, fontVariant: ['tabular-nums'] }, style]}
    />
  );
}
