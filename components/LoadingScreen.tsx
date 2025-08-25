import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Building } from 'lucide-react-native';

export default function LoadingScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Building size={64} color="white" />
        <Text style={styles.title}>Kaduna Polytechnic</Text>
        <Text style={styles.subtitle}>Hostel Booking System</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 28,
    color: 'white',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
    marginTop: 8,
    textAlign: 'center',
  },
});