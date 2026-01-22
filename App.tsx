/**
 * MealMuse - AI Recipe App
 * A React Native app for discovering and saving recipes with AI assistance
 *
 * @format
 */

import React from 'react';
import {StatusBar, Text} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createStackNavigator} from '@react-navigation/stack';
import {SavedRecipesProvider} from './src/context/SavedRecipesContext';
import {ChatScreen} from './src/screens/ChatScreen';
import {ExploreScreen} from './src/screens/ExploreScreen';
import {SavedScreen} from './src/screens/SavedScreen';
import {RecipeDetailScreen} from './src/screens/RecipeDetailScreen';
import {Colors} from './src/styles/colors';

// Create navigators
const Tab = createBottomTabNavigator();
const CookbookStack = createStackNavigator();
const ExploreStack = createStackNavigator();

// Cookbook Stack Navigator (SavedScreen + RecipeDetail)
function CookbookStackNavigator() {
  return (
    <CookbookStack.Navigator>
      <CookbookStack.Screen
        name="SavedList"
        component={SavedScreen}
        options={{headerShown: false}}
      />
      <CookbookStack.Screen
        name="RecipeDetail"
        component={RecipeDetailScreen}
        options={{
          headerTitle: '',
          headerBackTitle: 'Back',
        }}
      />
    </CookbookStack.Navigator>
  );
}

// Explore Stack Navigator (ExploreScreen + RecipeDetail)
function ExploreStackNavigator() {
  return (
    <ExploreStack.Navigator>
      <ExploreStack.Screen
        name="ExploreList"
        component={ExploreScreen}
        options={{headerShown: false}}
      />
      <ExploreStack.Screen
        name="RecipeDetail"
        component={RecipeDetailScreen}
        options={{
          headerTitle: '',
          headerBackTitle: 'Back',
        }}
      />
    </ExploreStack.Navigator>
  );
}

function App() {
  return (
    <SafeAreaProvider>
      {/* Wrap entire app with SavedRecipesProvider for state management */}
      <SavedRecipesProvider>
        <StatusBar barStyle="dark-content" />
        <NavigationContainer>
          {/* Bottom Tab Navigation with 3 tabs */}
          <Tab.Navigator
            screenOptions={{
              headerShown: true,
              tabBarActiveTintColor: Colors.primary,
              tabBarInactiveTintColor: Colors.textSecondary,
              tabBarStyle: {
                borderTopWidth: 1,
                borderTopColor: Colors.border,
              },
              tabBarLabelStyle: {
                fontSize: 12,
                fontWeight: '600',
              },
            }}>
            {/* Chat Tab - AI recipe assistant */}
            <Tab.Screen
              name="Chat"
              component={ChatScreen}
              options={{
                headerTitle: 'MealMuse Chat',
                tabBarIcon: ({color}) => (
                  <Text style={{fontSize: 24}}>💬</Text>
                ),
              }}
            />

            {/* Explore Tab - Browse all recipes */}
            <Tab.Screen
              name="Explore"
              component={ExploreStackNavigator}
              options={{
                headerTitle: 'Explore Recipes',
                tabBarIcon: ({color}) => (
                  <Text style={{fontSize: 24}}>🔍</Text>
                ),
              }}
            />

            {/* Cookbook Tab - View saved recipes */}
            <Tab.Screen
              name="Cookbook"
              component={CookbookStackNavigator}
              options={{
                headerTitle: 'My Cookbook 📖',
                tabBarIcon: ({color}) => (
                  <Text style={{fontSize: 24}}>📖</Text>
                ),
              }}
            />
          </Tab.Navigator>
        </NavigationContainer>
      </SavedRecipesProvider>
    </SafeAreaProvider>
  );
}

export default App;
