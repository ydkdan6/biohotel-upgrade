import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Campus, Room } from '@/types/database';
import { Building, Bed, Archive, BookOpen } from 'lucide-react-native';
import BookingModal from '@/components/BookingModal';

export default function RoomsScreen() {
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCampusesAndRooms();
  }, []);

  const fetchCampusesAndRooms = async () => {
    try {
      const { data, error } = await supabase
        .from('campuses')
        .select(`
          *,
          rooms(*)
        `)
        .order('name');

      if (error) throw error;
      setCampuses(data || []);
    } catch (error) {
      console.error('Error fetching campuses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReserveRoom = (room: Room) => {
    setSelectedRoom(room);
    setModalVisible(true);
  };

  const renderAmenityIcon = (amenity: string) => {
    switch (amenity.toLowerCase()) {
      case 'bed': return <Bed size={16} color="#22c55e" />;
      case 'study table': return <BookOpen size={16} color="#22c55e" />;
      case 'wardrobe': return <Archive size={16} color="#22c55e" />;
      default: return <Building size={16} color="#22c55e" />;
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading rooms...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Book a Room</Text>
        <Text style={styles.headerSubtitle}>Choose your preferred campus and room</Text>
      </View>

      {campuses.map((campus) => (
        <View key={campus.id} style={styles.campusSection}>
          <Text style={styles.campusTitle}>{campus.name}</Text>
          
          {campus.rooms?.map((room) => (
            <View key={room.id} style={styles.roomCard}>
              <View style={styles.roomHeader}>
                <Text style={styles.roomTitle}>{room.title}</Text>
                <View style={[styles.availabilityBadge, { 
                  backgroundColor: room.available ? '#dcfce7' : '#fee2e2' 
                }]}>
                  <Text style={[styles.availabilityText, { 
                    color: room.available ? '#16a34a' : '#dc2626' 
                  }]}>
                    {room.available ? 'Available' : 'Full'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.amenitiesContainer}>
                <Text style={styles.amenitiesTitle}>Amenities:</Text>
                <View style={styles.amenitiesList}>
                  {room.amenities.map((amenity, index) => (
                    <View key={index} style={styles.amenityItem}>
                      {renderAmenityIcon(amenity)}
                      <Text style={styles.amenityText}>{amenity}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <TouchableOpacity
                style={[styles.reserveButton, { 
                  backgroundColor: room.available ? '#22c55e' : '#9ca3af' 
                }]}
                onPress={() => handleReserveRoom(room)}
                disabled={!room.available}
              >
                <Text style={styles.reserveButtonText}>
                  {room.available ? 'Reserve Room' : 'Not Available'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ))}

      <BookingModal
        visible={modalVisible}
        room={selectedRoom}
        onClose={() => {
          setModalVisible(false);
          setSelectedRoom(null);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    backgroundColor: '#22c55e',
    padding: 24,
    paddingTop: 60,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    marginBottom: 20,
  },
  headerTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 28,
    color: 'white',
  },
  headerSubtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
    marginTop: 4,
  },
  campusSection: {
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  campusTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 20,
    color: '#1f2937',
    marginBottom: 16,
  },
  roomCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  roomTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 18,
    color: '#1f2937',
    flex: 1,
  },
  availabilityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  availabilityText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 12,
  },
  amenitiesContainer: {
    marginBottom: 16,
  },
  amenitiesTitle: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  amenitiesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amenityText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#4b5563',
  },
  reserveButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  reserveButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: 'white',
  },
});