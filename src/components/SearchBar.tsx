// SearchBar - Search input component for filtering recipes
// Props: value (current search text) and onChangeText (callback for updates)

import React from 'react';
import {View, TextInput, Text, StyleSheet} from 'react-native';
import {Colors} from '../styles/colors';

interface SearchBarProps {
  value: string;                        // Current search text
  onChangeText: (text: string) => void; // Callback when text changes
}

export function SearchBar({value, onChangeText}: SearchBarProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🔍</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder="Search recipes..."
        placeholderTextColor={Colors.textSecondary}
        autoCapitalize="none"     // Don't auto-capitalize search
        autoCorrect={false}        // Turn off autocorrect for search
        returnKeyType="search"     // Show "Search" on keyboard
      />
      {value.length > 0 && (
        <Text
          style={styles.clearButton}
          onPress={() => onChangeText('')} // Clear button
        >
          ✕
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.lightGray,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginVertical: 12,
  },
  icon: {
    fontSize: 18,
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.textPrimary,
    padding: 0,  // Remove default padding
  },
  clearButton: {
    fontSize: 18,
    color: Colors.textSecondary,
    paddingHorizontal: 8,
  },
});
