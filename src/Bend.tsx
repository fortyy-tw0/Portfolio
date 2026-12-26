import { useMemo } from 'react'
import { bendMap } from './glass'

// The filter that bends what is behind a piece of glass of this size.
export default function Bend({ id, size: [width, height] }: { id: string; size: [number, number] }) {
  const map = useMemo(() => bendMap(width, height), [width, height])
  return (
    <svg className="sr-only" aria-hidden="true">
      <filter
        id={id}
        x="0"
        y="0"
        width={width}
        height={height}
        filterUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        <feImage href={map} x="0" y="0" width={width} height={height} result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="130" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}
