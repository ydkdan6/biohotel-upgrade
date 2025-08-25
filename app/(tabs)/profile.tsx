import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { User, Mail, GraduationCap, Building2, LogOut, Fingerprint } from 'lucide-react-native';
import { authenticateWithBiometric, checkBiometricSupport } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();

  const handleEnrollFingerprint = async () => {
    try {
      const support = await checkBiometricSupport();
      
      if (!support.isAvailable) {
        Alert.alert(
          'Biometric Not Available',
          'Your device does not support fingerprint authentication or no fingerprints are enrolled.'
        );
        return;
      }

      const result = await authenticateWithBiometric();
      
      if (result.success) {
        // Update user's fingerprint enrollment status
        const { error } = await supabase
          .from('users')
          .update({ fingerprint_enrolled: true })
          .eq('id', user?.id);

        if (error) throw error;

        Alert.alert('Success', 'Fingerprint enrolled successfully!');
      } else {
        Alert.alert('Failed', 'Fingerprint enrollment failed. Please try again.');
      }
    } catch (error) {
      console.error('Fingerprint enrollment error:', error);
      Alert.alert('Error', 'An error occurred during fingerprint enrollment.');
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: signOut },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <User size={48} color="white" />
        </View>
        <Text style={styles.nameText}>{user?.full_name}</Text>
        <Text style={styles.emailText}>{user?.email}</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.infoSection}>
          <View style={styles.infoItem}>
            <GraduationCap size={20} color="#22c55e" />
            <Text style={styles.infoLabel}>Level</Text>
            <Text style={styles.infoValue}>{user?.level}</Text>
          </View>

          <View style={styles.infoItem}>
            <Building2 size={20} color="#22c55e" />
            <Text style={styles.infoLabel}>Department</Text>
            <Text style={styles.infoValue}>{user?.department}</Text>
          </View>

          <View style={styles.infoItem}>
            <Mail size={20} color="#22c55e" />
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{user?.email}</Text>
          </View>
        </View>

        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleEnrollFingerprint}
          >
            <Fingerprint size={20} color="#22c55e" />
            <Text style={styles.actionButtonText}>
              {user?.fingerprint_enrolled ? 'Re-enroll Fingerprint' : 'Enroll Fingerprint'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.signOutButton]}
            onPress={handleSignOut}
          >
            <LogOut size={20} color="#ef4444" />
            <Text style={[styles.actionButtonText, styles.signOutText]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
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
    paddingTop: 60,
    alignItems: 'center',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  nameText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: 'white',
    textAlign: 'center',
  },
  emailText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
    marginTop: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoSection: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoLabel: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 16,
    color: '#6b7280',
    marginLeft: 12,
    flex: 1,
  },
  infoValue: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: '#1f2937',
  },
  actionsSection: {
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionButtonText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 16,
    color: '#22c55e',
    marginLeft: 12,
  },
  signOutButton: {
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  signOutText: {
    color: '#ef4444',
  },
});