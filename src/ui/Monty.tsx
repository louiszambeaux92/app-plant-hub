import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

/** Avatar monstera, repris de `docs/design/avatars/monty.svg` (dessin provisoire). Décoratif. Les couleurs du dessin restent ici : ce ne sont pas des jetons du thème. */
export function Monty({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Path
        d="M50 100v14h-7M70 100v14h7"
        fill="none"
        stroke="#17382A"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M60 22C74 0 110 8 114 38L82 47Q76 51 83 54L116 55Q116 63 113 70L83 66Q76 68 82 72L106 85Q99 94 90 99L77 83Q71 81 73 87L78 105Q68 107 60 114Q52 107 42 105L47 87Q49 81 43 83L30 99Q21 94 14 85L38 72Q44 68 37 66L7 70Q4 63 4 55L37 54Q44 51 38 47L6 38C10 8 46 0 60 22z"
        fill="#237A53"
      />
      <Path d="M60 24V42M60 86v24" stroke="#7DD3A0" strokeWidth={3} strokeLinecap="round" />
      <Ellipse cx={42} cy={30} rx={4} ry={8} rotation={-40} origin="42, 30" fill="#FFFFFF" />
      <Ellipse cx={80} cy={31} rx={4} ry={8} rotation={40} origin="80, 31" fill="#FFFFFF" />
      <Circle cx={41} cy={63} r={3.6} fill="#F28BB0" />
      <Circle cx={79} cy={63} r={3.6} fill="#F28BB0" />
      <Circle cx={50} cy={54} r={6} fill="#FFFFFF" />
      <Circle cx={50.5} cy={54.5} r={3.5} fill="#17382A" />
      <Circle cx={70} cy={54} r={6} fill="#FFFFFF" />
      <Circle cx={70.5} cy={54.5} r={3.5} fill="#17382A" />
      <Path
        d="M53 64q7 7 14 0"
        fill="none"
        stroke="#F4FFF6"
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
