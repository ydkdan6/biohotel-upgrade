import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Booking } from '@/types/database';
import { Building, Clock, CircleCheck as CheckCircle, Circle as XCircle } from 'lucide-react-native';

export default function HomeScreen() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchUserBookings();
    }
  }, [user]);

  const fetchUserBookings = async () => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          room:rooms(title, campus:campuses(name))
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBookings(data || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return '#22c55e';
      case 'rejected': return '#ef4444';
      default: return '#f59e0b';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return CheckCircle;
      case 'rejected': return XCircle;
      default: return Clock;
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Welcome back,</Text>
        <Text style={styles.nameText}>{user?.full_name}</Text>
        <Text style={styles.levelText}>{user?.level} Level • {user?.department}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your Bookings</Text>
        
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading bookings...</Text>
          </View>
        ) : bookings.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Building size={48} color="#9ca3af" />
            <Text style={styles.emptyText}>No bookings yet</Text>
            <Text style={styles.emptySubtext}>Start by booking a room!</Text>
          </View>
        ) : (
          bookings.map((booking) => {
            const StatusIcon = getStatusIcon(booking.admin_approval);
            return (
              <View key={booking.id} style={styles.bookingCard}>
                <View style={styles.bookingHeader}>
                  <Text style={styles.roomTitle}>{booking.room?.title}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(booking.admin_approval) }]}>
                    <StatusIcon size={12} color="white" />
                    <Text style={styles.statusText}>{booking.admin_approval}</Text>
                  </View>
                </View>
                <Text style={styles.campusText}>{booking.room?.campus?.name}</Text>
                <Text style={styles.roomDetails}>
                  Room {booking.room_number} • {booking.floor} floor
                </Text>
                <Text style={styles.paymentStatus}>
                  Payment: {booking.payment_status}
                </Text>
              </View>
            );
          })
        )}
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
    paddingTop: 60,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  welcomeText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
  },
  nameText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: 'white',
    marginTop: 4,
  },
  levelText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: 'white',
    opacity: 0.8,
    marginTop: 4,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 20,
    color: '#1f2937',
    marginBottom: 16,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: '#6b7280',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 18,
    color: '#6b7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  bookingCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  roomTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: '#1f2937',
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 10,
    color: 'white',
    textTransform: 'capitalize',
  },
  campusText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: '#22c55e',
    marginBottom: 4,
  },
  roomDetails: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  paymentStatus: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: '#9ca3af',
    textTransform: 'capitalize',
  },
});