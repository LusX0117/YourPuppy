import { GlassLayer, type GlassOptics } from '@/components/liquid-glass/glass-layer';

const READABLE_OPTICS = {
  tintColor: 'hsl(33 100% 98%)',
  borderColor: 'hsl(30 55% 80%)',
  borderAlpha: 0.34,
  borderWidth: 1,
  outlineColor: '#ffffff',
  outlineAlpha: 0.5,
  outlineWidth: 1,
  saturation: 1.1,
  light: 0.4,
  reflection: 0.06,
  fresnel: 0.2,
  inner: 0.18,
  caustic: 0.06,
  rim: 0.5,
  shadow: 0.32,
  mirror: 0,
} satisfies GlassOptics;

interface ReadableGlassLayerProps {
  /** 变化时玻璃轻轻脉冲一次，用于选中、发送等关键交互。 */
  pulse?: unknown;
  tint?: number;
  blur?: number;
}

/**
 * 二级内容卡片的液态玻璃：高白色覆盖 + 低反射，
 * 保证卡片上的正文、账号、价格等信息始终清楚可读。
 * 宿主需要带 data-glass-host，并保持 relative + overflow-hidden。
 */
export default function ReadableGlassLayer({
  pulse,
  tint = 0.9,
  blur = 9,
}: ReadableGlassLayerProps) {
  return (
    <GlassLayer
      material="clear"
      tint={tint}
      blur={blur}
      pull={false}
      swell={false}
      pulse={pulse}
      optics={READABLE_OPTICS}
    />
  );
}
