import React from 'react';
import { TextInput, StyleSheet } from 'react-native';
import type { TextInputProps } from 'react-native';

interface Props extends TextInputProps {
  hasError?: boolean;
}

export function FormInput({ hasError, style, ...rest }: Props) {
  return (
    <TextInput
      style={[styles.input, hasError && styles.inputError, style]}
      placeholderTextColor="#9ca3af"
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#1e293b',
  },
  inputError: { borderColor: '#ef4444' },
});
