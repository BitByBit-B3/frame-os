import React from "react";
import { COLORS } from "@frameos/brand";

interface ThumbnailTileProps {
  hue: number;
  selected?: boolean;
}

export const ThumbnailTile: React.FC<ThumbnailTileProps> = ({
  hue,
  selected,
}) => {
  return (
    <div
      style={{
        width: 120,
        height: 68,
        borderRadius: 6,
        background: `linear-gradient(135deg, hsl(${hue} 60% 30%), hsl(${(hue + 40) % 360} 60% 20%))`,
        boxShadow: selected ? `0 0 0 3px ${COLORS.accent}` : "none",
      }}
    />
  );
};
