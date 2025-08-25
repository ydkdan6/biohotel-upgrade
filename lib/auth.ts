import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export const checkBiometricSupport = async () => {
  if (Platform.OS === 'web') {
    return { isAvailable: false, biometricType: null };
  }

  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();
  const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

  return {
    isAvailable: hasHardware && isEnrolled,
    biometricType: supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT) 
      ? 'fingerprint' 
      : supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
      ? 'face'
      : null
  };
};

export const authenticateWithBiometric = async () => {
  if (Platform.OS === 'web') {
    // Web fallback - simulate biometric authentication
    return { success: true };
  }

  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Authenticate with your fingerprint',
      fallbackLabel: 'Use password instead',
      cancelLabel: 'Cancel',
    });

    return result;
  } catch (error) {
    console.error('Biometric authentication error:', error);
    return { success: false, error: 'Authentication failed' };
  }
};