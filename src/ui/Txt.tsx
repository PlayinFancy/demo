import { Text, TextProps, TextStyle } from 'react-native';
import { color, font, size } from './theme';

type Variant = 'hero' | 'h1' | 'h2' | 'lead' | 'body' | 'bodyStrong' | 'small' | 'micro' | 'num';

const styles: Record<Variant, TextStyle> = {
  hero: { fontFamily: font.displayHeavy, fontSize: size.hero, lineHeight: size.hero * 1.0, letterSpacing: -2.5, color: color.ink },
  h1: { fontFamily: font.display, fontSize: size.h1, lineHeight: 36, letterSpacing: -0.6, color: color.ink },
  h2: { fontFamily: font.display, fontSize: size.h2, lineHeight: 28, letterSpacing: -0.3, color: color.ink },
  lead: { fontFamily: font.body, fontSize: size.lead, lineHeight: 26, color: color.ink },
  body: { fontFamily: font.body, fontSize: size.body, lineHeight: 23, color: color.ink },
  bodyStrong: { fontFamily: font.bodySemi, fontSize: size.body, lineHeight: 23, color: color.ink },
  small: { fontFamily: font.body, fontSize: size.small, lineHeight: 18, color: color.ink2 },
  micro: { fontFamily: font.bodyMedium, fontSize: size.micro, lineHeight: 16, color: color.ink3 },
  num: { fontFamily: font.display, fontSize: size.h2, lineHeight: 28, color: color.ink, fontVariant: ['tabular-nums'] },
};

export function Txt({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  return <Text {...rest} style={[styles[v], style]} />;
}
