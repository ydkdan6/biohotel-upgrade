import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, Modal, Dimensions } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Booking } from '@/types/database';
import { CircleCheck as CheckCircle, Circle as XCircle, Eye, User, CreditCard, X, FileText, Download } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

export default function AdminScreen() {
  const { isAdmin } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDocument, setSelectedDocument] = useState<{
    url: string;
    type: 'student_picture' | 'fees_receipt';
    bookingId: string;
  } | null>(null);
  const [documentModalVisible, setDocumentModalVisible] = useState(false);
  const [loadingDocument, setLoadingDocument] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchAllBookings();
    }
  }, [isAdmin]);

  const fetchAllBookings = async () => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          user:users(full_name, email, level, department),
          room:rooms(title, campus:campuses(name))
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBookings(data || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDocumentUrl = async (documentPath: string) => {
    try {
      console.log('Attempting to get signed URL for:', documentPath);
      
      // First, check if the file exists
      const { data: fileList, error: listError } = await supabase.storage
        .from('documents')
        .list('', { limit: 1000 }); // List all files to check structure

      if (listError) {
        console.error('Error listing files:', listError);
      } else {
        console.log('Files in bucket:', fileList?.map(f => f.name));
      }

      // Try to get signed URL
      const { data, error } = await supabase.storage
        .from('documents')
        .createSignedUrl(documentPath, 3600); // 1 hour expiry

      if (error) {
        console.error('Signed URL error details:', {
          message: error.message,
          path: documentPath,
          bucket: 'documents'
        });
        throw error;
      }
      
      console.log('Successfully created signed URL for:', documentPath);
      return data.signedUrl;
    } catch (error) {
      console.error('Error getting document URL:', error);
      return null;
    }
  };

  const handleViewDocument = async (documentPath: string, type: 'student_picture' | 'fees_receipt', bookingId: string) => {
  if (!documentPath) {
    Alert.alert('Error', 'Document path is empty');
    return;
  }

  setLoadingDocument(true);
  console.log(`Attempting to view document: ${documentPath} for booking: ${bookingId}`);
  
  try {
    // First, let's check the storage bucket structure more thoroughly
    const pathParts = documentPath.split('/');
    const folderName = pathParts[0];
    
    console.log('Checking storage structure...');
    
    // List root level to see folders
    const { data: rootFiles, error: rootError } = await supabase.storage
      .from('documents')
      .list('', { limit: 1000 });
    
    if (rootError) {
      console.error('Error listing root:', rootError);
    } else {
      console.log('Root level contents:', rootFiles?.map(f => ({ name: f.name, id: f.id })));
    }
    
    // List the specific folder
    const { data: folderFiles, error: folderError } = await supabase.storage
      .from('documents')
      .list(folderName, { limit: 1000 });
    
    if (folderError) {
      console.error(`Error listing folder "${folderName}":`, folderError);
    } else {
      console.log(`Contents of folder "${folderName}":`, folderFiles?.map(f => ({ name: f.name, id: f.id, metadata: f.metadata })));
    }
    
    const url = await getDocumentUrl(documentPath);
    if (url) {
      console.log('Successfully got URL, testing accessibility...');
      
      // Test the URL before showing the modal
      try {
        const response = await fetch(url, { method: 'HEAD' });
        console.log('URL test response:', response.status, response.statusText);
        
        if (response.ok || response.status === 200) {
          setSelectedDocument({ url, type, bookingId });
          setDocumentModalVisible(true);
        } else {
          throw new Error(`URL not accessible: ${response.status} ${response.statusText}`);
        }
      } catch (fetchError) {
        console.error('Error testing URL accessibility:', fetchError);
        Alert.alert(
          'Document Access Error',
          `The document URL was created but is not accessible.\n\nURL: ${url.substring(0, 100)}...\nError: ${fetchError.message}`,
          [
            { text: 'OK' },
            { 
              text: 'Copy URL', 
              onPress: () => {
                // If you have Clipboard from @react-native-clipboard/clipboard
                // Clipboard.setString(url);
                console.log('Full URL:', url);
                Alert.alert('URL', url);
              }
            }
          ]
        );
      }
    } else {
      Alert.alert(
        'Document Not Found', 
        `Could not load document: ${documentPath}\n\nDebugging info:\n• Folder: ${folderName}\n• File: ${pathParts.slice(1).join('/')}\n• Full path: ${documentPath}`,
        [
          { text: 'OK' },
          { 
            text: 'Show Storage Info', 
            onPress: () => {
              Alert.alert(
                'Storage Debug Info', 
                `Bucket: documents\nPath: ${documentPath}\nType: ${type}\nBooking: ${bookingId}\n\nCheck the console logs for detailed file listings.`
              );
            }
          }
        ]
      );
    }
  } catch (error) {
    console.error('Error viewing document:', error);
    Alert.alert('Error', `Failed to load document: ${error.message || error}`);
  } finally {
    setLoadingDocument(false);
  }
};

  const handleApproval = async (bookingId: string, status: 'approved' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ admin_approval: status })
        .eq('id', bookingId);

      if (error) throw error;

      Alert.alert('Success', `Booking ${status} successfully!`);
      fetchAllBookings();
    } catch (error) {
      console.error('Error updating booking:', error);
      Alert.alert('Error', 'Failed to update booking status');
    }
  };

  const handlePaymentApproval = async (bookingId: string, status: 'paid' | 'failed') => {
    try {
      const updateData: any = { payment_status: status };
      
      if (status === 'paid') {
        updateData.payment_verified = true;
        updateData.payment_date = new Date().toISOString();
      }

      const { error } = await supabase
        .from('bookings')
        .update(updateData)
        .eq('id', bookingId);

      if (error) throw error;

      Alert.alert('Success', `Payment ${status === 'paid' ? 'approved' : 'rejected'} successfully!`);
      fetchAllBookings();
    } catch (error) {
      console.error('Error updating payment:', error);
      Alert.alert('Error', 'Failed to update payment status');
    }
  };

  const renderDocumentModal = () => (
    <Modal
      visible={documentModalVisible}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setDocumentModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selectedDocument?.type === 'student_picture' ? 'Student Photo' : 'Fees Receipt'}
            </Text>
            <TouchableOpacity 
              onPress={() => setDocumentModalVisible(false)}
              style={styles.closeButton}
            >
              <X size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>
          
          {selectedDocument && (
            <View style={styles.documentContainer}>
              <Image 
                source={{ uri: selectedDocument.url }}
                style={styles.documentImage}
                resizeMode="contain"
              />
            </View>
          )}
          
          <View style={styles.modalActions}>
            <TouchableOpacity 
              style={styles.modalButton}
              onPress={() => setDocumentModalVisible(false)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  if (!isAdmin) {
    return (
      <View style={styles.unauthorizedContainer}>
        <Text style={styles.unauthorizedText}>Access Denied</Text>
        <Text style={styles.unauthorizedSubtext}>You don't have admin privileges</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading bookings...</Text>
      </View>
    );
  }

  const pendingBookings = bookings.filter(b => b.admin_approval === 'pending');
  const pendingPayments = bookings.filter(b => b.payment_status === 'pending' || !b.payment_verified);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin Dashboard</Text>
        <Text style={styles.headerSubtitle}>Manage room bookings and approvals</Text>
      </View>

      <View style={styles.content}>
        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{pendingBookings.length}</Text>
            <Text style={styles.statLabel}>Pending Approvals</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{pendingPayments.length}</Text>
            <Text style={styles.statLabel}>Pending Payments</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>All Bookings ({bookings.length})</Text>
        
        {bookings.map((booking) => (
          <View key={booking.id} style={styles.bookingCard}>
            <View style={styles.bookingHeader}>
              <View style={styles.studentInfo}>
                <User size={16} color="#6b7280" />
                <Text style={styles.studentName}>{booking.user?.full_name}</Text>
              </View>
              <View style={styles.statusContainer}>
                <View style={[styles.statusBadge, { 
                  backgroundColor: booking.admin_approval === 'approved' ? '#dcfce7' : 
                                  booking.admin_approval === 'rejected' ? '#fee2e2' : '#fef3c7'
                }]}>
                  <Text style={[styles.statusText, {
                    color: booking.admin_approval === 'approved' ? '#16a34a' : 
                           booking.admin_approval === 'rejected' ? '#dc2626' : '#d97706'
                  }]}>
                    {booking.admin_approval}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { 
                  backgroundColor: booking.payment_status === 'paid' ? '#dcfce7' : 
                                  booking.payment_status === 'failed' ? '#fee2e2' : '#fef3c7'
                }]}>
                  <Text style={[styles.statusText, {
                    color: booking.payment_status === 'paid' ? '#16a34a' : 
                           booking.payment_status === 'failed' ? '#dc2626' : '#d97706'
                  }]}>
                    {booking.payment_status}
                  </Text>
                </View>
              </View>
            </View>

            <Text style={styles.roomInfo}>
              {booking.room?.title} • {booking.room?.campus?.name}
            </Text>
            <Text style={styles.roomDetails}>
              Room {booking.room_number} • {booking.floor} floor
            </Text>
            <Text style={styles.studentDetails}>
              {booking.user?.level} Level • {booking.user?.department}
            </Text>

            <View style={styles.documentsSection}>
              <Text style={styles.documentsTitle}>Documents:</Text>
              <View style={styles.documentsList}>
                {booking.student_picture && (
                  <View style={styles.documentWrapper}>
                    <TouchableOpacity 
                      style={styles.documentItem}
                      onPress={() => handleViewDocument(booking.student_picture!, 'student_picture', booking.id)}
                      disabled={loadingDocument}
                    >
                      <Eye size={16} color="#22c55e" />
                      <Text style={styles.documentText}>Student Photo</Text>
                    </TouchableOpacity>
                    <Text style={styles.documentPath} numberOfLines={1}>{booking.student_picture}</Text>
                  </View>
                )}
                {booking.fees_receipt && (
                  <View style={styles.documentWrapper}>
                    <TouchableOpacity 
                      style={styles.documentItem}
                      onPress={() => handleViewDocument(booking.fees_receipt!, 'fees_receipt', booking.id)}
                      disabled={loadingDocument}
                    >
                      <Eye size={16} color="#22c55e" />
                      <Text style={styles.documentText}>Fees Receipt</Text>
                    </TouchableOpacity>
                    <Text style={styles.documentPath} numberOfLines={1}>{booking.fees_receipt}</Text>
                  </View>
                )}
                {!booking.student_picture && !booking.fees_receipt && (
                  <Text style={styles.noDocuments}>No documents uploaded</Text>
                )}
              </View>
            </View>

            <View style={styles.paymentInfo}>
              <CreditCard size={16} color="#6b7280" />
              <Text style={styles.paymentText}>
                Payment: {booking.payment_status} • ₦{booking.amount.toLocaleString()}
              </Text>
              {booking.payment_verified && (
                <Text style={styles.verifiedText}> • Verified</Text>
              )}
            </View>

            {booking.transaction_id && (
              <Text style={styles.transactionInfo}>
                Transaction ID: {booking.transaction_id}
              </Text>
            )}

            {/* Booking Approval Buttons */}
            {booking.admin_approval === 'pending' && (
              <View style={styles.approvalSection}>
                <Text style={styles.approvalTitle}>Booking Approval:</Text>
                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.approveButton]}
                    onPress={() => handleApproval(booking.id, 'approved')}
                  >
                    <CheckCircle size={16} color="white" />
                    <Text style={styles.approveButtonText}>Approve Booking</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.rejectButton]}
                    onPress={() => handleApproval(booking.id, 'rejected')}
                  >
                    <XCircle size={16} color="white" />
                    <Text style={styles.rejectButtonText}>Reject Booking</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Payment Approval Buttons */}
            {booking.admin_approval === 'approved' && booking.payment_status === 'pending' && (
              <View style={styles.approvalSection}>
                <Text style={styles.approvalTitle}>Payment Approval:</Text>
                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.approveButton]}
                    onPress={() => handlePaymentApproval(booking.id, 'paid')}
                  >
                    <CheckCircle size={16} color="white" />
                    <Text style={styles.approveButtonText}>Approve Payment</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.rejectButton]}
                    onPress={() => handlePaymentApproval(booking.id, 'failed')}
                  >
                    <XCircle size={16} color="white" />
                    <Text style={styles.rejectButtonText}>Reject Payment</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        ))}

        {bookings.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No bookings found</Text>
          </View>
        )}
      </View>

      {renderDocumentModal()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  unauthorizedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  unauthorizedText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 20,
    color: '#ef4444',
    textAlign: 'center',
  },
  unauthorizedSubtext: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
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
  content: {
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statNumber: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: '#22c55e',
  },
  statLabel: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 20,
    color: '#1f2937',
    marginBottom: 16,
  },
  bookingCard: {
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
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  studentName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: '#1f2937',
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 10,
    textTransform: 'capitalize',
  },
  roomInfo: {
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
  studentDetails: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 12,
  },
  documentsSection: {
    marginBottom: 12,
  },
  documentsTitle: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  documentsList: {
    flexDirection: 'column',
    gap: 12,
  },
  documentWrapper: {
    marginBottom: 8,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  documentText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: '#4b5563',
  },
  documentPath: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 2,
    marginLeft: 4,
  },
  noDocuments: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  paymentText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#6b7280',
    textTransform: 'capitalize',
  },
  verifiedText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 12,
    color: '#22c55e',
  },
  transactionInfo: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 12,
  },
  approvalSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  approvalTitle: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
  },
  approveButton: {
    backgroundColor: '#22c55e',
  },
  rejectButton: {
    backgroundColor: '#ef4444',
  },
  approveButtonText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: 'white',
  },
  rejectButtonText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: 'white',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: '#6b7280',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    margin: 20,
    maxWidth: width - 40,
    maxHeight: height - 100,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 18,
    color: '#1f2937',
  },
  closeButton: {
    padding: 4,
  },
  documentContainer: {
    padding: 20,
    alignItems: 'center',
  },
  documentImage: {
    width: width - 80,
    height: height - 300,
    borderRadius: 8,
  },
  modalActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  modalButton: {
    backgroundColor: '#22c55e',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 16,
    color: 'white',
  },
});