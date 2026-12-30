import React, { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { encode } from 'uqr'

import { Colors, Spacing } from '@/styles'
import { scale } from '@/common/scale-utils'

const QR_CODE_SIZE = scale(240)
// scanners need an empty border of four modules
const QUIET_ZONE = 4

interface QrCodeProps {
  accessibilityLabel: string
  value: string
}

export const QrCode = ({ accessibilityLabel, value }: QrCodeProps) => {
  const { path, size } = useMemo(() => toPath(value), [value])

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="image"
      style={styles.container}
    >
      <Svg
        height={QR_CODE_SIZE}
        viewBox={`0 0 ${size} ${size}`}
        width={QR_CODE_SIZE}
      >
        <Path d={path} fill="black" />
      </Svg>
    </View>
  )
}

const toPath = (value: string): { path: string; size: number } => {
  const { data, size } = encode(value, { border: QUIET_ZONE, ecc: 'M' })
  const path = data
    .flatMap((row, y) =>
      row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : ''))
    )
    .join('')
  return { path, size }
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    backgroundColor: Colors.white,
    marginTop: Spacing.base,
  },
})
