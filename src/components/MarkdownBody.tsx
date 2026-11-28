import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  content: string;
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

export const MarkdownBody: React.FC<Props> = ({ content }) => {
  const lines = content.split('\n');

  return (
    <View style={styles.container}>
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <View key={index} style={{ height: 8 }} />;
        }

        // 구분선
        if (/^[-=_]{3,}$/.test(line)) {
          return <View key={index} style={styles.divider} />;
        }

        // 소제목 ### 또는 ####
        if (line.startsWith('### ') || line.startsWith('#### ')) {
          const headingText = line.replace(/^#{3,4}\s+/, '');
          return (
            <Text key={index} style={styles.subHeading}>
              {headingText}
            </Text>
          );
        }

        // 인용구 > 또는 🔥 ROAST 강조줄
        if (line.startsWith('>') || line.includes('🔥') || line.includes('💥')) {
          const quoteText = line.replace(/^>\s*/, '');
          return (
            <View key={index} style={styles.roastQuoteBox}>
              <Text style={styles.roastQuoteText}>
                {renderInlineBold(quoteText, '#FFE4E9')}
              </Text>
            </View>
          );
        }

        // 불릿 리스트
        if (/^[•\-*]\s+/.test(line)) {
          const bulletBody = line.replace(/^[•\-*]\s+/, '');
          return (
            <View key={index} style={styles.bulletRow}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.paragraphText}>{renderInlineBold(bulletBody)}</Text>
            </View>
          );
        }

        // 번호 리스트
        const numMatch = line.match(/^(\d+[.)])\s+(.*)$/);
        if (numMatch) {
          return (
            <View key={index} style={styles.bulletRow}>
              <Text style={styles.numDot}>{numMatch[1]}</Text>
              <Text style={styles.paragraphText}>{renderInlineBold(numMatch[2])}</Text>
            </View>
          );
        }

        return (
          <Text key={index} style={styles.paragraphText}>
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
