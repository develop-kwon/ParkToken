import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WheelPicker } from './WheelPicker';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')); // '00'~'23'

function toIdx(time24: string): number {
  return parseInt(time24.split(':')[0], 10);
}

function toStr(idx: number): string {
  return `${String(idx).padStart(2, '0')}:00`;
}

interface Props {
  start: string; // '07:00'
  end: string;   // '22:00'
  onChange: (start: string, end: string) => void;
}

export function TimeRangePicker({ start, end, onChange }: Props) {
  const [sIdx, setSIdx] = useState(toIdx(start));
  const [eIdx, setEIdx] = useState(toIdx(end));

  useEffect(() => {
    setSIdx(toIdx(start));
    setEIdx(toIdx(end));
  }, [start, end]);

  return (
    <View style={styles.wrapper}>
      <WheelPicker
        items={HOURS}
        selectedIndex={sIdx}
        onChange={(i) => { setSIdx(i); onChange(toStr(i), toStr(eIdx)); }}
        width={64}
        fontSize={24}
      />
      <Text style={styles.colon}>:00</Text>

      <Text style={styles.tilde}>~</Text>

      <WheelPicker
        items={HOURS}
        selectedIndex={eIdx}
        onChange={(i) => { setEIdx(i); onChange(toStr(sIdx), toStr(i)); }}
        width={64}
        fontSize={24}
      />
      <Text style={styles.colon}>:00</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  colon: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
  },
  tilde: {
    fontSize: 20,
    color: '#94a3b8',
    fontWeight: '500',
    marginHorizontal: 8,
  },
});
