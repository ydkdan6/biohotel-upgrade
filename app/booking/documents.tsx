import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, ScrollView, TextInput } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Upload, Camera, FileText, CreditCard } from 'lucide-react-native';

export default function DocumentsScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const [studentPicture, setStudentPicture] = useState<string | null>(null);
  const [feesReceipt, setFeesReceipt] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');

  const pickImage = async (type: 'picture' | 'receipt') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera roll permissions to upload images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: type === 'picture' ? [1, 1] : [4, 3],
      quality: 0.8,
      allowsMultipleSelection: false,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      
      console.log('Selected image:', {
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        fileSize: asset.fileSize,
        type: asset.type,
      });
      
      // Check file size (5MB limit)
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Please select an image smaller than 5MB.');
        return;
      }

      // Validate that we actually have a file
      if (!asset.uri) {
        Alert.alert('Error', 'Could not access the selected image. Please try again.');
        return;
      }

      if (type === 'picture') {
        setStudentPicture(asset.uri);
      } else {
        setFeesReceipt(asset.uri);
      }
    }
  };

  const uploadImage = async (uri: string, fileName: string) => {
    try {
      console.log('Starting upload for:', fileName);
      console.log('File URI:', uri);
      
      // Test if URI is accessible
      try {
        const testResponse = await fetch(uri, { method: 'HEAD' });
        console.log('URI accessibility test:', testResponse.status);
      } catch (uriError) {
        console.error('URI not accessible:', uriError);
        throw new Error('Selected image is not accessible. Please try selecting another image.');
      }
      
      // Method 1: Using FormData (Recommended for React Native)
      const formData = new FormData();
      
      // Get file extension
      const extension = uri.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = extension === 'png' ? 'image/png' : 'image/jpeg';
      
      formData.append('file', {
        uri: uri,
        type: mimeType,
        name: fileName,
      } as any);
      
      console.log('Uploading with FormData:', {
        fileName,
        mimeType,
        path: `${user?.id}/${fileName}`
      });
      
      const { data, error } = await supabase.storage
        .from('documents')
        .upload(`${user?.id}/${fileName}`, formData, {
          cacheControl: '3600',
          upsert: false,
          contentType: mimeType,
        });

      if (error) {
        console.error('Supabase upload error:', error);
        throw error;
      }
      
      // Verify the upload by checking file size
      if (data) {
        try {
          const { data: fileList } = await supabase.storage
            .from('documents')
            .list(user?.id || '', { limit: 1000 });
          
          const uploadedFile = fileList?.find(file => file.name === fileName);
          console.log('Uploaded file verification:', uploadedFile);
          
          if (uploadedFile && uploadedFile.metadata?.size === 0) {
            console.error('File uploaded but has 0 size!');
            throw new Error('File upload failed - file appears to be empty');
          }
        } catch (verificationError) {
          console.error('Could not verify upload:', verificationError);
          // Don't fail the upload for verification errors
        }
      }
      
      console.log('Upload successful:', data);
      return data.path;
      
    } catch (error) {
      console.error('Upload error:', error);
      
      // Fallback method: Try with Blob
      try {
        console.log('Trying fallback method with Blob...');
        setUploadProgress('Retrying upload with different method...');
        
        const response = await fetch(uri);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
        }
        
        const blob = await response.blob();
        console.log('Blob created:', {
          size: blob.size,
          type: blob.type
        });
        
        if (blob.size === 0) {
          throw new Error('File is empty or could not be read properly');
        }
        
        const { data, error } = await supabase.storage
          .from('documents')
          .upload(`${user?.id}/${fileName}`, blob, {
            cacheControl: '3600',
            upsert: false,
            contentType: blob.type || 'image/jpeg',
          });

        if (error) throw error;
        
        console.log('Fallback upload successful:', data);
        return data.path;
        
      } catch (fallbackError) {
        console.error('Fallback upload also failed:', fallbackError);
        throw new Error(`Upload failed: ${fallbackError.message || fallbackError}`);
      }
    }
  };

  const handleProceedToPayment = async () => {
    if (!studentPicture || !feesReceipt) {
      Alert.alert('Error', 'Please upload both student picture and fees receipt');
      return;
    }

    setUploading(true);
    setUploadProgress('Starting upload...');
    
    try {
      // Upload images with timestamp-based names
      const timestamp = Date.now();
      const pictureFileName = `picture_${timestamp}.jpg`;
      const receiptFileName = `receipt_${timestamp}.jpg`;
      
      setUploadProgress('Uploading student picture...');
      const picturePath = await uploadImage(studentPicture, pictureFileName);
      
      setUploadProgress('Uploading fees receipt...');
      const receiptPath = await uploadImage(feesReceipt, receiptFileName);

      setUploadProgress('Creating booking record...');
      
      // Create booking record
      const { data, error } = await supabase
        .from('bookings')
        .insert({
          user_id: user?.id,
          room_id: params.roomId as string,
          room_number: parseInt(params.roomNumber as string),
          floor: params.floor as any,
          student_picture: picturePath,
          fees_receipt: receiptPath,
          payment_status: 'pending',
          admin_approval: 'pending',
          amount: 50000, // ₦50,000 hostel fee
        })
        .select()
        .single();

      if (error) {
        console.error('Database error:', error);
        throw error;
      }

      console.log('Booking created successfully:', data);
      setUploadProgress('Success! Redirecting to payment...');

      // Navigate to payment screen
      router.push({
        pathname: '/booking/payment',
        params: {
          bookingId: data.id,
          amount: '50000',
          email: user?.email,
        },
      });
    } catch (error) {
      console.error('Error creating booking:', error);
      Alert.alert(
        'Upload Failed', 
        `Failed to process booking: ${error.message || error}\n\nPlease try again.`,
        [
          { text: 'OK' },
          { 
            text: 'Retry', 
            onPress: () => handleProceedToPayment()
          }
        ]
      );
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Upload Documents</Text>
        <Text style={styles.subtitle}>
          {params.roomTitle} • Room {params.roomNumber} • {params.floor} floor
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.uploadSection}>
          <Text style={styles.sectionTitle}>Student Picture</Text>
          <Text style={styles.sectionSubtitle}>Upload a clear photo of yourself (Max 5MB)</Text>
          
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={() => pickImage('picture')}
            disabled={uploading}
          >
            {studentPicture ? (
              <Image source={{ uri: studentPicture }} style={styles.uploadedImage} />
            ) : (
              <View style={styles.uploadPlaceholder}>
                <Camera size={32} color="#6b7280" />
                <Text style={styles.uploadText}>Tap to upload picture</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.sectionTitle}>Student Registration Number</Text>
          <Text style={styles.sectionSubtitle}>Enter Registration Number</Text>
<View style={styles.inputContainer}>
                          {/* <Mail size={20} color="#6b7280" style={styles.inputIcon} /> */}
                          <TextInput
                            style={styles.input}
                            placeholder="Registration Number"
                            autoCapitalize="none"
                            placeholderTextColor="#9ca3af"
                          />
                        </View>
        <View style={styles.uploadSection}>
          <Text style={styles.sectionTitle}>School Fees Receipt</Text>
          <Text style={styles.sectionSubtitle}>Upload your current session fees receipt (Max 5MB)</Text>
          
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={() => pickImage('receipt')}
            disabled={uploading}
          >
            {feesReceipt ? (
              <Image source={{ uri: feesReceipt }} style={styles.uploadedImage} />
            ) : (
              <View style={styles.uploadPlaceholder}>
                <FileText size={32} color="#6b7280" />
                <Text style={styles.uploadText}>Tap to upload receipt</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {uploadProgress && (
          <View style={styles.progressContainer}>
            <Text style={styles.progressText}>{uploadProgress}</Text>
          </View>
        )}

        <View style={styles.feeInfo}>
          <CreditCard size={20} color="#22c55e" />
          <Text style={styles.feeText}>Hostel Fee: ₦50,000</Text>
        </View>

        <TouchableOpacity
          style={[styles.proceedButton, {
            backgroundColor: studentPicture && feesReceipt && !uploading ? '#22c55e' : '#9ca3af'
          }]}
          onPress={handleProceedToPayment}
          disabled={!studentPicture || !feesReceipt || uploading}
        >
          <Text style={styles.proceedButtonText}>
            {uploading ? uploadProgress || 'Processing...' : 'Proceed to Payment'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // ... keep all your existing styles and add these new ones:
  progressContainer: {
    backgroundColor: '#f0fdf4',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  progressText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: '#22c55e',
  },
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
  title: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 28,
    color: 'white',
  },
  subtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
    marginTop: 4,
  },
  content: {
    padding: 20,
  },
  uploadSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 18,
    color: '#1f2937',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: '#1f2937',
    paddingVertical: 16,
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
  uploadButton: {
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: 'white',
    overflow: 'hidden',
  },
  uploadPlaceholder: {
    padding: 40,
    alignItems: 'center',
    gap: 12,
  },
  uploadText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 16,
    color: '#6b7280',
  },
  uploadedImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  feeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 24,
  },
  feeText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 18,
    color: '#22c55e',
  },
  proceedButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  proceedButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: 'white',
  },
});