import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { router } from 'expo-router';

export default function PrivacyScreen() {
  const handleBackPress = () => {
    router.back(); // Go back to the previous screen
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={handleBackPress}
          style={styles.backButton}
        >
          <X size={24} color="#FF6B9D" strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.privacySection}>
          <Text style={styles.privacyTitle}>Privacy Policy for Scan & Remind</Text>
          <Text style={styles.privacyDate}>Last updated: August 1, 2025</Text>
          
          <Text style={styles.privacyParagraph}>
            At Scan & Remind, your privacy is important to us. This Privacy Policy explains how we collect, use, and protect your information when you use our mobile application.
          </Text>

          <Text style={styles.privacySubtitle}>1. Information We Collect</Text>
          <Text style={styles.privacyParagraph}>
            Scan & Remind is designed to operate with minimal data collection. However, to provide core functionality, we may collect the following:
          </Text>

          <Text style={styles.privacySubtitle}>a. QR Code Data</Text>
          <Text style={styles.privacyParagraph}>
            When you scan a QR code using our app, the data embedded in the QR code is stored locally on your device to be used as a reminder. We do not transmit or store QR code content on our servers.
          </Text>

          <Text style={styles.privacySubtitle}>b. Reminder Scheduling</Text>
          <Text style={styles.privacyParagraph}>
            Your reminders are created based on scanned QR code content. These reminders are stored on your device and used to send you daily notifications.
          </Text>

          <Text style={styles.privacySubtitle}>c. Device Information (Limited)</Text>
          <Text style={styles.privacyParagraph}>
            We may collect anonymized diagnostic data (e.g., app crashes, usage statistics) through your device's operating system (such as Apple's App Analytics or Google Play Services) to help improve the app's performance.
          </Text>

          <Text style={styles.privacySubtitle}>2. How We Use Your Information</Text>
          <Text style={styles.privacyParagraph}>
            We use your information only for the following purposes:
          </Text>
          <Text style={styles.privacyParagraph}>
            • To create and send daily reminders based on QR codes you scan.
          </Text>
          <Text style={styles.privacyParagraph}>
            • To improve app performance and fix bugs through anonymized usage analytics.
          </Text>

          <Text style={styles.privacySubtitle}>3. Data Storage and Security</Text>
          <Text style={styles.privacyParagraph}>
            • All QR code data and reminders are stored locally on your device.
          </Text>
          <Text style={styles.privacyParagraph}>
            • We do not collect or store personal data such as names, emails, phone numbers, or location.
          </Text>
          <Text style={styles.privacyParagraph}>
            • We implement reasonable security measures to prevent unauthorized access to your local data.
          </Text>

          <Text style={styles.privacySubtitle}>4. Sharing of Information</Text>
          <Text style={styles.privacyParagraph}>
            We do not sell, trade, or share your data with third parties. No personal or QR code data is transmitted off your device.
          </Text>

          <Text style={styles.privacySubtitle}>5. Children's Privacy</Text>
          <Text style={styles.privacyParagraph}>
            Scan & Remind is not intended for use by children under the age of 13. We do not knowingly collect any data from children.
          </Text>

          <Text style={styles.privacySubtitle}>6. Your Consent</Text>
          <Text style={styles.privacyParagraph}>
            By using the app, you consent to this Privacy Policy.
          </Text>

          <Text style={styles.privacySubtitle}>7. Changes to This Policy</Text>
          <Text style={styles.privacyParagraph}>
            We may update this Privacy Policy from time to time. If changes are made, we will notify you by updating the date at the top of this page. Continued use of the app after changes indicates your acceptance of the revised policy.
          </Text>

          <Text style={styles.privacySubtitle}>8. Contact Us</Text>
          <Text style={styles.privacyParagraph}>
            If you have any questions about this Privacy Policy or how your data is handled, please contact us at:
          </Text>
          <Text style={styles.privacyContact}>
            rcastillo33221@gmail.com
          </Text>
          <Text style={styles.privacyParagraph}>
            email subject "Scan & Remind Policy"
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F23',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#FF6B9D',
    backgroundColor: '#1A1A2E',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FF6B9D',
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  privacySection: {
    backgroundColor: '#1A1A2E',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FF6B9D',
  },
  privacyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FF6B9D',
    marginBottom: 8,
  },
  privacyDate: {
    fontSize: 14,
    color: '#4ECDC4',
    marginBottom: 16,
  },
  privacySubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6B9D',
    marginTop: 16,
    marginBottom: 8,
  },
  privacyParagraph: {
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 20,
    marginBottom: 8,
  },
  privacyContact: {
    fontSize: 14,
    color: '#4ECDC4',
    fontWeight: '500',
    marginBottom: 4,
  },
}); 