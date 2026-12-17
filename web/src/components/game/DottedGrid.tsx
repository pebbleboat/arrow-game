import {memo} from 'react';
import {colors} from '@theme/colors';

type Props = {
  width: number;
  height: number;
  cellSize: number;
};

const DottedGrid = memo(({width, height, cellSize}: Props) => (
  <svg width={width} height={height} style={{display: 'block'}}>
    <defs>
      <pattern
        id="vectra-dots"
        width={cellSize}
        height={cellSize}
        patternUnits="userSpaceOnUse">
        <circle
          cx={cellSize / 2}
          cy={cellSize / 2}
          r={1.7}
          fill={colors.gridDot}
        />
      </pattern>
    </defs>
    <rect width={width} height={height} fill="url(#vectra-dots)" />
  </svg>
));

export default DottedGrid;
