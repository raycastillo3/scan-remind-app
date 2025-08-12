import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, ExternalLink, Shield } from 'lucide-react-native';
import { router } from 'expo-router';

interface AboutModalProps {
  isVisible: boolean;
  onClose: () => void;
}

export default function AboutModal({ isVisible, onClose }: AboutModalProps) {
  const handleLinkedInPress = async () => {
    try {
      const supported = await Linking.canOpenURL('https://www.linkedin.com/');
      if (supported) {
        await Linking.openURL('https://www.linkedin.com/');
      } else {
        Alert.alert('Cannot Open Link', 'Unable to open LinkedIn');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open LinkedIn');
    }
  };
  
  const handleBuyMeACoffeePress = async () => {
    try {
      const supported = await Linking.canOpenURL('https://buymeacoffee.com/raycastillo');
      if (supported) {
        await Linking.openURL('https://buymeacoffee.com/raycastillo');
      } else {
        Alert.alert('Cannot Open Link', 'Unable to open Buy Me a Coffee');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open Buy Me a Coffee');
    }
  };

  const handleDonatePress = useCallback(async () => {
    try {
      const supported = await Linking.canOpenURL('https://www.paypal.com/donate/?business=F3TKR6SRWRKRJ&no_recurring=0&item_name=Thank+you+for+your+support%21+&currency_code=USD');
      if (supported) {
        await Linking.openURL('https://www.paypal.com/donate/?business=F3TKR6SRWRKRJ&no_recurring=0&item_name=Thank+you+for+your+support%21+&currency_code=USD');
      } else {
        Alert.alert('Cannot Open Link', 'Unable to open paypal');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open paypal');
    }
  }, []);

  const handlePrivacyPress = () => {
    onClose(); // Close the about modal
    router.push('/privacy'); // Navigate to privacy screen
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity 
            onPress={onClose} 
            style={styles.closeButton}
          >
            <X size={24} color="#FF6B9D" strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>About</Text>
          <TouchableOpacity 
            onPress={handlePrivacyPress}
            style={styles.privacyButton}
          >
            <View style={styles.privacyButtonContent}>
              <Shield size={20} color="#4ECDC4" strokeWidth={2} />
              <Text style={styles.privacyButtonText}>Privacy</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.aboutContent}>
          <View style={styles.appInfoSection}>
            <Text style={styles.appTitle}>QR Scanner & Reminder</Text>
            <Text style={styles.appVersion}>Version 1.0.0</Text>
            <Text style={styles.appDescription}>
              Scan QR codes and schedule them to be sent as notifications at your preferred time. 
              Set up daily reminders or one-time messages with ease. 
              To provide feedback, please contact me on my email: rcastillo33221@gmail.com
              subject: `QR Scanner & Reminder Feedback`
            </Text>
          </View>

          <View style={styles.developerSection}>
            <Text style={styles.developerTitle}>Developer</Text>
            <View style={styles.developerInfo}>
              <Text style={styles.developerName}>Raymond Castillo</Text>
              <View style={styles.developerLinks}>             
                <TouchableOpacity 
                  style={styles.linkButton}
                  onPress={handleLinkedInPress}
                >
                  <Text style={styles.linkText}>LinkedIn</Text>
                  <ExternalLink size={14} color="#FF6B9D" strokeWidth={2} />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.linkButton}
                  onPress={handleDonatePress}
                >
                  <Text style={styles.linkText}>Donate</Text>
                  <ExternalLink size={14} color="#FF6B9D" strokeWidth={2} />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.linkButton}
                  onPress={handleBuyMeACoffeePress}
                >
                  <Text style={styles.linkText}>Buy Me a Coffee</Text>
                  <ExternalLink size={14} color="#FF6B9D" strokeWidth={2} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.copyrightSection}>
            <Text style={styles.copyrightTitle}>Copyright</Text>
            <Text style={styles.copyrightText}>
              © 2025 QR Scanner & Reminder. All rights reserved.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
  privacyButton: {
    padding: 4,
  },
  privacyButtonContent: {
    alignItems: 'center',
  },
  privacyButtonText: {
    fontSize: 10,
    color: '#4ECDC4',
    fontWeight: '500',
    marginTop: 2,
  },
  aboutContent: {
    flex: 1,
    padding: 24,
  },
  appInfoSection: {
    backgroundColor: '#1A1A2E',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FF6B9D',
  },
  appTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FF6B9D',
    marginBottom: 4,
  },
  appVersion: {
    fontSize: 14,
    color: '#4ECDC4',
    marginBottom: 12,
  },
  appDescription: {
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 20,
  },
  developerSection: {
    backgroundColor: '#1A1A2E',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  developerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ECDC4',
    marginBottom: 12,
  },
  developerInfo: {
    alignItems: 'flex-start',
  },
  developerName: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '500',
    marginBottom: 12,
  },
  developerLinks: {
    flexDirection: 'column',
    gap: 8,
    width: '100%',
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0F0F23',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF6B9D',
    width: '100%',
  },
  linkText: {
    fontSize: 14,
    color: '#FF6B9D',
    fontWeight: '500',
  },
  copyrightSection: {
    backgroundColor: '#1A1A2E',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FF6B9D',
  },
  copyrightTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6B9D',
    marginBottom: 8,
  },
  copyrightText: {
    fontSize: 14,
    color: '#4ECDC4',
    lineHeight: 18,
  },
});