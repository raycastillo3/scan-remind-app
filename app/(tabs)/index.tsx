import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  Platform,
  Switch,
  TextInput,
} from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, X, MessageSquare, Repeat } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import DateTimePicker from '@react-native-community/datetimepicker';
import { scheduleMessage, checkNotificationPermissions, requestNotificationPermissions } from '@/utils/messageScheduler';

export default function ScannerTab() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isRecurring, setIsRecurring] = useState(false);
  const [isScanning, setIsScanning] = useState(true);
  const [messageName, setMessageName] = useState('');

  useEffect(() => {
    if (permission?.granted === false) {
      requestPermission();
    }
    
    // Check notification permissions on component mount
    checkNotificationPermissions();
  }, [permission]);

  const handleBarCodeScanned = ({ data }: BarcodeScanningResult) => {
    if (!isScanning) return;

    setIsScanning(false);
    setScannedData(data);
    
    console.log('QR Code scanned:', data); // Debug log
    
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    
    setShowScheduleModal(true);
  };

  const handleScheduleMessage = async () => {
    if (!scannedData) return;

    const name = messageName.trim() || 'QR Reminder';
    console.log('Scheduling message:', scannedData, 'at:', selectedDate, 'recurring:', isRecurring, 'name:', name);
    
    try {
      // Check notification permissions first
      const hasNotificationPermission = await checkNotificationPermissions();
      if (!hasNotificationPermission) {
        console.log('Requesting notification permissions...');
        const granted = await requestNotificationPermissions();
        if (!granted) {
          Alert.alert(
            'Notification Permission Required',
            'This app needs notification permissions to send you reminders. Please enable notifications in your device settings.',
            [{ text: 'OK' }]
          );
        }
      }
      
      await scheduleMessage(scannedData, selectedDate, isRecurring, name);
      
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      
      const messageType = isRecurring ? 'daily reminder' : 'message';
      const timeText = isRecurring 
        ? `daily at ${selectedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        : `at ${selectedDate.toLocaleString()}`;
      
      Alert.alert(
        `${isRecurring ? 'Daily Reminder' : 'Message'} Scheduled`,
        `Your QR code link will be sent ${timeText}`,
        [{ 
          text: 'OK', 
          onPress: () => {
            resetScanner();
            // Force a small delay to ensure the message is saved before navigating
            console.log('Message scheduled successfully, resetting scanner');
            setTimeout(() => {
              console.log('Message scheduled successfully');
            }, 100);
          }
        }]
      );
    } catch (error) {
      console.error('Scheduling error:', error);
      Alert.alert('Error', 'Failed to schedule reminder. Please try again.');
    }
  };

  const resetScanner = () => {
    setScannedData(null);
    setShowScheduleModal(false);
    setIsScanning(true);
    setSelectedDate(new Date());
    setIsRecurring(false);
    setMessageName('');
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading camera...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Camera size={64} color="#FF6B9D" strokeWidth={1.5} />
          <Text style={styles.permissionTitle}>Camera Access Required</Text>
          <Text style={styles.permissionText}>
            This app needs camera access to scan QR codes
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>QR Scanner</Text>
        <Text style={styles.headerSubtitle}>Point camera at QR code to scan</Text>
      </View>

      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          facing="back"
          onBarcodeScanned={isScanning ? handleBarCodeScanned : undefined}
          barcodeScannerSettings={{
            barcodeTypes: ['qr'],
          }}
        >
          <View style={styles.overlay}>
            <View style={styles.scanFrame}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
            </View>
            {isScanning && (
              <Text style={styles.scanText}>Align QR code within frame</Text>
            )}
          </View>
        </CameraView>
      </View>

      <Modal
        visible={showScheduleModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={resetScanner} style={styles.closeButton}>
              <X size={24} color="#FF6B9D" strokeWidth={2} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Schedule Message</Text>
            <View style={styles.placeholder} />
          </View>

          <View style={styles.modalContent}>
            <View style={styles.qrDataContainer}>
              <MessageSquare size={24} color="#34C759" strokeWidth={2} />
              <Text style={styles.qrDataLabel}>Scanned Content:</Text>
              <Text style={styles.qrDataText} numberOfLines={3}>
                {scannedData}
              </Text>
            </View>

            <View style={styles.nameContainer}>
              <Text style={styles.nameLabel}>Message Name:</Text>
              <TextInput
                style={styles.nameInput}
                value={messageName}
                onChangeText={setMessageName}
                placeholder="Enter a name for this reminder"
                placeholderTextColor="#8E8E93"
                maxLength={50}
              />
            </View>

            <View style={styles.timePickerContainer}>
              <Text style={styles.timePickerLabel}>Select delivery time:</Text>
              <DateTimePicker
                value={selectedDate}
                mode={isRecurring ? "time" : "datetime"}
                display="default"
                onChange={(event, date) => {
                  if (date) setSelectedDate(date);
                }}
                minimumDate={isRecurring ? undefined : new Date()}
                style={styles.datePicker}
              />
            </View>

            <View style={styles.recurringContainer}>
              <View style={styles.recurringHeader}>
                <Repeat size={20} color="#FF6B9D" strokeWidth={2} />
                <Text style={styles.recurringLabel}>Daily Reminder</Text>
              </View>
              <Switch
                value={isRecurring}
                onValueChange={setIsRecurring}
                trackColor={{ false: '#E5E5EA', true: '#007AFF' }}
                thumbColor="#FFFFFF"
              />
            </View>
            
            {isRecurring && (
              <View style={styles.recurringInfo}>
                <Text style={styles.recurringInfoText}>
                  This will send a daily reminder at the selected time until you remove it from the schedule
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.scheduleButton}
              onPress={handleScheduleMessage}
            >
              <Text style={styles.scheduleButtonText}>
                {isRecurring ? 'Set Daily Reminder' : 'Schedule Message'}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F23',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F0F23',
  },
  loadingText: {
    fontSize: 16,
    color: '#4ECDC4',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F0F23',
    padding: 32,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#FF6B9D',
    marginTop: 24,
    marginBottom: 8,
  },
  permissionText: {
    fontSize: 16,
    color: '#4ECDC4',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  permissionButton: {
    backgroundColor: '#FF6B9D',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    backgroundColor: '#1A1A2E',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#FF6B9D',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FF6B9D',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#4ECDC4',
  },
  cameraContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FF6B9D',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#FF6B9D',
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderBottomWidth: 0,
    borderRightWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  scanText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 32,
    textAlign: 'center',
    backgroundColor: 'rgba(255, 107, 157, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#0F0F23',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#FF6B9D',
    backgroundColor: '#1A1A2E',
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FF6B9D',
  },
  placeholder: {
    width: 32,
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  qrDataContainer: {
    backgroundColor: '#1A1A2E',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  qrDataLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ECDC4',
    marginBottom: 8,
    marginLeft: 32,
  },
  qrDataText: {
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 20,
    marginLeft: 32,
  },
  nameContainer: {
    backgroundColor: '#1A1A2E',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FF6B9D',
  },
  nameLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6B9D',
    marginBottom: 8,
    marginLeft: 32,
  },
  nameInput: {
    fontSize: 16,
    color: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF6B9D',
    backgroundColor: '#0F0F23',
  },
  timePickerContainer: {
    backgroundColor: '#1A1A2E',
    padding: 20,
    borderRadius: 12,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  timePickerLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ECDC4',
    marginBottom: 16,
  },
  datePicker: {
    alignSelf: 'center',
  },
  recurringContainer: {
    backgroundColor: '#1A1A2E',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#FF6B9D',
  },
  recurringHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recurringLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6B9D',
    marginLeft: 8,
  },
  recurringInfo: {
    backgroundColor: '#0F0F23',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  recurringInfoText: {
    fontSize: 14,
    color: '#4ECDC4',
    textAlign: 'center',
    lineHeight: 18,
  },
  scheduleButton: {
    backgroundColor: '#FF6B9D',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  scheduleButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});