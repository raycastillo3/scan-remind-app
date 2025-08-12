import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ScheduledMessage {
  id: string;
  name: string;
  content: string;
  scheduledTime: string;
  isRecurring?: boolean;
  recurringTime?: string; // Store time as HH:MM format for daily recurring
  notificationId?: string;
  recurringIntervalId?: NodeJS.Timeout; // For recurring interval
}

const STORAGE_KEY = 'scheduledMessages';
const activeIntervals = new Map<string, NodeJS.Timeout>();

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function checkNotificationPermissions(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    console.log('Current notification permission status:', status);
    return status === 'granted';
  } catch (error) {
    console.error('Error checking notification permissions:', error);
    return false;
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    console.log('Notification permission request result:', status);
    return status === 'granted';
  } catch (error) {
    console.error('Error requesting notification permissions:', error);
    return false;
  }
}

export async function scheduleMessage(
  content: string, 
  scheduledTime: Date, 
  isRecurring: boolean = false,
  name: string = 'QR Reminder'
): Promise<void> {
  console.log('scheduleMessage called with:', { content, scheduledTime, isRecurring, name });
  try {
    // Request notification permissions
    const { status } = await Notifications.requestPermissionsAsync();
    console.log('Notification permission status:', status);
    
    let notificationId: string | undefined;
    let recurringIntervalId: NodeJS.Timeout | undefined;
    
    if (status === 'granted') {
      console.log('Notification permissions granted, scheduling notification...');
      try {
        if (isRecurring) {
          // Set up recurring notification scheduling
          const now = new Date();
          const baseTime = new Date(scheduledTime);
          
          // Calculate next occurrence
          let nextOccurrence = new Date(baseTime);
          if (nextOccurrence <= now) {
            nextOccurrence.setDate(nextOccurrence.getDate() + 1);
          }
          
          console.log('Scheduling recurring notification for:', nextOccurrence);
          
          // Schedule the first notification
          notificationId = await Notifications.scheduleNotificationAsync({
            content: {
              title: name,
              body: `Link: ${content}`,
              data: { qrContent: content },
            },
            trigger: nextOccurrence as any,
          });
          
          console.log('Recurring notification scheduled with ID:', notificationId);
          
          // Set up interval for future notifications (24 hours = 86400000 ms)
          const scheduleNext = async () => {
            const nextTime = new Date();
            nextTime.setHours(baseTime.getHours(), baseTime.getMinutes(), 0, 0);
            nextTime.setDate(nextTime.getDate() + 1);
            
            try {
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: name,
                  body: `Link: ${content}`,
                  data: { qrContent: content },
                },
                trigger: nextTime as any,
              });
            } catch (error) {
              console.warn('Failed to schedule recurring notification:', error);
            }
          };
          
          // Start the recurring interval
          recurringIntervalId = setInterval(scheduleNext, 86400000) as unknown as NodeJS.Timeout; // 24 hours
        } else {
          // Single notification
          const now = new Date();
          const minScheduleTime = new Date(now.getTime() + 5000);
          const actualScheduleTime = scheduledTime > minScheduleTime ? scheduledTime : minScheduleTime;
          
          console.log('Scheduling single notification for:', actualScheduleTime);
          
          notificationId = await Notifications.scheduleNotificationAsync({
            content: {
              title: name,
              body: `Link: ${content}`,
              data: { qrContent: content },
            },
            trigger: actualScheduleTime as any,
          });
          
          console.log('Single notification scheduled with ID:', notificationId);
        }
      } catch (notificationError) {
        console.error('Failed to schedule notification:', notificationError);
      }
    } else {
      console.warn('Notification permissions not granted, saving message without notification');
    }

    // Save to local storage
    const message: ScheduledMessage = {
      id: Date.now().toString(),
      name,
      content,
      scheduledTime: scheduledTime.toISOString(),
      isRecurring,
      recurringTime: isRecurring ? `${scheduledTime.getHours().toString().padStart(2, '0')}:${scheduledTime.getMinutes().toString().padStart(2, '0')}` : undefined,
      notificationId,
      recurringIntervalId,
    };

    const existingMessages = await getScheduledMessages();
    console.log('Existing messages before save:', existingMessages.length);
    const updatedMessages = [...existingMessages, message];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedMessages));
    
    // Store the interval reference for cleanup
    if (recurringIntervalId) {
      activeIntervals.set(message.id, recurringIntervalId);
    }
    
    console.log('Message saved successfully. Total messages:', updatedMessages.length);
  } catch (error) {
    console.error('Error scheduling message:', error);
    throw new Error('Failed to save scheduled message. Please check your device permissions and try again.');
  }
}

export async function getScheduledMessages(): Promise<ScheduledMessage[]> {
  try {
    const messagesJson = await AsyncStorage.getItem(STORAGE_KEY);
    if (!messagesJson) return [];
    
    const messages = JSON.parse(messagesJson);
    
    // Add default names for existing messages that don't have a name field
    const messagesWithNames = messages.map((message: any) => {
      if (!message.name) {
        return {
          ...message,
          name: 'QR Reminder'
        };
      }
      return message;
    });
    
    return messagesWithNames;
  } catch (error) {
    console.error('Error loading scheduled messages:', error);
    return [];
  }
}

export async function deleteScheduledMessage(id: string): Promise<void> {
  try {
    const messages = await getScheduledMessages();
    const messageToDelete = messages.find(msg => msg.id === id);
    
    // Cancel notifications
    if (messageToDelete?.notificationId) {
      await Notifications.cancelScheduledNotificationAsync(messageToDelete.notificationId);
    }
    
    // Clear recurring interval
    const intervalId = activeIntervals.get(id);
    if (intervalId) {
      clearInterval(intervalId);
      activeIntervals.delete(id);
    }

    const updatedMessages = messages.filter(msg => msg.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedMessages));
  } catch (error) {
    console.error('Error deleting scheduled message:', error);
    throw error;
  }
}

export async function clearAllScheduledMessages(): Promise<void> {
  try {
    // Cancel all scheduled notifications
    await Notifications.cancelAllScheduledNotificationsAsync();
    
    // Clear all recurring intervals
    activeIntervals.forEach((intervalId) => {
      clearInterval(intervalId);
    });
    activeIntervals.clear();
    
    // Clear storage
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing scheduled messages:', error);
    throw error;
  }
}

export async function updateMessageName(id: string, newName: string): Promise<void> {
  try {
    const messages = await getScheduledMessages();
    const messageIndex = messages.findIndex(msg => msg.id === id);
    
    if (messageIndex === -1) {
      throw new Error('Message not found');
    }
    
    const updatedMessage = { ...messages[messageIndex], name: newName };
    messages[messageIndex] = updatedMessage;
    
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch (error) {
    console.error('Error updating message name:', error);
    throw error;
  }
}

// Initialize active intervals on app start
export async function initializeRecurringSchedules(): Promise<void> {
  try {
    const messages = await getScheduledMessages();
    
    messages.forEach((message) => {
      if (message.isRecurring && message.recurringTime) {
        const [hours, minutes] = message.recurringTime.split(':').map(Number);
        
        const scheduleNext = async () => {
          const nextTime = new Date();
          nextTime.setHours(hours, minutes, 0, 0);
          nextTime.setDate(nextTime.getDate() + 1);
          
          try {
            await Notifications.scheduleNotificationAsync({
              content: {
                title: 'Daily QR Reminder',
                body: `Link: ${message.content}`,
                data: { qrContent: message.content },
              },
              trigger: nextTime as any,
            });
          } catch (error) {
            console.warn('Failed to schedule recurring notification:', error);
          }
        };
        
        const intervalId = setInterval(scheduleNext, 86400000) as unknown as NodeJS.Timeout;
        activeIntervals.set(message.id, intervalId);
      }
    });
  } catch (error) {
    console.error('Error initializing recurring schedules:', error);
  }
}