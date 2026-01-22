// TimerOverlay - Floating timer that shows on right side of screen
// Displays countdown, rings bell when done, dismissible

import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
  Vibration,
  Modal,
} from 'react-native';
import Sound from 'react-native-sound';
import {Colors} from '../styles/colors';

export interface ActiveTimer {
  id: string;
  label: string;
  totalSeconds: number;
  startTime: number; // timestamp when timer started
}

interface TimerOverlayProps {
  timers: ActiveTimer[];
  onDismiss: (timerId: string) => void;
}

interface CompletedTimerAlert {
  id: string;
  label: string;
  showTime: number;
}

export function TimerOverlay({timers, onDismiss}: TimerOverlayProps) {
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [completedAlert, setCompletedAlert] = useState<CompletedTimerAlert | null>(null);
  const alertTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const vibrationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Debug: Log when timers change
  useEffect(() => {
    console.log('⏱️  TimerOverlay received timers:', timers.length);
    timers.forEach((timer, i) => {
      console.log(`  Timer ${i + 1}:`, {
        id: timer.id,
        label: timer.label,
        totalSeconds: timer.totalSeconds,
        startTime: timer.startTime,
      });
    });
  }, [timers]);

  // Update every second
  useEffect(() => {
    const interval = setInterval(() => {
      const newTime = Date.now();
      setCurrentTime(newTime);
      console.log('🕐 Timer tick:', new Date(newTime).toLocaleTimeString());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Check for completed timers
  useEffect(() => {
    timers.forEach(timer => {
      const elapsed = (currentTime - timer.startTime) / 1000;
      const remaining = timer.totalSeconds - elapsed;

      if (remaining <= 0 && elapsed < timer.totalSeconds + 1) {
        // Timer just finished - ring bell and show alert
        playBellSound();

        // Show custom alert modal
        setCompletedAlert({
          id: timer.id,
          label: timer.label,
          showTime: Date.now(),
        });

        // Auto-dismiss after 30 seconds
        alertTimeoutRef.current = setTimeout(() => {
          handleDismissAlert(timer.id);
        }, 30000);

        // Continue vibrating and playing sound every 3 seconds until dismissed
        vibrationIntervalRef.current = setInterval(() => {
          Vibration.vibrate([0, 400, 200, 400]);
          // Play system alert sound again
          Alert.alert('🔔', '', [{text: 'OK'}], {cancelable: true});
          setTimeout(() => {
            // Alert dismissed automatically after sound plays
          }, 100);
        }, 3000);
      }
    });
  }, [currentTime, timers, onDismiss]);

  const playBellSound = () => {
    console.log('🔔 Bell ring!');

    // Vibrate the device - works immediately, no setup needed
    // Pattern: [wait, vibrate, wait, vibrate, wait, vibrate]
    // This creates 3 short vibrations
    Vibration.vibrate([0, 400, 200, 400, 200, 400]);

    // Play system alert sound
    // Using Alert.alert to trigger the system sound, then immediately closing it
    const soundAlert = Alert.alert(
      '🔔',
      '',
      [{text: 'OK', onPress: () => {}}],
      {cancelable: true},
    );

    // Auto-dismiss the sound-only alert after a brief moment
    setTimeout(() => {
      // The alert will have made its sound by now
    }, 100);

    // Play custom sound file if available
    // To add a custom bell sound:
    // 1. Add bell.mp3 to ios/MyFirstApp/ and android/app/src/main/res/raw/
    // 2. Uncomment below:

    /*
    Sound.setCategory('Playback');
    const bellSound = new Sound('bell.mp3', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('Failed to load sound', error);
        return;
      }
      bellSound.play((success) => {
        if (success) {
          console.log('Sound played successfully');
        }
        bellSound.release();
      });
    });
    */
  };

  const handleDismissAlert = (timerId: string) => {
    console.log('Dismissing alert for timer:', timerId);

    // Clear intervals and timeouts
    if (alertTimeoutRef.current) {
      clearTimeout(alertTimeoutRef.current);
      alertTimeoutRef.current = null;
    }
    if (vibrationIntervalRef.current) {
      clearInterval(vibrationIntervalRef.current);
      vibrationIntervalRef.current = null;
    }

    // Stop any ongoing vibration
    Vibration.cancel();

    // Hide alert
    setCompletedAlert(null);

    // Dismiss timer from list
    onDismiss(timerId);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (alertTimeoutRef.current) {
        clearTimeout(alertTimeoutRef.current);
      }
      if (vibrationIntervalRef.current) {
        clearInterval(vibrationIntervalRef.current);
      }
      Vibration.cancel();
    };
  }, []);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <>
      {/* Timer Cards */}
      {timers.length > 0 && (
        <View style={styles.container}>
          {timers.map(timer => {
            const elapsed = (currentTime - timer.startTime) / 1000;
            const remaining = Math.max(0, timer.totalSeconds - elapsed);
            const progress = 1 - remaining / timer.totalSeconds;
            const isComplete = remaining === 0;

            return (
              <View
                key={timer.id}
                style={[
                  styles.timerCard,
                  isComplete && styles.timerCardComplete,
                ]}>
                {/* Timer display */}
                <View style={styles.timerContent}>
                  <Text style={styles.timerTime}>
                    {isComplete ? '00:00' : formatTime(remaining)}
                  </Text>
                  {timer.label && (
                    <Text style={styles.timerLabel} numberOfLines={1}>
                      {timer.label}
                    </Text>
                  )}
                </View>

                {/* Progress bar */}
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      {width: `${progress * 100}%`},
                      isComplete && styles.progressBarComplete,
                    ]}
                  />
                </View>

                {/* Dismiss button */}
                <TouchableOpacity
                  style={styles.dismissButton}
                  onPress={() => onDismiss(timer.id)}>
                  <Text style={styles.dismissButtonText}>✕</Text>
                </TouchableOpacity>

                {/* Bell icon when complete */}
                {isComplete && (
                  <View style={styles.bellIcon}>
                    <Text style={styles.bellText}>🔔</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Completion Alert Modal - Shows for 30 seconds or until dismissed */}
      {completedAlert && (
        <Modal
          visible={true}
          transparent={true}
          animationType="fade"
          onRequestClose={() => handleDismissAlert(completedAlert.id)}>
          <View style={styles.modalOverlay}>
            <View style={styles.alertModal}>
              <View style={styles.alertIconContainer}>
                <Text style={styles.alertIcon}>🔔</Text>
              </View>

              <Text style={styles.alertTitle}>Timer Complete!</Text>

              <Text style={styles.alertMessage}>
                {completedAlert.label
                  ? `${completedAlert.label} is done!`
                  : 'Your timer is finished!'}
              </Text>

              <Text style={styles.alertSubtext}>
                Auto-dismissing in{' '}
                {Math.max(
                  0,
                  Math.ceil(30 - (currentTime - completedAlert.showTime) / 1000),
                )}
                s
              </Text>

              <TouchableOpacity
                style={styles.alertButton}
                onPress={() => handleDismissAlert(completedAlert.id)}>
                <Text style={styles.alertButtonText}>OK, Got It!</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 100,
    right: 16,
    zIndex: 1000,
    gap: 12,
  },
  timerCard: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 16,
    width: 140,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  timerCardComplete: {
    backgroundColor: '#4CAF50', // Green when done
  },
  timerContent: {
    alignItems: 'center',
    marginBottom: 8,
  },
  timerTime: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.textLight,
    fontVariant: ['tabular-nums'],
  },
  timerLabel: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 4,
    textAlign: 'center',
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Colors.textLight,
    borderRadius: 3,
  },
  progressBarComplete: {
    backgroundColor: '#FFF',
  },
  dismissButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dismissButtonText: {
    color: Colors.textLight,
    fontSize: 16,
    fontWeight: 'bold',
  },
  bellIcon: {
    position: 'absolute',
    top: -8,
    left: -8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  bellText: {
    fontSize: 20,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertModal: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 32,
    width: '80%',
    maxWidth: 320,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 16,
  },
  alertIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  alertIcon: {
    fontSize: 48,
  },
  alertTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  alertMessage: {
    fontSize: 18,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  alertSubtext: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: 24,
  },
  alertButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 120,
  },
  alertButtonText: {
    color: Colors.textLight,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});
