import React, { useRef, useEffect, useCallback } from 'react';
import { View, ScrollView, Text, StyleSheet } from 'react-native';

const ITEM_H = 52;
const VISIBLE = 3;
const PAD = 1;

interface Props {
  items: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
  width?: number;
  fontSize?: number;
}

export function WheelPicker({ items, selectedIndex, onChange, width = 64, fontSize = 22 }: Props) {
  const ref = useRef<ScrollView>(null);
  const isScrolling = useRef(false);

  useEffect(() => {
    if (!isScrolling.current) {
      ref.current?.scrollTo({ y: selectedIndex * ITEM_H, animated: false });
    }
  }, [selectedIndex]);

  const onMomentumEnd = useCallback(
    (e: any) => {
      isScrolling.current = false;
      const idx = Math.round(e.nativeEvent.contentOffset.y / ITEM_H);
      const clamped = Math.max(0, Math.min(items.length - 1, idx));
      onChange(clamped);
    },
    [items.length, onChange],
  );

  const padded = [...Array(PAD).fill(null), ...items, ...Array(PAD).fill(null)];

  return (
    <View style={[styles.container, { width, height: ITEM_H * VISIBLE }]}>
      {/* 선택 표시 박스 */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFillObject,
          styles.highlight,
          { top: ITEM_H * PAD, height: ITEM_H },
        ]}
      />
      <ScrollView
        ref={ref}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={() => { isScrolling.current = true; }}
        onMomentumScrollEnd={onMomentumEnd}
      >
        {padded.map((v, i) => {
          const actualIdx = i - PAD;
          const selected = v !== null && actualIdx === selectedIndex;
          const near = v !== null && Math.abs(actualIdx - selectedIndex) === 1;
          return (
            <View key={i} style={[styles.item, { height: ITEM_H }]}>
              {v !== null && (
                <Text
                  style={[
                    styles.text,
                    { fontSize },
                    selected && styles.textSelected,
                    near && styles.textNear,
                  ]}
                >
                  {v}
                </Text>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  highlight: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#1d4ed8',
    backgroundColor: '#eff6ff',
    zIndex: 0,
  },
  item: { justifyContent: 'center', alignItems: 'center' },
  text: { color: '#cbd5e1', fontWeight: '500' },
  textNear: { color: '#94a3b8' },
  textSelected: { color: '#1e293b', fontWeight: '800' },
});
