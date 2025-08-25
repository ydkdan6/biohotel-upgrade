import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Alert, 
  Linking, 
  Modal, 
  ActivityIndicator,
  ScrollView,
  SafeAreaView 
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { PAYSTACK_PUBLIC_KEY } from '@/lib/supabase';

// Try to import WebView, fallback if not available
let WebView: any = null;
try {
  WebView = require('react-native-webview').WebView;
} catch (e) {
  console.log('WebView not available, using browser fallback');
}

// Simple fallback icons
const CreditCardIcon = ({ size = 16, color = "#6b7280" }) => (
  <Text style={{ fontSize: size, color }}>💳</Text>
);

const ShieldIcon = ({ size = 20, color = "#22c55e" }) => (
  <Text style={{ fontSize: size, color }}>🛡️</Text>
);

const CheckIcon = ({ size = 16, color = "#22c55e" }) => (
  <Text style={{ fontSize: size, color }}>✓</Text>
);

const CloseIcon = ({ size = 24, color = "#6b7280" }) => (
  <Text style={{ fontSize: size, color }}>✕</Text>
);

const BankIcon = ({ size = 16, color = "#6b7280" }) => (
  <Text style={{ fontSize: size, color }}>🏦</Text>
);

const MobileIcon = ({ size = 16, color = "#6b7280" }) => (
  <Text style={{ fontSize: size, color }}>📱</Text>
);

export default function PaymentScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const [processing, setProcessing] = useState(false);
  const [showWebView, setShowWebView] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'select' | 'processing' | 'success' | 'failed'>('select');
  const [paymentReference, setPaymentReference] = useState<string | null>(null);
  const webViewRef = useRef<any>(null);

  const amount = parseInt(params.amount as string);
  const bookingId = params.bookingId as string;
  const customerName = user?.user_metadata?.full_name || user?.email || 'Customer';
  const customerEmail = user?.email || '';

  // Generate unique payment reference
  const generatePaymentReference = () => {
    return `BOOKING_${bookingId}_${Date.now()}_${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  };

  // Generate enhanced Paystack HTML with modern UI
  const generatePaystackHTML = (reference: string) => {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
        <title>Secure Payment</title>
        <script src="https://js.paystack.co/v1/inline.js"></script>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            line-height: 1.5;
          }
          
          .container {
            background: white;
            border-radius: 24px;
            padding: 40px 32px;
            box-shadow: 0 25px 50px rgba(0, 0, 0, 0.15);
            max-width: 420px;
            width: 100%;
            text-align: center;
            position: relative;
            overflow: hidden;
          }
          
          .container::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 4px;
            background: linear-gradient(90deg, #22c55e, #16a34a, #22c55e);
          }
          
          .logo {
            width: 72px;
            height: 72px;
            background: linear-gradient(135deg, #22c55e, #16a34a);
            border-radius: 50%;
            margin: 0 auto 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 28px;
            color: white;
            box-shadow: 0 8px 20px rgba(34, 197, 94, 0.3);
          }
          
          h1 {
            color: #1f2937;
            font-size: 28px;
            font-weight: 700;
            margin-bottom: 8px;
            letter-spacing: -0.025em;
          }
          
          .subtitle {
            color: #6b7280;
            font-size: 16px;
            margin-bottom: 32px;
            font-weight: 500;
          }
          
          .amount {
            font-size: 42px;
            font-weight: 800;
            color: #1f2937;
            margin: 32px 0;
            background: linear-gradient(135deg, #22c55e, #16a34a);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            letter-spacing: -0.02em;
          }
          
          .booking-details {
            background: linear-gradient(135deg, #f8fafc, #f1f5f9);
            border: 1px solid #e2e8f0;
            border-radius: 16px;
            padding: 24px;
            margin: 32px 0;
            text-align: left;
          }
          
          .detail-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
            font-size: 15px;
          }
          
          .detail-row:last-child {
            margin-bottom: 0;
            padding-top: 16px;
            border-top: 1px solid #e2e8f0;
            font-weight: 600;
          }
          
          .detail-label {
            color: #64748b;
            font-weight: 500;
          }
          
          .detail-value {
            color: #1e293b;
            font-weight: 600;
            text-align: right;
          }
          
          .pay-button {
            background: linear-gradient(135deg, #22c55e, #16a34a);
            color: white;
            border: none;
            padding: 18px 32px;
            font-size: 18px;
            font-weight: 700;
            border-radius: 16px;
            cursor: pointer;
            width: 100%;
            margin-top: 32px;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
            overflow: hidden;
            box-shadow: 0 8px 20px rgba(34, 197, 94, 0.3);
          }
          
          .pay-button::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
            transition: left 0.5s;
          }
          
          .pay-button:hover::before {
            left: 100%;
          }
          
          .pay-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 12px 25px rgba(34, 197, 94, 0.4);
          }
          
          .pay-button:active {
            transform: translateY(0);
          }
          
          .pay-button:disabled {
            opacity: 0.7;
            cursor: not-allowed;
            transform: none;
          }
          
          .loading {
            display: none;
            align-items: center;
            justify-content: center;
            gap: 12px;
          }
          
          .spinner {
            width: 20px;
            height: 20px;
            border: 2px solid rgba(255,255,255,0.3);
            border-radius: 50%;
            border-top-color: white;
            animation: spin 1s linear infinite;
          }
          
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
          
          .secure-badges {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 20px;
            margin-top: 24px;
            padding-top: 24px;
            border-top: 1px solid #f1f5f9;
          }
          
          .badge {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 13px;
            color: #64748b;
            font-weight: 500;
          }
          
          .payment-methods {
            display: flex;
            justify-content: center;
            gap: 16px;
            margin: 20px 0;
            flex-wrap: wrap;
          }
          
          .method {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 8px 12px;
            font-size: 12px;
            color: #64748b;
            font-weight: 500;
          }
          
          @media (max-width: 480px) {
            .container {
              margin: 10px;
              padding: 32px 24px;
            }
            
            .amount {
              font-size: 36px;
            }
            
            h1 {
              font-size: 24px;
            }
            
            .pay-button {
              padding: 16px 28px;
              font-size: 16px;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="logo">🚌</div>
          <h1>Secure Payment</h1>
          <p class="subtitle">Complete your bus booking payment safely</p>
          
          <div class="amount">₦${amount.toLocaleString()}</div>
          
          <div class="booking-details">
            <div class="detail-row">
              <span class="detail-label">Booking ID:</span>
              <span class="detail-value">${bookingId}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Customer:</span>
              <span class="detail-value">${customerName}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Email:</span>
              <span class="detail-value">${customerEmail}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Total Amount:</span>
              <span class="detail-value">₦${amount.toLocaleString()}</span>
            </div>
          </div>
          
          <div class="payment-methods">
            <span class="method">💳 Cards</span>
            <span class="method">🏦 Bank Transfer</span>
            <span class="method">📱 USSD</span>
            <span class="method">📲 Mobile Money</span>
          </div>
          
          <button class="pay-button" onclick="initiatePayment()" id="payButton">
            <span id="buttonText">Pay ₦${amount.toLocaleString()}</span>
            <div class="loading" id="loadingSpinner">
              <div class="spinner"></div>
              <span>Processing...</span>
            </div>
          </button>
          
          <div class="secure-badges">
            <div class="badge">
              <span>🔒</span>
              <span>SSL Encrypted</span>
            </div>
            <div class="badge">
              <span>🛡️</span>
              <span>Paystack Secured</span>
            </div>
            <div class="badge">
              <span>⚡</span>
              <span>Instant Processing</span>
            </div>
          </div>
        </div>

        <script>
          let paymentInProgress = false;
          
          function showLoading() {
            document.getElementById('buttonText').style.display = 'none';
            document.getElementById('loadingSpinner').style.display = 'flex';
            document.getElementById('payButton').disabled = true;
          }
          
          function hideLoading() {
            document.getElementById('buttonText').style.display = 'block';
            document.getElementById('loadingSpinner').style.display = 'none';
            document.getElementById('payButton').disabled = false;
          }
          
          function sendMessage(data) {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify(data));
            } else {
              console.log('Message to send:', data);
            }
          }
          
          function initiatePayment() {
            if (paymentInProgress) return;
            
            paymentInProgress = true;
            showLoading();
            
            try {
              const handler = PaystackPop.setup({
                key: '${PAYSTACK_PUBLIC_KEY}',
                email: '${customerEmail}',
                amount: ${amount * 100}, // Amount in kobo
                currency: 'NGN',
                ref: '${reference}',
                firstname: '${customerName.split(' ')[0] || ''}',
                lastname: '${customerName.split(' ').slice(1).join(' ') || ''}',
                
                // Enhanced metadata
                metadata: {
                  booking_id: '${bookingId}',
                  customer_name: '${customerName}',
                  payment_method: 'paystack',
                  custom_fields: [
                    {
                      display_name: "Booking ID",
                      variable_name: "booking_id",
                      value: "${bookingId}"
                    },
                    {
                      display_name: "Customer Name",
                      variable_name: "customer_name", 
                      value: "${customerName}"
                    },
                    {
                      display_name: "Payment Date",
                      variable_name: "payment_date",
                      value: new Date().toISOString()
                    }
                  ]
                },
                
                // Enhanced channels
                channels: ['card', 'bank', 'ussd', 'qr', 'mobile_money', 'bank_transfer'],
                
                callback: function(response) {
                  console.log('Payment successful:', response);
                  
                  sendMessage({
                    type: 'payment_success',
                    reference: response.reference,
                    status: response.status,
                    message: response.message || 'Payment completed successfully',
                    transaction: response.transaction || response.trans || null,
                    gateway_response: response.gateway_response || null,
                    channel: response.channel || null,
                    amount: ${amount}
                  });
                  
                  paymentInProgress = false;
                },
                
                onClose: function() {
                  console.log('Payment cancelled by user');
                  
                  sendMessage({
                    type: 'payment_cancelled',
                    message: 'Payment was cancelled by user'
                  });
                  
                  paymentInProgress = false;
                  hideLoading();
                }
              });
              
              handler.openIframe();
              
            } catch (error) {
              console.error('Payment setup error:', error);
              
              sendMessage({
                type: 'payment_error',
                message: 'Failed to initialize payment. Please try again.',
                error: error.message || 'Unknown error'
              });
              
              paymentInProgress = false;
              hideLoading();
            }
          }
          
          // Send ready message when page loads
          document.addEventListener('DOMContentLoaded', function() {
            sendMessage({
              type: 'webview_ready',
              message: 'Payment page loaded successfully'
            });
            
            // Auto-initiate payment on mobile after short delay
            if (window.innerWidth <= 768) {
              setTimeout(initiatePayment, 2000);
            }
          });
          
          // Handle page visibility changes
          document.addEventListener('visibilitychange', function() {
            if (document.visibilityState === 'visible' && paymentInProgress) {
              setTimeout(() => {
                if (paymentInProgress) {
                  hideLoading();
                  paymentInProgress = false;
                }
              }, 3000);
            }
          });
          
          // Handle page unload
          window.addEventListener('beforeunload', function() {
            if (paymentInProgress) {
              sendMessage({
                type: 'payment_cancelled',
                message: 'Payment interrupted'
              });
            }
          });
        </script>
      </body>
      </html>
    `;
  };

  // Enhanced Paystack payment with WebView
  const handlePaystackPayment = async () => {
    try {
      setProcessing(true);
      setPaymentStep('processing');
      
      const reference = generatePaymentReference();
      setPaymentReference(reference);
      
      // Store payment reference immediately
      await storePaymentReference(reference);
      
      if (WebView) {
        // Use WebView for better user experience
        setShowWebView(true);
      } else {
        // Fallback to browser
        await handleBrowserPayment(reference);
      }
      
    } catch (error) {
      console.error('Payment error:', error);
      Alert.alert(
        'Payment Error', 
        'Could not initialize payment. Please try again.',
        [{ text: 'OK', onPress: () => setPaymentStep('select') }]
      );
    } finally {
      setProcessing(false);
    }
  };

  // Browser fallback payment
  const handleBrowserPayment = async (reference: string) => {
    const baseUrl = 'https://paystack.com/pay';
    const params = new URLSearchParams({
      email: customerEmail,
      amount: (amount * 100).toString(),
      currency: 'NGN',
      ref: reference,
      'public-key': PAYSTACK_PUBLIC_KEY,
      channels: 'card,bank,ussd,qr,mobile_money,bank_transfer',
    });

    const paymentUrl = `${baseUrl}?${params.toString()}`;
    
    const supported = await Linking.canOpenURL(paymentUrl);
    
    if (supported) {
      await Linking.openURL(paymentUrl);
      
      Alert.alert(
        'Payment Opened in Browser',
        'Complete your payment in the browser. After successful payment, return here and tap "I completed payment".',
        [{ text: 'OK' }]
      );
    } else {
      throw new Error('Cannot open payment link');
    }
  };

  // Handle WebView messages
  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log('WebView message:', data);
      
      switch (data.type) {
        case 'webview_ready':
          console.log('WebView ready');
          break;
          
        case 'payment_success':
          setShowWebView(false);
          handlePaymentSuccess(data);
          break;
          
        case 'payment_cancelled':
          setShowWebView(false);
          handlePaymentCancelled();
          break;
          
        case 'payment_error':
          setShowWebView(false);
          handlePaymentError(data.message || 'Payment failed');
          break;
          
        default:
          console.log('Unknown message type:', data.type);
      }
    } catch (error) {
      console.error('WebView message error:', error);
    }
  };

  // Handle successful payment
  const handlePaymentSuccess = async (paymentData: any) => {
    setProcessing(true);
  setPaymentStep('success');
  
  try {
    // Update booking with comprehensive payment details
    const { error } = await supabase
      .from('bookings')
      .update({
        payment_status: 'completed',
        payment_reference: paymentData.reference,
        payment_channel: paymentData.channel || 'unknown',
        gateway_response: paymentData.gateway_response || paymentData.message,
        transaction_id: paymentData.transaction || paymentData.trans,
        amount_paid: amount,
        payment_date: new Date().toISOString(),
        payment_verified: true, // Auto-verify Paystack payments
        updated_at: new Date().toISOString(),
      })
      .eq('id', bookingId);

    if (error) throw error;

    // Create enhanced success notification
    await supabase.from('notifications').insert({
      title: 'Payment Successful! 🎉',
      message: `Your payment of ₦${amount.toLocaleString()} has been processed successfully via ${paymentData.channel || 'Paystack'}. Transaction ID: ${paymentData.transaction || 'N/A'}`,
      type: 'payment_success',
      user_id: user?.id,
      booking_id: bookingId,
      created_at: new Date().toISOString(),
    });

    Alert.alert(
      'Payment Successful! 🎉',
      `Your payment of ₦${amount.toLocaleString()} has been processed successfully. Your booking is now confirmed!\n\nTransaction ID: ${paymentData.transaction || 'N/A'}`,
      [
        {
          text: 'Continue',
          onPress: () => router.replace('/(tabs)'),
        },
      ]
    );
  } catch (error) {
    console.error('Error updating payment:', error);
    Alert.alert(
      'Payment Successful',
      'Your payment was successful but there was an issue updating your booking. Please contact support with your reference: ' + paymentData.reference,
      [{ text: 'OK', onPress: () => router.replace('/(tabs)') }]
    );
  } finally {
    setProcessing(false);
  }
  };

  // Handle cancelled payment
  const handlePaymentCancelled = () => {
    setPaymentStep('select');
    Alert.alert(
      'Payment Cancelled',
      'Your payment was cancelled. You can try again or choose a different payment method.',
      [{ text: 'OK' }]
    );
  };

  // Handle payment error
  const handlePaymentError = (errorMessage: string) => {
    setPaymentStep('failed');
    Alert.alert(
      'Payment Failed',
      errorMessage || 'Something went wrong with your payment. Please try again.',
      [
        { text: 'Try Again', onPress: () => setPaymentStep('select') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  // Store payment reference for tracking
  const storePaymentReference = async (reference: string) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({
          payment_reference: reference,
          payment_status: 'pending',
          updated_at: new Date().toISOString(),
        })
        .eq('id', bookingId);
        
      if (error) throw error;
    } catch (error) {
      console.error('Error storing payment reference:', error);
    }
  };

  // Handle payment confirmation (for browser payments)
  const handlePaymentConfirmation = async () => {
    Alert.alert(
      'Confirm Payment',
      'Have you successfully completed the payment in your browser?',
      [
        {
          text: 'No, not yet',
          style: 'cancel',
        },
        {
          text: 'Yes, payment completed',
          onPress: async () => {
            setProcessing(true);
            try {
              const { error } = await supabase
                .from('bookings')
                .update({
                  payment_status: 'completed',
                  updated_at: new Date().toISOString(),
                })
                .eq('id', bookingId);

              if (error) throw error;

              Alert.alert(
                'Payment Recorded!',
                'Thank you! Your payment has been recorded and will be verified within 24 hours.',
                [
                  {
                    text: 'Continue',
                    onPress: () => router.replace('/(tabs)'),
                  },
                ]
              );
            } catch (error) {
              console.error('Error updating payment:', error);
              Alert.alert('Error', 'Could not update payment status. Please contact support.');
            } finally {
              setProcessing(false);
            }
          },
        },
      ]
    );
  };

  // Bank transfer option
  const handleBankTransfer = () => {
    Alert.alert(
      'Bank Transfer Details',
      `Transfer exactly ₦${amount.toLocaleString()} to:\n\n` +
      `🏦 Bank: GTBank\n` +
      `👤 Account Name: Your Business Name\n` +
      `🔢 Account Number: 0123456789\n\n` +
      `📝 Reference: ${bookingId}\n\n` +
      `⚠️ Important: Use the reference above when making the transfer. After transfer, tap "I completed payment" below.`,
      [
        {
          text: 'Copy Reference',
          onPress: () => {
            // You might want to use Clipboard API here
            Alert.alert('Reference Copied', bookingId);
          },
        },
        {
          text: 'OK',
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Complete Payment</Text>
          <Text style={styles.subtitle}>
            {paymentStep === 'processing' ? 'Processing your payment...' :
             paymentStep === 'success' ? 'Payment successful!' :
             paymentStep === 'failed' ? 'Payment failed' :
             'Choose your preferred payment method'}
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.paymentCard}>
            <View style={styles.amountSection}>
              <Text style={styles.amountLabel}>Total Amount</Text>
              <Text style={styles.amountValue}>₦{amount.toLocaleString()}</Text>
              <Text style={styles.bookingId}>Booking ID: {bookingId}</Text>
            </View>

            <View style={styles.securityInfo}>
              <ShieldIcon size={20} color="#22c55e" />
              <Text style={styles.securityText}>
                256-bit SSL encrypted • PCI DSS compliant
              </Text>
            </View>

            <View style={styles.paymentMethods}>
              <Text style={styles.methodsTitle}>Supported Payment Methods</Text>
              <View style={styles.methodsList}>
                <View style={styles.methodItem}>
                  <CreditCardIcon size={16} color="#22c55e" />
                  <Text style={styles.methodText}>Visa, Mastercard, Verve</Text>
                </View>
                <View style={styles.methodItem}>
                  <BankIcon size={16} color="#22c55e" />
                  <Text style={styles.methodText}>Bank Transfer & USSD</Text>
                </View>
                <View style={styles.methodItem}>
                  <MobileIcon size={16} color="#22c55e" />
                  <Text style={styles.methodText}>Mobile Money & QR Code</Text>
                </View>
              </View>
            </View>
          </View>

          {paymentStep === 'select' && (
            <>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handlePaystackPayment}
                disabled={processing}
              >
                {processing ? (
                  <View style={styles.buttonContent}>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={styles.primaryButtonText}>Opening Payment...</Text>
                  </View>
                ) : (
                  <Text style={styles.primaryButtonText}>
                    Pay ₦{amount.toLocaleString()} with Paystack
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleBankTransfer}
                disabled={processing}
              >
                <BankIcon size={20} color="#374151" />
                <Text style={styles.secondaryButtonText}>Direct Bank Transfer</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmButton}
                onPress={handlePaymentConfirmation}
                disabled={processing}
              >
                <CheckIcon size={16} color="#16a34a" />
                <Text style={styles.confirmButtonText}>
                  I have completed payment
                </Text>
              </TouchableOpacity>
            </>
          )}

          {paymentStep === 'processing' && (
            <View style={styles.processingState}>
              <ActivityIndicator size="large" color="#22c55e" />
              <Text style={styles.processingText}>Processing your payment...</Text>
              <Text style={styles.processingSubtext}>Please do not close this screen</Text>
            </View>
          )}

          <View style={styles.footer}>
            <CheckIcon size={16} color="#22c55e" />
            <Text style={styles.footerText}>
              {paymentStep === 'success' ? 
                'Payment successful! Your booking is confirmed.' :
                'Secure payment • Instant confirmation • 24/7 support'
              }
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Paystack WebView Modal */}
      {showWebView && WebView && (
        <Modal
          visible={showWebView}
          animationType="slide"
          presentationStyle="fullScreen"
        >
          <SafeAreaView style={styles.webViewContainer}>
            <View style={styles.webViewHeader}>
              <Text style={styles.webViewTitle}>Secure Payment</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowWebView(false);
                  handlePaymentCancelled();
                }}
                style={styles.closeButton}
              >
                <CloseIcon size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            
            <WebView
              ref={webViewRef}
              source={{ html: generatePaystackHTML(paymentReference || '') }}
              style={styles.webView}
              onMessage={handleWebViewMessage}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              startInLoadingState={true}
              scalesPageToFit={true}
              allowsInlineMediaPlayback={true}
              mediaPlaybackRequiresUserAction={false}
              originWhitelist={['*']}
              mixedContentMode="compatibility"
              onLoadStart={() => console.log('WebView loading started')}
              onLoadEnd={() => console.log('WebView loading completed')}
              onError={(error) => {
                console.error('WebView error:', error);
                setShowWebView(false);
                handlePaymentError('Failed to load payment page');
              }}
              renderLoading={() => (
                <View style={styles.webViewLoading}>
                  <ActivityIndicator size="large" color="#22c55e" />
                  <Text style={styles.loadingText}>Loading secure payment...</Text>
                </View>
              )}
            />
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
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
    paddingTop: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  title: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 28,
    color: 'white',
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
    marginTop: 4,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  paymentCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  amountSection: {
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  amountLabel: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 8,
  },
  amountValue: {
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 36,
    color: '#22c55e',
    letterSpacing: -1,
  },
  bookingId: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
  },
  securityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  securityText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: '#16a34a',
    flex: 1,
  },
  paymentMethods: {
    marginBottom: 8,
  },
  methodsTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: '#1f2937',
    marginBottom: 16,
  },
  methodsList: {
    gap: 12,
  },
  methodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  methodText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: '#374151',
  },
  primaryButton: {
    backgroundColor: '#22c55e',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  primaryButtonText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 18,
    color: 'white',
    letterSpacing: 0.5,
  },
  secondaryButton: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  secondaryButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: '#374151',
  },
  confirmButton: {
    backgroundColor: '#f0fdf4',
    borderWidth: 2,
    borderColor: '#22c55e',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  confirmButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: '#16a34a',
  },
  processingState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: 'white',
    borderRadius: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  processingText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 18,
    color: '#1f2937',
    marginTop: 16,
  },
  processingSubtext: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: '#6b7280',
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  footerText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: '#16a34a',
    flex: 1,
  },
  
  // WebView Modal Styles
  webViewContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  webViewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#22c55e',
    padding: 16,
    paddingTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#16a34a',
  },
  webViewTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 18,
    color: 'white',
  },
  closeButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    padding: 8,
  },
  webView: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  webViewLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 16,
    color: '#6b7280',
    marginTop: 16,
  },
});