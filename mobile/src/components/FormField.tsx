import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  label: string;
  error?: string;
  children: React.ReactNode;
}

export function FormField({ label, error, children }: Props) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label:   { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  error:   { color: '#ef4444', fontSize: 12, marginTop: 4 },
});
