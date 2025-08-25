import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import Modal from 'react-native-modal';
import { Room } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { router } from 'expo-router';
import { X, MapPin } from 'lucide-react-native';
import DropdownPicker from '@/components/DropdownPicker';

interface BookingModalProps {
  visible: boolean;
  room: Room | null;
  onClose: () => void;
}

export default function BookingModal({ visible, room, onClose }: BookingModalProps) {
  const { user } = useAuth();
  const [roomNumber, setRoomNumber] = useState<string>('');
  const [floor, setFloor] = useState<string>('');

  const roomNumbers = Array.from({ length: 12 }, (_, i) => ({
    label: `Room ${i + 1}`,
    value: (i + 1).toString(),
  }));

  const floors = [
    { label: 'First Floor', value: 'first' },
    { label: 'Second Floor', value: 'second' },
    { label: 'Third Floor', value: 'third' },
    { label: 'Last Floor', value: 'last' },
  ];

  const handleCompleteBooking = () => {
    if (!roomNumber || !floor) {
      Alert.alert('Error', 'Please select both room number and floor');
      return;
    }

    // Navigate to document upload screen with booking data
    router.push({
      pathname: '/booking/documents',
      params: {
        roomId: room?.id,
        roomNumber,
        floor,
        roomTitle: room?.title,
      },
    });
    
    onClose();
  };

  const resetForm = () => {
    setRoomNumber('');
    setFloor('');
  };

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      onModalHide={resetForm}
      style={styles.modal}
      animationIn="slideInUp"
      animationOut="slideOutDown"
    >
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Reserve Room</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={24} color="#6b7280" />
          </TouchableOpacity>
        </View>

        {room && (
          <View style={styles.roomInfo}>
            <Text style={styles.roomTitle}>{room.title}</Text>
            <View style={styles.locationInfo}>
              <MapPin size={16} color="#22c55e" />
              <Text style={styles.locationText}>Campus Location</Text>
            </View>
          </View>
        )}

        <View style={styles.formSection}>
          <Text style={styles.fieldLabel}>Select Room Number</Text>
          <DropdownPicker
            items={roomNumbers}
            value={roomNumber}
            onValueChange={setRoomNumber}
            placeholder="Choose room number"
          />
        </View>

        <View style={styles.formSection}>
          <Text style={styles.fieldLabel}>Select Floor</Text>
          <DropdownPicker
            items={floors}
            value={floor}
            onValueChange={setFloor}
            placeholder="Choose floor"
          />
        </View>

        <TouchableOpacity
          style={[styles.completeButton, {
            backgroundColor: roomNumber && floor ? '#22c55e' : '#9ca3af'
          }]}
          onPress={handleCompleteBooking}
          disabled={!roomNumber || !floor}
        >
          <Text style={styles.completeButtonText}>Complete Booking</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    minHeight: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 20,
    color: '#1f2937',
  },
  closeButton: {
    padding: 4,
  },
  roomInfo: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  roomTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 18,
    color: '#1f2937',
    marginBottom: 8,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#6b7280',
  },
  formSection: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 16,
    color: '#374151',
    marginBottom: 8,
  },
  completeButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  completeButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: 'white',
  },
});