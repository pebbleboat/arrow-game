import React from 'react';
import Svg, {Circle, Defs, Pattern, Rect} from 'react-native-svg';

const DottedGrid = ({
  width,
  height,
  cellSize,
}: {
  width: number;
  height: number;
  cellSize: number;
}) => (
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
          r={1.5}
          fill="#D0D5DD"
        />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#dots)" />
  </Svg>
);

export default DottedGrid;
