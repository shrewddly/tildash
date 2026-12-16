export type MascotMood = 'happy' | 'thinking' | 'celebrate' | 'sad' | 'sleepy';

interface MascotProps {
  mood?: MascotMood;
  size?: number;
  className?: string;
  title?: string;
}

const INK = '#2B1B3D';

/** Четырёхлучевая искорка. */
function Sparkle({ x, y, r, fill, opacity = 1 }: { x: number; y: number; r: number; fill: string; opacity?: number }) {
  return (
    <path
      d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`}
      fill={fill}
      opacity={opacity}
    />
  );
}

function Face({ mood }: { mood: MascotMood }) {
  if (mood === 'celebrate') {
    return (
      <g>
        <path d="M76 108 Q84 97 92 108" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
        <path d="M108 108 Q116 97 124 108" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
        <path d="M87 120 Q100 140 113 120 Z" fill={INK} />
        <path d="M94 131 Q100 136 106 131 Q100 129 94 131 Z" fill="#FF8A8D" />
        <ellipse cx="74" cy="120" rx="9" ry="5" fill="#FFB3B5" opacity="0.85" />
        <ellipse cx="126" cy="120" rx="9" ry="5" fill="#FFB3B5" opacity="0.85" />
        <Sparkle x={34} y={42} r={11} fill="#FFC857" />
        <Sparkle x={168} y={36} r={8} fill="#FFC857" />
        <Sparkle x={24} y={118} r={6} fill="#1FA9A0" />
        <Sparkle x={178} y={108} r={7} fill="#F2545B" />
        <circle cx="150" cy="74" r="4" fill="#1FA9A0" />
        <circle cx="52" cy="92" r="3" fill="#FFC857" />
      </g>
    );
  }
  if (mood === 'sad') {
    return (
      <g>
        <circle cx="84" cy="108" r="6" fill={INK} />
        <circle cx="116" cy="108" r="6" fill={INK} />
        <circle cx="86" cy="106" r="2" fill="#fff" />
        <circle cx="118" cy="106" r="2" fill="#fff" />
        <path d="M75 96 L91 101" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <path d="M125 96 L109 101" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <path d="M90 129 Q100 121 110 129" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
        <path d="M121 117 C125 123 126 128 122 131 C118 133 114 129 116 125 C117 122 119 119 121 117 Z" fill="#7DD3FC" />
        <ellipse cx="74" cy="121" rx="8" ry="4.5" fill="#FFB3B5" opacity="0.5" />
        <ellipse cx="126" cy="121" rx="8" ry="4.5" fill="#FFB3B5" opacity="0.5" />
      </g>
    );
  }
  if (mood === 'sleepy') {
    return (
      <g>
        <path d="M76 108 Q84 114 92 108" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
        <path d="M108 108 Q116 114 124 108" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
        <ellipse cx="100" cy="125" rx="4.5" ry="5.5" fill={INK} />
        <ellipse cx="74" cy="120" rx="9" ry="5" fill="#FFB3B5" opacity="0.7" />
        <ellipse cx="126" cy="120" rx="9" ry="5" fill="#FFB3B5" opacity="0.7" />
        <text x="140" y="56" fontSize="26" fontWeight="800" fill="#6C4CE0" fontFamily="Rubik, sans-serif">z</text>
        <text x="154" y="40" fontSize="20" fontWeight="800" fill="#6C4CE0" fontFamily="Rubik, sans-serif">z</text>
        <text x="165" y="27" fontSize="15" fontWeight="800" fill="#6C4CE0" fontFamily="Rubik, sans-serif">z</text>
      </g>
    );
  }
  if (mood === 'thinking') {
    return (
      <g>
        <circle cx="87" cy="103" r="6" fill={INK} />
        <circle cx="119" cy="103" r="6" fill={INK} />
        <circle cx="89" cy="101" r="2" fill="#fff" />
        <circle cx="121" cy="101" r="2" fill="#fff" />
        <path d="M93 125 Q100 121 107 125" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
        <ellipse cx="74" cy="119" rx="9" ry="5" fill="#FFB3B5" opacity="0.7" />
        <ellipse cx="126" cy="119" rx="9" ry="5" fill="#FFB3B5" opacity="0.7" />
        <text x="146" y="50" fontSize="38" fontWeight="800" fill="#1FA9A0" fontFamily="Rubik, sans-serif">?</text>
      </g>
    );
  }
  return (
    <g>
      <circle cx="84" cy="106" r="6.5" fill={INK} />
      <circle cx="116" cy="106" r="6.5" fill={INK} />
      <circle cx="86.5" cy="103.5" r="2.2" fill="#fff" />
      <circle cx="118.5" cy="103.5" r="2.2" fill="#fff" />
      <ellipse cx="73" cy="120" rx="9" ry="5" fill="#FFB3B5" opacity="0.8" />
      <ellipse cx="127" cy="120" rx="9" ry="5" fill="#FFB3B5" opacity="0.8" />
      <path d="M88 121 Q100 133 112 121" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
    </g>
  );
}

/**
 * Лале — оригинальный талисман «Тильдаша»: тюльпан с характером.
 * Нарисован векторно, без внешних ресурсов.
 */
export function Mascot({ mood = 'happy', size = 120, className, title }: MascotProps) {
  const height = Math.round(size * 1.1);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 200 220"
      className={className}
      role="img"
      aria-label={title ?? 'Лале — тюльпан-талисман «Тильдаша»'}
    >
      <ellipse cx="100" cy="204" rx="48" ry="8" fill="#2B1B3D" opacity="0.08" />
      {/* стебель */}
      <path d="M100 140 C 100 165 100 180 100 197" stroke="#2E9E5B" strokeWidth="11" strokeLinecap="round" fill="none" />
      {/* листья */}
      <path d="M99 188 C 76 188 56 172 46 146 C 72 146 92 160 99 179 Z" fill="#3BB36B" />
      <path d="M101 180 C 124 180 146 166 154 140 C 128 140 108 152 101 171 Z" fill="#2E9E5B" />
      {/* бутон */}
      <path
        d="M46 62 C 60 74 76 82 88 84 C 88 64 93 48 100 36 C 107 48 112 64 112 84 C 124 82 140 74 154 62 C 160 116 138 150 100 152 C 62 150 40 116 46 62 Z"
        fill="#F2545B"
      />
      <path
        d="M100 36 C 107 48 112 64 112 84 C 124 82 140 74 154 62 C 152 80 146 96 136 106 C 128 90 118 78 100 68 Z"
        fill="#FF7B7F"
        opacity="0.55"
      />
      <path d="M46 62 C 50 90 58 112 74 128 C 64 106 58 86 56 70 Z" fill="#FF8A8D" opacity="0.5" />
      <Face mood={mood} />
    </svg>
  );
}
