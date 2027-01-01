import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from './theme';

const paths = {
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  flask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9',
  bug: 'M9 7a3 3 0 0 1 6 0M12 11v8M4 9l4 2M20 9l-4 2M3 14h5M21 14h-5M5 20l3-3M19 20l-3-3',
  search: 'M15.5 15.5L21 21',
  check: 'M5 13l4 4L19 7',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4',
  ban: 'M6 6l12 12',
  undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6',
  sprout: 'M12 20v-9M12 13C8 13 5 10 5 6c4 0 7 3 7 7zM12 11c0-4 3-7 7-7 0 4-3 7-7 7zM5 20h14',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  flag: 'M6 21V4h11l-2 4 2 4H6',
  play: 'M8 5l11 7-11 7z',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 5l-7 7 7 7',
  pencil: 'M4 20l4-1L19 8l-3-3L5 16z',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  door: 'M6 21V4h12v17M4 21h16M14 12v1',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  upload: 'M12 15V4M7 9l5-5 5 5M5 20h14',
  home: 'M4 11l8-7 8 7v9H4z',
  leaf: 'M5 19C5 9 12 4 20 4c0 9-5 15-12 15M5 21c2-6 6-9 10-11',
  sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10',
} as const;

export type IconName = keyof typeof paths;

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

/** Icône au trait. Toujours décorative : le sens est porté par un libellé à côté. */
export function Icon({ name, size = 20, color = colors.text }: Props) {
  return (
    <Svg
      testID={`icon-${name}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={paths[name]} />
      {name === 'bug' && <Rect x={8} y={7} width={8} height={12} rx={4} />}
      {name === 'search' && <Circle cx={10.5} cy={10.5} r={6.5} />}
      {name === 'camera' && <Circle cx={12} cy={13} r={3.5} />}
      {name === 'sliders' && (
        <>
          <Circle cx={16} cy={7} r={2} />
          <Circle cx={8} cy={17} r={2} />
        </>
      )}
      {name === 'ban' && <Circle cx={12} cy={12} r={9} />}
    </Svg>
  );
}
