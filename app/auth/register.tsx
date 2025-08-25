import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { authenticateWithBiometric, checkBiometricSupport } from '@/lib/auth';
import { User, Mail, Lock, Eye, EyeOff, Fingerprint } from 'lucide-react-native';
import DropdownPicker from '@/components/DropdownPicker';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    level: '',
    department: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fingerprintEnrolled, setFingerprintEnrolled] = useState(false);

  const levels = [
    { label: '100 Level', value: '100' },
    { label: '200 Level', value: '200' },
    { label: '300 Level', value: '300' },
    { label: '400 Level', value: '400' },
  ];

  const departments = [
    { label: 'Computer Science', value: 'Computer Science' },
    { label: 'SLT', value: 'SLT' },
    { label: 'Civil Engineering', value: 'Civil Engineering' },
    { label: 'Mass Communication', value: 'Mass Comm' },
    { label: 'Printing Technology', value: 'Printing' },
    { label: 'Agricultural Technology', value: 'Agric Tech' },
  ];

  const handleEnrollFingerprint = async () => {
    const support = await checkBiometricSupport();
    
    if (!support.isAvailable) {
      Alert.alert(
        'Biometric Not Available',
        'Your device does not support fingerprint authentication or no fingerprints are enrolled in your device settings.'
      );
      return;
    }

    const result = await authenticateWithBiometric();
    
    if (result.success) {
      setFingerprintEnrolled(true);
      Alert.alert('Success', 'Fingerprint enrolled successfully!');
    } else {
      Alert.alert('Failed', 'Fingerprint enrollment failed. Please try again.');
    }
  };

  const handleRegister = async () => {
    if (!formData.fullName || !formData.email || !formData.password || !formData.level || !formData.department) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!fingerprintEnrolled) {
      Alert.alert('Error', 'Please enroll your fingerprint before registering');
      return;
    }

    setLoading(true);
    const { error } = await signUp({
      full_name: formData.fullName,
      email: formData.email,
      level: formData.level as any,
      department: formData.department as any,
      password: formData.password,
    });
    
    if (error) {
      Alert.alert('Registration Failed', error);
    } else {
      Alert.alert('Success', 'Account created successfully!', [
        { text: 'OK', onPress: () => router.replace('/(tabs)') }
      ]);
    }
    setLoading(false);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Join Kaduna Polytechnic Hostel</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputContainer}>
          <User size={20} color="#6b7280" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Full Name"
            value={formData.fullName}
            onChangeText={(text) => setFormData({ ...formData, fullName: text })}
            placeholderTextColor="#9ca3af"
          />
        </View>

        <View style={styles.inputContainer}>
          <Mail size={20} color="#6b7280" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={formData.email}
            onChangeText={(text) => setFormData({ ...formData, email: text })}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor="#9ca3af"
          />
        </View>

        <View style={styles.inputContainer}>
          <Lock size={20} color="#6b7280" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={formData.password}
            onChangeText={(text) => setFormData({ ...formData, password: text })}
            secureTextEntry={!showPassword}
            placeholderTextColor="#9ca3af"
          />
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            style={styles.eyeIcon}
          >
            {showPassword ? (
              <EyeOff size={20} color="#6b7280" />
            ) : (
              <Eye size={20} color="#6b7280" />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.dropdownContainer}>
          <Text style={styles.fieldLabel}>Level</Text>
          <DropdownPicker
            items={levels}
            value={formData.level}
            onValueChange={(value) => setFormData({ ...formData, level: value })}
            placeholder="Select your level"
          />
        </View>

        <View style={styles.dropdownContainer}>
          <Text style={styles.fieldLabel}>Department</Text>
          <DropdownPicker
            items={departments}
            value={formData.department}
            onValueChange={(value) => setFormData({ ...formData, department: value })}
            placeholder="Select your department"
          />
        </View>

        <TouchableOpacity
          style={[styles.fingerprintButton, {
            backgroundColor: fingerprintEnrolled ? '#dcfce7' : 'white',
            borderColor: fingerprintEnrolled ? '#22c55e' : '#d1d5db',
          }]}
          onPress={handleEnrollFingerprint}
        >
          <Fingerprint size={24} color={fingerprintEnrolled ? '#22c55e' : '#6b7280'} />
          <Text style={[styles.fingerprintButtonText, {
            color: fingerprintEnrolled ? '#22c55e' : '#6b7280'
          }]}>
            {fingerprintEnrolled ? 'Fingerprint Enrolled ✓' : 'Enroll Fingerprint'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.registerButton, { 
            opacity: loading || !fingerprintEnrolled ? 0.7 : 1 
          }]}
          onPress={handleRegister}
          disabled={loading || !fingerprintEnrolled}
        >
          <Text style={styles.registerButtonText}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/auth/login" style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Sign In</Text>
          </Link>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#22c55e',
    padding: 24,
    paddingTop: 80,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 32,
    color: 'white',
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
    textAlign: 'center',
    marginTop: 8,
  },
  form: {
    flex: 1,
    padding: 24,
    paddingTop: 40,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    backgroundColor: 'white',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: '#1f2937',
    paddingVertical: 16,
  },
  eyeIcon: {
    padding: 4,
  },
  dropdownContainer: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 16,
    color: '#374151',
    marginBottom: 8,
  },
  fingerprintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 12,
    paddingVertical: 16,
    gap: 12,
    marginVertical: 20,
  },
  fingerprintButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
  },
  registerButton: {
    backgroundColor: '#22c55e',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  registerButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: 'white',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
  },
  footerText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#6b7280',
  },
  footerLink: {
    marginLeft: 4,
  },
  footerLinkText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: '#22c55e',
  },
});