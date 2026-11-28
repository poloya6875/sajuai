import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  content: string;
  largeText?: boolean;
}

function renderInlineBold(text: string, baseColor = '#E2E4EE') {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      const isRoastTag = /ROAST|팩폭|뼈\s*때리기|독설/i.test(inner);
      return (
        <Text
          key={idx}
          style={[
            styles.boldText,
            isRoastTag ? { color: '#FF4D6D' } : { color: '#F6D379' },
          ]}
        >
          {inner}
        </Text>
      );
    }
    return (
      <Text key={idx} style={{ color: baseColor }}>
        {part}
      </Text>
    );
  });
}

export const MarkdownBody: React.FC<Props> = ({ content, largeText = false }) => {
  const lines = content.split('\n');
  const bodySize = largeText ? 18 : 14.5;
  const bodyLineHeight = largeText ? 29 : 23;
  const subSize = largeText ? 19.5 : 16;

  return (
    <View style={styles.container}>
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <View key={index} style={{ height: 8 }} />;
        }

        if (/^[-=_]{3,}$/.test(line)) {
          return <View key={index} style={styles.divider} />;
        }

        if (line.startsWith('### ') || line.startsWith('#### ')) {
          const headingText = line.replace(/^#{3,4}\s+/, '');
          return (
            <Text key={index} style={[styles.subHeading, { fontSize: subSize }]}>
              {headingText}
            </Text>
          );
        }

        if (line.startsWith('>') || line.includes('🔥') || line.includes('💥')) {
          const quoteText = line.replace(/^>\s*/, '');
          return (
            <View key={index} style={styles.roastQuoteBox}>
              <Text
                style={[
                  styles.roastQuoteText,
                  { fontSize: bodySize, lineHeight: bodyLineHeight },
                ]}
              >
                {renderInlineBold(quoteText, '#FFE4E9')}
              </Text>
            </View>
          );
        }

        if (/^[•\-*]\s+/.test(line)) {
          const bulletBody = line.replace(/^[•\-*]\s+/, '');
          return (
            <View key={index} style={styles.bulletRow}>
              <Text style={[styles.bulletDot, { lineHeight: bodyLineHeight }]}>•</Text>
              <Text
                style={[
                  styles.paragraphText,
                  { fontSize: bodySize, lineHeight: bodyLineHeight },
                ]}
              >
                {renderInlineBold(bulletBody)}
              </Text>
            </View>
          );
        }

        const numMatch = line.match(/^(\d+[.)])\s+(.*)$/);
        if (numMatch) {
          return (
            <View key={index} style={styles.bulletRow}>
              <Text style={[styles.numDot, { lineHeight: bodyLineHeight }]}>
                {numMatch[1]}
              </Text>
              <Text
                style={[
                  styles.paragraphText,
                  { fontSize: bodySize, lineHeight: bodyLineHeight },
                ]}
              >
                {renderInlineBold(numMatch[2])}
              </Text>
            </View>
          );
        }

        return (
          <Text
            key={index}
            style={[
              styles.paragraphText,
              { fontSize: bodySize, lineHeight: bodyLineHeight },
            ]}
          >
            {renderInlineBold(line)}
          </Text>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  subHeading: {
    color: '#F3CF7A',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 12,
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  paragraphText: {
    flex: 1,
    color: '#DCE0EC',
    fontSize: 14.5,
    lineHeight: 23,
    letterSpacing: -0.1,
  },
  boldText: {
    fontWeight: '800',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 2,
    marginVertical: 2,
  },
  bulletDot: {
    color: '#D4AF37',
    fontSize: 15,
    fontWeight: '700',
    marginRight: 8,
    lineHeight: 23,
  },
  numDot: {
    color: '#FF4D6D',
    fontSize: 14,
    fontWeight: '800',
    marginRight: 8,
    lineHeight: 23,
    minWidth: 18,
  },
  roastQuoteBox: {
    backgroundColor: '#240D15',
    borderLeftWidth: 3,
    borderLeftColor: '#FF3358',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginVertical: 6,
  },
  roastQuoteText: {
    color: '#FFE4E9',
    fontSize: 14.5,
    lineHeight: 22,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#252838',
    marginVertical: 10,
  },
});
