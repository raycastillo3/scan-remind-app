import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Linking,
  Animated,
  Dimensions,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MessageSquare, Clock, CircleCheck as CheckCircle, ExternalLink, Repeat, Trash2, Settings, Edit3 } from 'lucide-react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { getScheduledMessages, deleteScheduledMessage, updateMessageName, ScheduledMessage } from '@/utils/messageScheduler';
import AboutModal from '@/components/AboutModal';

const { width: screenWidth } = Dimensions.get('window');
const DELETE_THRESHOLD = -100;

export default function ScheduleTab() {
  const [messages, setMessages] = useState<ScheduledMessage[]>([]);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [editingMessage, setEditingMessage] = useState<ScheduledMessage | null>(null);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    loadMessages();
    
    // Load messages when component mounts
  }, []);

  // Also reload when component mounts or when coming back to this tab
  useEffect(() => {
    const interval = setInterval(loadMessages, 1000); // Refresh every second
    return () => clearInterval(interval);
  }, []);

  const loadMessages = async () => {
    try {
      const scheduledMessages = await getScheduledMessages();
      console.log('Loaded messages:', scheduledMessages); // Debug log
      setMessages(scheduledMessages);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleEditName = (message: ScheduledMessage) => {
    setEditingMessage(message);
    setEditName(message.name);
  };

  const handleSaveName = async () => {
    if (!editingMessage || !editName.trim()) {
      return;
    }

    try {
      await updateMessageName(editingMessage.id, editName.trim());
      setEditingMessage(null);
      setEditName('');
      loadMessages();
    } catch (error) {
      Alert.alert('Error', 'Failed to update message name. Please try again.');
    }
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
    setEditName('');
  };

  const handleDeleteMessage = (id: string) => {
    Alert.alert(
      'Delete Message',
      'Are you sure you want to delete this scheduled message?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteScheduledMessage(id);
              loadMessages();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete message. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleContentPress = async (content: string) => {
    // Check if content is a URL (more comprehensive pattern)
    const urlPattern = /^(https?:\/\/|www\.|ftp:\/\/|mailto:|tel:|sms:)/i;
    if (urlPattern.test(content)) {
      try {
        let url = content;
        if (content.startsWith('www.')) {
          url = `https://${content}`;
        }
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
        } else {
          Alert.alert('Cannot Open Link', `Unable to open: ${content}`);
        }
      } catch (error) {
        Alert.alert('Error', `Failed to open link: ${error}`);
      }
    } else {
      // For non-URLs, show the full content
      Alert.alert('QR Code Content', content, [
        { text: 'Copy', onPress: () => {
          // Note: Clipboard is not available in web environment
          console.log('Content to copy:', content);
        }},
        { text: 'OK' }
      ]);
    }
  };

  const getContentPreview = (content: string) => {
    // Show a preview of the content with type indication
    const urlPattern = /^(https?:\/\/|www\.|ftp:\/\/)/i;
    const emailPattern = /^mailto:/i;
    const phonePattern = /^tel:/i;
    const smsPattern = /^sms:/i;
    
    if (urlPattern.test(content)) {
      return { type: '🌐', preview: content };
    } else if (emailPattern.test(content)) {
      return { type: '📧', preview: content.replace('mailto:', '') };
    } else if (phonePattern.test(content)) {
      return { type: '📞', preview: content.replace('tel:', '') };
    } else if (smsPattern.test(content)) {
      return { type: '💬', preview: content.replace('sms:', '') };
    } else {
      return { type: '📄', preview: content };
    }
  };

  const renderMessage = ({ item }: { item: ScheduledMessage }) => {
    const translateX = new Animated.Value(0);
    
    const isPast = new Date(item.scheduledTime) < new Date();
    const formattedTime = item.isRecurring 
      ? `Daily at ${item.recurringTime || new Date(item.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      : new Date(item.scheduledTime).toLocaleString();
    
    const contentInfo = getContentPreview(item.content);
    const urlPattern = /^(https?:\/\/|www\.|ftp:\/\/)/i;

    const onGestureEvent = Animated.event(
      [{ nativeEvent: { translationX: translateX } }],
      { useNativeDriver: true }
    );

    const onHandlerStateChange = (event: any) => {
      if (event.nativeEvent.state === State.END) {
        const { translationX } = event.nativeEvent;
        
        if (translationX < DELETE_THRESHOLD) {
          // Animate to delete position and then delete
          Animated.timing(translateX, {
            toValue: -screenWidth,
            duration: 200,
            useNativeDriver: true,
          }).start(() => {
            handleDeleteMessage(item.id);
          });
        } else {
          // Snap back to original position
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      }
    };

    return (
      <View style={styles.messageContainer}>
        <View style={styles.deleteBackground}>
          <View style={styles.deleteAction}>
            <Trash2 size={24} color="#FFFFFF" strokeWidth={2} />
            <Text style={styles.deleteText}>Delete</Text>
          </View>
        </View>
        <PanGestureHandler
          onGestureEvent={onGestureEvent}
          onHandlerStateChange={onHandlerStateChange}
          activeOffsetX={[-10, 10]}
        >
          <Animated.View 
            style={[
              styles.messageCard,
              {
                transform: [{ translateX }]
              }
            ]}
          >
            <View style={styles.messageHeader}>
              <View style={styles.messageIcon}>
                {item.isRecurring ? (
                  <Repeat size={20} color="#FF9500" strokeWidth={2} />
                ) : isPast ? (
                  <CheckCircle size={20} color="#34C759" strokeWidth={2} />
                ) : (
                  <Clock size={20} color="#007AFF" strokeWidth={2} />
                )}
              </View>
              <View style={styles.messageInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.messageName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <TouchableOpacity 
                    style={styles.editButton}
                    onPress={() => handleEditName(item)}
                  >
                    <Edit3 size={16} color="#007AFF" strokeWidth={2} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.messageStatus}>
                  {item.isRecurring ? 'Daily Reminder' : isPast ? 'Sent' : 'Scheduled'}
                </Text>
                <Text style={styles.messageTime}>{formattedTime}</Text>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.messageContent}
              onPress={() => handleContentPress(item.content)}
              activeOpacity={0.7}
            >
              <MessageSquare size={16} color="#8E8E93" strokeWidth={2} />
              <View style={styles.messageTextContainer}>
                <Text style={styles.contentType}>{contentInfo.type}</Text>
                <Text style={styles.messageText} numberOfLines={2}>
                  {contentInfo.preview}
                </Text>
                {urlPattern.test(item.content) && (
                  <ExternalLink size={14} color="#007AFF" strokeWidth={2} style={styles.linkIcon} />
                )}
              </View>
            </TouchableOpacity>
          </Animated.View>
        </PanGestureHandler>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <MessageSquare size={64} color="#C6C6C8" strokeWidth={1.5} />
      <Text style={styles.emptyTitle}>No Scheduled Messages</Text>
      <Text style={styles.emptyText}>
        Scan a QR code and schedule it to see messages here
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Scheduled Messages</Text>
            <Text style={styles.headerSubtitle}>
              {messages.length} message{messages.length !== 1 ? 's' : ''}
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.settingsButton}
            onPress={() => setShowSettingsModal(true)}
          >
            <Settings size={24} color="#007AFF" strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />

      <AboutModal 
        isVisible={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
      />



      {/* Edit Name Modal */}
      <Modal
        visible={editingMessage !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCancelEdit}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Message Name</Text>
            <TextInput
              style={styles.nameInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter message name"
              placeholderTextColor="#8E8E93"
              autoFocus={true}
              maxLength={50}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={handleCancelEdit}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveName}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F23',
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: '#0F0F23',
    borderBottomWidth: 1,
    borderBottomColor: '#FF6B9D',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  settingsButton: {
    padding: 8,
    marginTop: -4,
    marginRight: -8,
  },
  listContainer: {
    padding: 16,
    flexGrow: 1,
  },
  messageContainer: {
    marginBottom: 12,
    position: 'relative',
  },
  deleteBackground: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 100,
    backgroundColor: '#FF4757',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteAction: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  messageCard: {
    backgroundColor: '#1A1A2E',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FF6B9D',
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  messageIcon: {
    marginRight: 12,
  },
  messageInfo: {
    flex: 1,
  },
  messageStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF6B9D',
    marginBottom: 2,
  },
  messageTime: {
    fontSize: 13,
    color: '#4ECDC4',
  },
  messageContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  messageTextContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  contentType: {
    fontSize: 16,
    marginRight: 8,
    minWidth: 20,
    textAlign: 'center',
  },
  messageText: {
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 20,
    flex: 1,
  },
  linkIcon: {
    marginLeft: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FF6B9D',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#4ECDC4',
    textAlign: 'center',
    lineHeight: 22,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  messageName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6B9D',
    flex: 1,
    marginRight: 8,
  },
  editButton: {
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  modalContent: {
    backgroundColor: '#1A1A2E',
    borderRadius: 12,
    padding: 24,
    width: '80%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF6B9D',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FF6B9D',
    marginBottom: 16,
  },
  nameInput: {
    width: '100%',
    height: 50,
    borderColor: '#FF6B9D',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 20,
    backgroundColor: '#0F0F23',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  cancelButton: {
    backgroundColor: '#2C2C44',
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  cancelButtonText: {
    color: '#4ECDC4',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#FF6B9D',
    borderWidth: 1,
    borderColor: '#FF6B9D',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});