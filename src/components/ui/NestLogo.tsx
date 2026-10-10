import React from 'react';
import { View, Text } from 'react-native';
import Svg, { G, Path, Text as SvgText, TSpan } from 'react-native-svg';

interface NestLogoProps {
  width?: number;
  textColor?: string;
  markColor?: string;
  cutColor?: string;
  showText?: boolean;
  centered?: boolean;
  layout?: 'horizontal' | 'stacked';
}

export default function NestLogo({
  width = 240,
  textColor = '#0B6B4F',
  markColor = '#0B6B4F',
  cutColor = '#FFFFFF',
  showText = true,
  centered = false,
  layout = 'horizontal',
}: NestLogoProps) {
  if (!showText) {
    // Icon mark only (pin with house cutout)
    const height = width;
    return (
      <View style={{ width, height, justifyContent: 'center', alignItems: 'center' }}>
        <Svg width={width} height={height} viewBox="45 50 110 120">
          <G>
            <Path
              d="M100 160 C100 160 54 120 54 90 a46 46 0 0 1 92 0 C146 120 100 160 100 160 Z"
              fill={markColor}
            />
            <Path
              d="M100 68 L124 88 V110 H76 V88 Z"
              fill={cutColor}
              stroke={cutColor}
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </G>
        </Svg>
      </View>
    );
  }

  if (layout === 'stacked') {
    // Stacked layout: Pin Mark centered on top, React Native Text cleanly fitted below
    const iconSize = width * 0.65; // Make the icon size proportional to the requested width
    return (
      <View style={{ width, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={iconSize} height={iconSize * (1.1)} viewBox="45 50 110 120">
          <G>
            <Path
              d="M100 160 C100 160 54 120 54 90 a46 46 0 0 1 92 0 C146 120 100 160 100 160 Z"
              fill={markColor}
            />
            <Path
              d="M100 68 L124 88 V110 H76 V88 Z"
              fill={cutColor}
              stroke={cutColor}
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </G>
        </Svg>
        {/* Wordmark cleanly rendered using RN Text below the icon */}
        <Text
          style={{
            fontSize: width * 0.22, // Scale text with width
            fontWeight: '700',
            fontFamily: 'System',
            color: textColor,
            letterSpacing: -1,
            marginTop: 4,
            textAlign: 'center',
          }}
        >
          house<Text style={{ fontWeight: '300' }}>hunt</Text>
        </Text>
      </View>
    );
  }

  // Horizontal layout (Mark on left, wordmark on right)
  const aspectRatio = 820 / 220; // ~3.73
  const height = width / aspectRatio;

  return (
    <View
      style={{
        width,
        height,
        justifyContent: centered ? 'center' : 'flex-start',
        alignItems: 'center',
        flexDirection: 'row',
      }}
    >
      <Svg width={width} height={height} viewBox="0 0 820 220">
        {/* Mark: pin with house cut-out */}
        <G transform="translate(10, 10) scale(1.05)">
          <Path
            d="M100 160 C100 160 54 120 54 90 a46 46 0 0 1 92 0 C146 120 100 160 100 160 Z"
            fill={markColor}
          />
          <Path
            d="M100 68 L124 88 V110 H76 V88 Z"
            fill={cutColor}
            stroke={cutColor}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </G>

        {/* Wordmark: househunt */}
        <SvgText
          x="190"
          y="135"
          fontSize="92"
          fontWeight="600"
          fill={textColor}
          letterSpacing="-2"
        >
          house
          <TSpan fontWeight="300" fill={textColor}>
            hunt
          </TSpan>
        </SvgText>
      </Svg>
    </View>
  );
}
