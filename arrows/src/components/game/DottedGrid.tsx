import React, {memo} from 'react';
import Svg, {Circle, Defs, Pattern, Rect} from 'react-native-svg';
import {colors} from '../../theme';

type Props = {
  width: number;
  height: number;
  cellSize: number;
};

const DottedGrid = memo(({width, height, cellSize}: Props) => (
  <Svg width={width} height={height}>
    <Defs>
      <Pattern
        id="dots"
        width={cellSize}
        height={cellSize}
        patternUnits="userSpaceOnUse">
        <Circle
          cx={cellSize / 2}
          cy={cellSize / 2}
          r={1.7}
          fill={colors.gridDot}
        />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#dots)" />
  </Svg>
));

export default DottedGrid;
