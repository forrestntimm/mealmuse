// ChatInput - Text input with Send button and Voice input for the chat screen
// Props: onSend callback that receives the message text
// Features: Type or speak your messages

import React, {useState, useEffect} from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
import Voice from '@react-native-voice/voice';
import {Colors} from '../styles/colors';

interface ChatInputProps {
  onSend: (message: string) => void; // Callback when user sends a message
}

export function ChatInput({onSend}: ChatInputProps) {
  const [message, setMessage] = useState(''); // Track input value
  const [isRecording, setIsRecording] = useState(false); // Track recording state

  // Set up voice recognition
  useEffect(() => {
    Voice.onSpeechStart = () => setIsRecording(true);
    Voice.onSpeechEnd = () => setIsRecording(false);
    Voice.onSpeechError = (error) => {
      console.error('Speech error:', error);
      setIsRecording(false);
      Alert.alert('Voice Error', 'Could not recognize speech. Please try again.');
    };
    Voice.onSpeechResults = (event) => {
      // Get the transcribed text
      if (event.value && event.value.length > 0) {
        setMessage(event.value[0]);
      }
    };

    // Cleanup on unmount
    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  // Handle send button press
  const handleSend = () => {
    const trimmedMessage = message.trim();

    // Don't send empty messages
    if (trimmedMessage.length === 0) {
      return;
    }

    // Call the onSend callback with the message
    onSend(trimmedMessage);

    // Clear the input field
    setMessage('');
  };

  // Handle microphone button press
  const handleVoicePress = async () => {
    if (isRecording) {
      // Stop recording
      try {
        await Voice.stop();
        setIsRecording(false);
      } catch (error) {
        console.error('Stop recording error:', error);
      }
    } else {
      // Start recording
      try {
        await Voice.start('en-US');
        setIsRecording(true);
      } catch (error) {
        console.error('Start recording error:', error);
        Alert.alert('Voice Input', 'Could not start voice recognition. Make sure you have granted microphone permissions.');
      }
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={message}
        onChangeText={setMessage}
        placeholder={isRecording ? "Listening..." : "Ask about recipes..."}
        placeholderTextColor={Colors.textSecondary}
        multiline                    // Allow multiple lines
        maxLength={500}              // Limit message length
        onSubmitEditing={handleSend} // Send on keyboard submit
        blurOnSubmit={false}         // Keep keyboard open
        editable={!isRecording}      // Disable typing while recording
      />

      {/* Microphone button for voice input */}
      <TouchableOpacity
        style={[
          styles.voiceButton,
          isRecording && styles.voiceButtonActive,
        ]}
        onPress={handleVoicePress}>
        <Text style={styles.voiceButtonText}>
          {isRecording ? '⏹️' : '🎤'}
        </Text>
      </TouchableOpacity>

      {/* Send button */}
      <TouchableOpacity
        style={[
          styles.sendButton,
          // Disable button styling when message is empty
          message.trim().length === 0 && styles.sendButtonDisabled,
        ]}
        onPress={handleSend}
        disabled={message.trim().length === 0} // Disable when empty
      >
        <Text
          style={[
            styles.sendButtonText,
            message.trim().length === 0 && styles.sendButtonTextDisabled,
          ]}>
          Send
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  input: {
    flex: 1,                         // Take up remaining space
    backgroundColor: Colors.lightGray,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,                  // Limit height for multiline
    marginRight: 8,
    color: Colors.textPrimary,
  },
  voiceButton: {
    backgroundColor: Colors.lightGray,
    borderRadius: 20,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  voiceButtonActive: {
    backgroundColor: '#FF4444', // Red when recording
  },
  voiceButtonText: {
    fontSize: 24,
  },
  sendButton: {
    backgroundColor: Colors.primary,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: Colors.buttonDisabled, // Gray when disabled
  },
  sendButtonText: {
    color: Colors.textLight,
    fontSize: 16,
    fontWeight: '600',
  },
  sendButtonTextDisabled: {
    color: Colors.textSecondary,
  },
});
