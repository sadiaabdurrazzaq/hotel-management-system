/* ============================================================
   src/components/RoomImage.jsx

   Picture for a room type.

   If a photo is listed in src/config/roomImages.js it is used.
   Otherwise — or if that file fails to load — an original SVG
   illustration is drawn instead, so no screen is ever left with a
   broken image or an empty grey box.

   The illustrations are plain shapes in the app's own palette, so
   they restyle with the rest of the site.
   ============================================================ */

import { useState } from 'react';
import { illustrationFor, photoFor } from '../config/roomImages';

/* ---------- Palette shared by every illustration ---------- */
const C = {
  wall: '#e7f4f6',
  floor: '#cfe4e9',
  skirting: '#bcd9df',
  ink: '#0f3f56',
  teal: '#2e8b9c',
  mint: '#9fd5dc',
  white: '#ffffff',
  warm: '#e9c87c'
};

/* A window, used by every room */
function Window({ x = 36, y = 34, w = 92, h = 72 }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="8" fill={C.white} stroke={C.ink} strokeWidth="3" />
      <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={C.ink} strokeWidth="3" />
      <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={C.ink} strokeWidth="3" />
      <rect x={x + 6} y={y + 6} width={w / 2 - 9} height={h / 2 - 9} rx="3" fill={C.mint} opacity="0.5" />
    </g>
  );
}

/* A bed: headboard, pillows, mattress, blanket, legs */
function Bed({ x = 170, y = 72, w = 180, pillows = 2 }) {
  const mattressY = y + 56;
  const h = 46;

  return (
    <g>
      <rect x={x + 6} y={y} width={w - 12} height={60} rx="10" fill={C.ink} />
      <rect x={x} y={mattressY} width={w} height={h} rx="8" fill={C.white} stroke={C.ink} strokeWidth="3" />
      <rect x={x} y={mattressY + 22} width={w} height={h - 22} rx="8" fill={C.teal} />
      <rect x={x} y={mattressY + 20} width={w} height="7" rx="3" fill={C.mint} />

      {pillows === 2 ? (
        <>
          <rect x={x + 14} y={mattressY - 18} width={w / 2 - 22} height="26" rx="10" fill={C.white} stroke={C.ink} strokeWidth="3" />
          <rect x={x + w / 2 + 8} y={mattressY - 18} width={w / 2 - 22} height="26" rx="10" fill={C.white} stroke={C.ink} strokeWidth="3" />
        </>
      ) : (
        <rect x={x + w / 2 - 32} y={mattressY - 18} width="64" height="26" rx="10" fill={C.white} stroke={C.ink} strokeWidth="3" />
      )}

      <rect x={x + 4} y={mattressY + h} width="9" height="14" rx="3" fill={C.ink} />
      <rect x={x + w - 13} y={mattressY + h} width="9" height="14" rx="3" fill={C.ink} />
    </g>
  );
}

/* Bedside table with a lamp */
function Nightstand({ x = 128, y = 128 }) {
  return (
    <g>
      <rect x={x} y={y + 26} width="38" height="32" rx="5" fill={C.ink} />
      <rect x={x + 6} y={y + 36} width="26" height="5" rx="2" fill={C.mint} />
      <rect x={x + 17} y={y + 14} width="4" height="14" fill={C.ink} />
      <path d={`M ${x + 6} ${y + 14} L ${x + 13} ${y} L ${x + 25} ${y} L ${x + 32} ${y + 14} Z`} fill={C.warm} />
    </g>
  );
}

/* Potted plant */
function Plant({ x = 342, y = 118 }) {
  return (
    <g>
      <path d={`M ${x + 16} ${y + 44} C ${x - 4} ${y + 24}, ${x + 2} ${y + 4}, ${x + 16} ${y}`} stroke={C.teal} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d={`M ${x + 16} ${y + 44} C ${x + 36} ${y + 26}, ${x + 32} ${y + 8}, ${x + 20} ${y + 4}`} stroke={C.mint} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d={`M ${x + 2} ${y + 44} L ${x + 30} ${y + 44} L ${x + 26} ${y + 68} L ${x + 6} ${y + 68} Z`} fill={C.ink} />
    </g>
  );
}

/* Framed wall art */
function WallArt({ x = 212, y = 20 }) {
  return (
    <g>
      <rect x={x} y={y} width="54" height="40" rx="4" fill={C.white} stroke={C.ink} strokeWidth="3" />
      <path d={`M ${x + 6} ${y + 34} L ${x + 20} ${y + 16} L ${x + 30} ${y + 27} L ${x + 38} ${y + 18} L ${x + 48} ${y + 34} Z`} fill={C.mint} />
    </g>
  );
}

/* Two-seat sofa */
function Sofa({ x = 40, y = 140 }) {
  return (
    <g>
      <rect x={x} y={y} width="96" height="30" rx="10" fill={C.ink} />
      <rect x={x + 4} y={y + 24} width="88" height="24" rx="8" fill={C.teal} />
      <rect x={x - 4} y={y + 18} width="16" height="32" rx="7" fill={C.ink} />
      <rect x={x + 84} y={y + 18} width="16" height="32" rx="7" fill={C.ink} />
      <rect x={x + 8} y={y + 48} width="8" height="10" rx="3" fill={C.ink} />
      <rect x={x + 80} y={y + 48} width="8" height="10" rx="3" fill={C.ink} />
    </g>
  );
}

/* Floor lamp */
function FloorLamp({ x = 356, y = 92 }) {
  return (
    <g>
      <rect x={x + 10} y={y + 18} width="4" height="70" fill={C.ink} />
      <rect x={x} y={y + 86} width="24" height="7" rx="3" fill={C.ink} />
      <path d={`M ${x} ${y + 18} L ${x + 6} ${y} L ${x + 18} ${y} L ${x + 24} ${y + 18} Z`} fill={C.warm} />
    </g>
  );
}

/* ---------- The four room illustrations ---------- */
function Illustration({ kind }) {
  return (
    <svg
      viewBox="0 0 400 250"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-hidden="true"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      {/* room shell: one flat wall, a skirting line, then the floor */}
      <rect width="400" height="250" fill={C.wall} />
      <rect y="190" width="400" height="60" fill={C.floor} />
      <rect y="184" width="400" height="7" fill={C.skirting} />

      {kind === 'standard' ? (
        <>
          <Window />
          <Nightstand x={132} y={126} />
          <Bed x={182} y={70} w={168} pillows={1} />
        </>
      ) : null}

      {kind === 'deluxe' ? (
        <>
          <Window x={26} y={32} w={84} h={66} />
          <WallArt x={206} y={18} />
          <Nightstand x={122} y={122} />
          <Bed x={170} y={66} w={168} pillows={2} />
          <Plant x={348} y={116} />
        </>
      ) : null}

      {kind === 'suite' ? (
        <>
          <Window x={150} y={26} w={96} h={68} />
          <Sofa x={30} y={136} />
          <Bed x={214} y={74} w={142} pillows={2} />
          <FloorLamp x={120} y={104} />
        </>
      ) : null}

      {kind === 'family' ? (
        <>
          <Window x={168} y={28} w={78} h={60} />
          <Bed x={22} y={84} w={148} pillows={1} />
          <Bed x={238} y={84} w={148} pillows={1} />
          <Nightstand x={190} y={132} />
        </>
      ) : null}
    </svg>
  );
}

/* ============================================================
   The component used by the pages
   ============================================================ */
export default function RoomImage({ typeName, className = 'room-media', alt }) {
  const [photoFailed, setPhotoFailed] = useState(false);

  const photo = photoFor(typeName);
  const showPhoto = photo && !photoFailed;

  return (
    <div className={className}>
      {showPhoto ? (
        <img
          src={photo}
          alt={alt || (typeName ? typeName + ' room' : 'Hotel room')}
          loading="lazy"
          onError={() => setPhotoFailed(true)}
        />
      ) : (
        <Illustration kind={illustrationFor(typeName)} />
      )}
    </div>
  );
}
