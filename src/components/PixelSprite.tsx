import React, { useEffect, useState } from 'react';
import { AvatarConfig } from '../types/game';

export type SpriteAnimState = 'idle' | 'walk' | 'interact';
export type SpriteDirection = 'down' | 'left' | 'right' | 'up';

interface PixelSpriteProps {
  avatar: AvatarConfig;
  npcId?: string;
  size?: number;
  anim?: SpriteAnimState;
  direction?: SpriteDirection;
  className?: string;
}

/**
 * Compute subtle darker shadow and lighter highlight hex tones from a base hex color
 * so every sprite has true 16-bit 2-tone shading instead of flat Atari blocks.
 */
function shiftColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const clamp = (n: number) => Math.max(0, Math.min(255, n));
  const r = clamp(((num >> 16) & 0xff) + amount);
  const g = clamp(((num >> 8) & 0xff) + amount);
  const b = clamp((num & 0xff) + amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({
  avatar,
  npcId,
  size = 48,
  anim = 'idle',
  direction = 'down',
  className = '',
}) => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const intervalMs = anim === 'walk' ? 150 : anim === 'interact' ? 230 : 480;
    const id = window.setInterval(() => {
      setFrame((f) => (f + 1) % 8);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [anim]);

  const flipX = direction === 'left';
  const facingBack = direction === 'up';
  const blink = anim === 'idle' && frame === 6;

  const bobY =
    anim === 'idle'
      ? frame % 4 >= 2
        ? 1
        : 0
      : anim === 'walk'
      ? frame % 2 === 0
        ? -1
        : 0
      : frame % 2 === 0
      ? -1
      : 0;

  const walkStep = frame % 4;
  const leftLegY =
    anim === 'walk' ? (walkStep === 1 ? -1 : walkStep === 3 ? 1 : 0) : 0;
  const rightLegY =
    anim === 'walk' ? (walkStep === 3 ? -1 : walkStep === 1 ? 1 : 0) : 0;
  const armWave =
    anim === 'interact'
      ? frame % 2 === 0
        ? -3
        : -2
      : anim === 'walk'
      ? walkStep === 1
        ? 1
        : walkStep === 3
        ? -1
        : 0
      : 0;

  const skinDark = shiftColor(avatar.skinTone, -26);
  const hairDark = shiftColor(avatar.hairColor, -24);
  const hairLight = shiftColor(avatar.hairColor, 26);
  const outfitDark = shiftColor(avatar.outfitColor, -28);
  const outfitLight = shiftColor(avatar.outfitColor, 22);

  // Distinct 24x28 NPC gear & signature silhouettes
  const renderNpcAccessory = () => {
    switch (npcId) {
      case 'marco_bellini':
        return (
          <>
            {/* Brass goggles resting on forehead */}
            <rect x="7" y="5" width="4" height="2" fill="#0B0A16" />
            <rect x="13" y="5" width="4" height="2" fill="#0B0A16" />
            <rect x="8" y="5" width="2" height="2" fill="#FF9B42" />
            <rect x="14" y="5" width="2" height="2" fill="#FF9B42" />
            <rect x="11" y="5" width="2" height="1" fill="#8B5A2B" />
            {/* Leather workshop apron */}
            <rect x="8" y="14" width="8" height="7" fill="#7C4D25" />
            <rect x="8" y="14" width="8" height="1" fill="#A66B38" />
            <rect x="10" y="17" width="4" height="2" fill="#593518" />
          </>
        );
      case 'clara_lindqvist':
        return (
          <>
            {/* Cream café apron + espresso cup badge */}
            <rect x="8" y="15" width="8" height="6" fill="#FFF2D8" />
            <rect x="8" y="15" width="8" height="1" fill="#E6D2AE" />
            <rect x="10" y="17" width="4" height="2" fill="#C8B8FF" />
          </>
        );
      case 'elena_vance':
        return (
          <>
            {/* Satchel strap & cyan archive ledger */}
            <rect x="8" y="13" width="1" height="6" fill="#FF9B42" />
            <rect x="9" y="15" width="1" height="4" fill="#FF9B42" />
            <rect x="16" y="15" width="4" height="5" fill="#0B0A16" />
            <rect x="17" y="16" width="2" height="3" fill="#51DDF2" />
          </>
        );
      case 'tomasz_kowalski':
        return (
          <>
            {/* Cyan studio headphones */}
            <rect x="6" y="3" width="12" height="1" fill="#51DDF2" />
            <rect x="5" y="4" width="2" height="5" fill="#0B0A16" />
            <rect x="5" y="5" width="2" height="3" fill="#51DDF2" />
            <rect x="17" y="4" width="2" height="5" fill="#0B0A16" />
            <rect x="17" y="5" width="2" height="3" fill="#51DDF2" />
          </>
        );
      case 'nadia_okafor':
        return (
          <>
            {/* Coral beret & lime architectural drafting tube */}
            <rect x="6" y="2" width="11" height="3" fill="#0B0A16" />
            <rect x="7" y="2" width="9" height="2" fill="#FF665E" />
            <rect x="16" y="11" width="3" height="9" fill="#0B0A16" />
            <rect x="17" y="12" width="1" height="7" fill="#D7FF43" />
          </>
        );
      case 'arthur_sterling':
        return (
          <>
            {/* Crisp silver lapel & gold pocket chain */}
            <rect x="9" y="13" width="6" height="3" fill="#FFF2D8" />
            <rect x="11" y="14" width="2" height="4" fill="#C8B8FF" />
            <rect x="12" y="16" width="3" height="1" fill="#FF9B42" />
          </>
        );
      case 'julian_brooks':
        return (
          <>
            {/* Crisp cobalt tie & badge */}
            <rect x="11" y="13" width="2" height="6" fill="#3155F5" />
            <rect x="11" y="13" width="2" height="1" fill="#51DDF2" />
            <rect x="14" y="15" width="2" height="2" fill="#FFF2D8" />
          </>
        );
      case 'meiling_zhou':
        return (
          <>
            {/* Coral market vest & clipboard */}
            <rect x="7" y="13" width="3" height="7" fill="#FF665E" />
            <rect x="14" y="13" width="3" height="7" fill="#FF665E" />
            <rect x="16" y="15" width="4" height="5" fill="#0B0A16" />
            <rect x="17" y="16" width="2" height="3" fill="#FFF2D8" />
          </>
        );
      case 'samir_haddad':
        return (
          <>
            {/* High-vis lime stripe + cap */}
            <rect x="7" y="3" width="10" height="2" fill="#3155F5" />
            <rect x="14" y="4" width="4" height="1" fill="#17152A" />
            <rect x="7" y="16" width="10" height="2" fill="#D7FF43" />
          </>
        );
      case 'rosa_delgado':
        return (
          <>
            {/* Coral scarf & folio */}
            <rect x="8" y="12" width="8" height="3" fill="#FF665E" />
            <rect x="10" y="14" width="3" height="3" fill="#FF665E" />
            <rect x="5" y="15" width="3" height="5" fill="#C8B8FF" />
          </>
        );
      case 'priya_nair':
        return (
          <>
            {/* Data stylus badge */}
            <rect x="9" y="13" width="6" height="2" fill="#51DDF2" />
            <rect x="15" y="15" width="2" height="3" fill="#D7FF43" />
          </>
        );
      case 'devon_mercer':
        return (
          <>
            {/* Cyan lapel pin */}
            <rect x="9" y="14" width="2" height="2" fill="#D7FF43" />
            <rect x="11" y="13" width="2" height="5" fill="#51DDF2" />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 28"
      shapeRendering="crispEdges"
      className={`pixelated select-none ${className}`}
      style={{ transform: flipX ? 'scaleX(-1)' : undefined }}
      aria-hidden="true"
    >
      {/* Crisp elliptical ground shadow */}
      <rect x="6" y="25" width="12" height="2" fill="#0B0A16" opacity="0.55" />
      <rect x="5" y="25" width="1" height="1" fill="#0B0A16" opacity="0.35" />
      <rect x="18" y="25" width="1" height="1" fill="#0B0A16" opacity="0.35" />

      <g transform={`translate(0, ${bobY})`}>
        {/* Back Hair Layers (behind head silhouette) */}
        {(avatar.hairStyle === 'wavy' || avatar.hairStyle === 'bob') && (
          <>
            <rect
              x="5"
              y="4"
              width="14"
              height={avatar.hairStyle === 'wavy' ? 11 : 9}
              fill="#0B0A16"
            />
            <rect
              x="6"
              y="5"
              width="12"
              height={avatar.hairStyle === 'wavy' ? 9 : 7}
              fill={hairDark}
            />
          </>
        )}
        {avatar.hairStyle === 'curls' && (
          <>
            <rect x="4" y="3" width="16" height="8" fill="#0B0A16" />
            <rect x="6" y="1" width="12" height="3" fill="#0B0A16" />
            <rect x="5" y="4" width="14" height="6" fill={avatar.hairColor} />
            <rect x="7" y="2" width="10" height="3" fill={hairLight} />
          </>
        )}
        {avatar.hairStyle === 'tied' && (
          <>
            <rect x="9" y="0" width="6" height="4" fill="#0B0A16" />
            <rect x="10" y="1" width="4" height="2" fill={avatar.hairColor} />
            <rect x="10" y="1" width="2" height="1" fill={hairLight} />
          </>
        )}

        {/* Head Dark Outline Silhouette */}
        <rect x="6" y="3" width="12" height="10" fill="#0B0A16" />
        <rect x="7" y="2" width="10" height="1" fill="#0B0A16" />

        {/* Face Base + Chin Shading */}
        <rect x="7" y="4" width="10" height="8" fill={avatar.skinTone} />
        <rect x="7" y="11" width="10" height="1" fill={skinDark} />
        {/* Ears */}
        <rect x="6" y="8" width="1" height="2" fill={skinDark} />
        <rect x="17" y="8" width="1" height="2" fill={skinDark} />

        {/* Hair Crown, Highlights & Side Locks */}
        <rect x="7" y="3" width="10" height="3" fill={avatar.hairColor} />
        <rect x="8" y="3" width="6" height="1" fill={hairLight} />
        {avatar.hairStyle !== 'buzz' && (
          <>
            <rect x="6" y="5" width="2" height="3" fill={avatar.hairColor} />
            <rect x="16" y="5" width="2" height="3" fill={avatar.hairColor} />
            <rect x="8" y="5" width="2" height="1" fill={hairDark} />
          </>
        )}

        {/* Face Expression (hidden if facing up) */}
        {!facingBack && (
          <>
            {/* Subtle brow / hair shadow */}
            <rect x="8" y="7" width="2" height="1" fill={skinDark} />
            <rect x="14" y="7" width="2" height="1" fill={skinDark} />

            {/* Expressive Eyes with highlight or blink */}
            {blink ? (
              <>
                <rect x="8" y="9" width="2" height="1" fill="#17152A" />
                <rect x="14" y="9" width="2" height="1" fill="#17152A" />
              </>
            ) : (
              <>
                <rect x="8" y="8" width="2" height="2" fill="#17152A" />
                <rect x="14" y="8" width="2" height="2" fill="#17152A" />
                <rect x="8" y="8" width="1" height="1" fill="#FFF2D8" />
                <rect x="14" y="8" width="1" height="1" fill="#FFF2D8" />
              </>
            )}

            {/* Subtle cheek warmth */}
            <rect x="7" y="10" width="2" height="1" fill="#FF665E" opacity="0.28" />
            <rect x="15" y="10" width="2" height="1" fill="#FF665E" opacity="0.28" />

            {/* Glasses */}
            {avatar.glasses && (
              <>
                <rect x="7" y="8" width="4" height="2" fill="#51DDF2" opacity="0.45" />
                <rect x="13" y="8" width="4" height="2" fill="#51DDF2" opacity="0.45" />
                <rect x="7" y="7" width="4" height="1" fill="#FFF2D8" opacity="0.7" />
                <rect x="13" y="7" width="4" height="1" fill="#FFF2D8" opacity="0.7" />
                <rect x="11" y="8" width="2" height="1" fill="#0B0A16" />
              </>
            )}
          </>
        )}

        {/* Torso / Jacket Outline */}
        <rect x="6" y="12" width="12" height="9" fill="#0B0A16" />
        {/* Jacket Main + Shadow Side + Rim Light */}
        <rect x="7" y="13" width="10" height="7" fill={avatar.outfitColor} />
        <rect x="7" y="13" width="2" height="7" fill={outfitLight} />
        <rect x="15" y="13" width="2" height="7" fill={outfitDark} />
        <rect x="7" y="19" width="10" height="1" fill={outfitDark} />

        {/* Collar / Scarf / Hoodie Accent */}
        {avatar.scarfOrCollar === 'scarf' && (
          <>
            <rect x="8" y="12" width="8" height="3" fill="#FF9B42" />
            <rect x="12" y="14" width="3" height="3" fill="#FF9B42" />
            <rect x="8" y="12" width="8" height="1" fill="#FFD08A" />
          </>
        )}
        {avatar.scarfOrCollar === 'collar' && (
          <>
            <rect x="9" y="13" width="6" height="2" fill="#FFF2D8" />
            <rect x="11" y="14" width="2" height="3" fill={outfitDark} />
          </>
        )}
        {avatar.scarfOrCollar === 'hoodie' && (
          <>
            <rect x="8" y="12" width="8" height="2" fill="#51DDF2" />
            <rect x="10" y="14" width="1" height="3" fill="#FFF2D8" />
            <rect x="13" y="14" width="1" height="3" fill="#FFF2D8" />
          </>
        )}

        {/* Left Arm */}
        <g transform={`translate(0, ${armWave})`}>
          <rect x="3" y="13" width="4" height="7" fill="#0B0A16" />
          <rect x="4" y="14" width="2" height="4" fill={outfitLight} />
          <rect x="4" y="18" width="2" height="2" fill={avatar.skinTone} />
        </g>

        {/* Right Arm */}
        <g transform={`translate(0, ${anim === 'walk' ? -armWave : armWave})`}>
          <rect x="17" y="13" width="4" height="7" fill="#0B0A16" />
          <rect x="18" y="14" width="2" height="4" fill={outfitDark} />
          <rect x="18" y="18" width="2" height="2" fill={avatar.skinTone} />
        </g>

        {/* Signature NPC Gear & Props */}
        {renderNpcAccessory()}

        {/* Legs & Boots */}
        <g transform={`translate(0, ${leftLegY})`}>
          <rect x="7" y="20" width="5" height="6" fill="#0B0A16" />
          <rect x="8" y="20" width="3" height="4" fill="#272D4F" />
          <rect x="8" y="24" width="3" height="1" fill="#38204F" />
        </g>
        <g transform={`translate(0, ${rightLegY})`}>
          <rect x="12" y="20" width="5" height="6" fill="#0B0A16" />
          <rect x="13" y="20" width="3" height="4" fill="#1D223D" />
          <rect x="13" y="24" width="3" height="1" fill="#38204F" />
        </g>
      </g>
    </svg>
  );
};
