// ChefStirringAnimation - Custom animated chef stirring a bowl
// Shows while AI is crafting the meal
// Uses custom graphics instead of emojis

import React, {useEffect, useRef} from 'react';
import {View, StyleSheet, Animated} from 'react-native';

export function ChefStirringAnimation() {
  const armRotation = useRef(new Animated.Value(0)).current;
  const steamBounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Arm stirring animation
    const armAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(armRotation, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(armRotation, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );

    // Steam rising animation
    const steamAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(steamBounce, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(steamBounce, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );

    armAnimation.start();
    steamAnimation.start();

    return () => {
      armAnimation.stop();
      steamAnimation.stop();
    };
  }, [armRotation, steamBounce]);

  // Interpolate arm rotation (stirring motion)
  const armRotate = armRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['-15deg', '15deg'],
  });

  // Interpolate steam movement
  const steamTranslate = steamBounce.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const steamOpacity = steamBounce.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 0.2],
  });

  return (
    <View style={styles.container}>
      {/* Bowl */}
      <View style={styles.bowl}>
        <View style={styles.bowlTop} />
        <View style={styles.bowlBody} />
      </View>

      {/* Steam clouds */}
      <Animated.View
        style={[
          styles.steam,
          styles.steam1,
          {
            transform: [{translateY: steamTranslate}],
            opacity: steamOpacity,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.steam,
          styles.steam2,
          {
            transform: [{translateY: steamTranslate}],
            opacity: steamOpacity,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.steam,
          styles.steam3,
          {
            transform: [{translateY: steamTranslate}],
            opacity: steamOpacity,
          },
        ]}
      />

      {/* Chef's arm and spoon (animated) */}
      <Animated.View
        style={[
          styles.armContainer,
          {
            transform: [{rotate: armRotate}],
          },
        ]}>
        <View style={styles.arm} />
        <View style={styles.spoon}>
          <View style={styles.spoonHandle} />
          <View style={styles.spoonHead} />
        </View>
      </Animated.View>

      {/* Chef's head */}
      <View style={styles.chef}>
        <View style={styles.chefHat}>
          <View style={styles.chefHatTop} />
          <View style={styles.chefHatBrim} />
        </View>
        <View style={styles.chefFace} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  // Bowl
  bowl: {
    position: 'absolute',
    bottom: 25,
    alignItems: 'center',
  },
  bowlTop: {
    width: 50,
    height: 8,
    backgroundColor: '#E8B4A0',
    borderRadius: 25,
    marginBottom: -4,
  },
  bowlBody: {
    width: 50,
    height: 25,
    backgroundColor: '#D4A190',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  // Steam
  steam: {
    position: 'absolute',
    width: 12,
    height: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 6,
  },
  steam1: {
    bottom: 55,
    left: 35,
  },
  steam2: {
    bottom: 58,
    left: 50,
  },
  steam3: {
    bottom: 56,
    left: 65,
  },

  // Arm and spoon
  armContainer: {
    position: 'absolute',
    bottom: 35,
    left: 55,
  },
  arm: {
    width: 4,
    height: 20,
    backgroundColor: '#FFE4C4',
    borderRadius: 2,
    position: 'absolute',
  },
  spoon: {
    position: 'absolute',
    top: 18,
  },
  spoonHandle: {
    width: 2,
    height: 15,
    backgroundColor: '#C0C0C0',
    borderRadius: 1,
  },
  spoonHead: {
    width: 8,
    height: 8,
    backgroundColor: '#D3D3D3',
    borderRadius: 4,
    marginTop: -2,
    marginLeft: -3,
  },

  // Chef
  chef: {
    position: 'absolute',
    top: 5,
    right: 15,
  },
  chefHat: {
    alignItems: 'center',
  },
  chefHatTop: {
    width: 20,
    height: 15,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    marginBottom: -2,
  },
  chefHatBrim: {
    width: 24,
    height: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  chefFace: {
    width: 20,
    height: 20,
    backgroundColor: '#FFE4C4',
    borderRadius: 10,
    marginTop: 2,
  },
});
