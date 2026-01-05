import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';

export interface ScheduledMessage {
  id: string;
  name: string;
  content: string;
  scheduledTime: string;
  isRecurring?: boolean;
  recurringTime?: string; // Store time as HH:MM format for daily recurring
  notificationId?: string;
}

const STORAGE_KEY = 'scheduledMessages';
const BACKGROUND_FETCH_TASK = 'background-fetch';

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

// Define background task for recurring notifications
TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  try {
    console.log('Background task running for recurring notifications');
    await processRecurringNotifications();
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('Background task error:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

async function processRecurringNotifications() {
  try {
    const messages = await getScheduledMessages();
    const now = new Date();
    
    for (const message of messages) {
      if (message.isRecurring && message.recurringTime) {
        const [hours, minutes] = message.recurringTime.split(':').map(Number);
        const scheduledTime = new Date();
        scheduledTime.setHours(hours, minutes, 0, 0);
        
        // If it's time for the notification (within 1 minute tolerance)
        const timeDiff = Math.abs(now.getTime() - scheduledTime.getTime());
        if (timeDiff <= 60000) { // 1 minute tolerance
          await sendNotification(message.name, message.content);
          
          // Schedule next occurrence
          await scheduleNextRecurringNotification(message);
        }
      }
    }
  } catch (error) {
    console.error('Error processing recurring notifications:', error);
  }
}

async function sendNotification(title: string, body: string) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { qrContent: body },
      },
      trigger: null, // Send immediately
    });
  } catch (error) {
    console.error('Error sending notification:', error);
  }
}

async function scheduleNextRecurringNotification(message: ScheduledMessage) {
  try {
    if (!message.recurringTime) return;
    
    const [hours, minutes] = message.recurringTime.split(':').map(Number);
    const nextTime = new Date();
    nextTime.setHours(hours, minutes, 0, 0);
    nextTime.setDate(nextTime.getDate() + 1);
    
    // Cancel existing notification if any
    if (message.notificationId) {
      await Notifications.cancelScheduledNotificationAsync(message.notificationId);
    }
    
    // Schedule next notification
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: message.name,
        body: `Link: ${message.content}`,
        data: { qrContent: message.content },
      },
      trigger: nextTime as any,
    });
    
    // Update the message with new notification ID
    await updateNotificationId(message.id, notificationId);
    
  } catch (error) {
    console.error('Error scheduling next recurring notification:', error);
  }
}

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
    
    if (status === 'granted') {
      console.log('Notification permissions granted, scheduling notification...');
      try {
        if (isRecurring) {
          // For recurring notifications, schedule the next occurrence
          const [hours, minutes] = [scheduledTime.getHours(), scheduledTime.getMinutes()];
          const nextTime = new Date();
          nextTime.setHours(hours, minutes, 0, 0);
          
          // If the time has already passed today, schedule for tomorrow
          if (nextTime <= new Date()) {
            nextTime.setDate(nextTime.getDate() + 1);
          }
          
          console.log('Scheduling recurring notification for:', nextTime);
          
          notificationId = await Notifications.scheduleNotificationAsync({
            content: {
              title: name,
              body: `Link: ${content}`,
              data: { qrContent: content },
            },
            trigger: nextTime as any,
          });
          
          console.log('Recurring notification scheduled with ID:', notificationId);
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
    };

    const existingMessages = await getScheduledMessages();
    console.log('Existing messages before save:', existingMessages.length);
    const updatedMessages = [...existingMessages, message];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedMessages));
    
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

async function updateNotificationId(messageId: string, notificationId: string): Promise<void> {
  try {
    const messages = await getScheduledMessages();
    const messageIndex = messages.findIndex(msg => msg.id === messageId);
    
    if (messageIndex !== -1) {
      messages[messageIndex].notificationId = notificationId;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
  } catch (error) {
    console.error('Error updating notification ID:', error);
  }
}

// Initialize background fetch and recurring schedules on app start
export async function initializeRecurringSchedules(): Promise<void> {
  try {
    // Register background fetch task
    await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
      minimumInterval: 15 * 60, // 15 minutes minimum
      stopOnTerminate: false,
      startOnBoot: true,
    });
    
    // Set background fetch options
    await BackgroundFetch.setMinimumIntervalAsync(15 * 60);
    
    // Process any pending recurring notifications
    await processRecurringNotifications();
    
    console.log('Recurring schedules initialized successfully');
  } catch (error) {
    console.error('Error initializing recurring schedules:', error);
  }
}

// Function to manually trigger recurring notification processing
export async function manualProcessRecurringNotifications(): Promise<void> {
  await processRecurringNotifications();
}

// Test function to send a notification immediately (for testing)
export async function testNotification(title: string = 'Test', body: string = 'This is a test notification'): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { qrContent: body },
      },
      trigger: null, // Send immediately
    });
    console.log('Test notification sent successfully');
  } catch (error) {
    console.error('Error sending test notification:', error);
  }
}