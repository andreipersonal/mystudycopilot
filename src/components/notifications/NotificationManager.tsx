'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, BellOff, Clock, Settings } from 'lucide-react';
import { requestNotifications, subscribeToPush } from '@/lib/pwa';
import { useAuth } from '@/contexts/AuthContext';

interface NotificationManagerProps {
  className?: string;
}

interface StudyReminder {
  id: string;
  title: string;
  time: string;
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'custom';
}

export function NotificationManager({ className }: NotificationManagerProps) {
  const { user } = useAuth();

  // Early return must be moved after all hooks
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [studyReminders, setStudyReminders] = useState<StudyReminder[]>([
    {
      id: '1',
      title: 'Daily Study Session',
      time: '09:00',
      enabled: false,
      frequency: 'daily'
    },
    {
      id: '2',
      title: 'Review Flashcards',
      time: '18:00',
      enabled: false,
      frequency: 'daily'
    },
    {
      id: '3',
      title: 'Weekly Progress Check',
      time: '10:00',
      enabled: false,
      frequency: 'weekly'
    }
  ]);

  useEffect(() => {
    // Check current notification permission
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }

    // Load user's notification preferences
    loadNotificationPreferences();
  }, [user]);

  const loadNotificationPreferences = async () => {
    try {
      // In a real app, this would load from the backend
      const savedPreferences = localStorage.getItem('study-reminders');
      if (savedPreferences) {
        setStudyReminders(JSON.parse(savedPreferences));
      }
    } catch (error) {
      console.error('Failed to load notification preferences:', error);
    }
  };

  const saveNotificationPreferences = async (reminders: StudyReminder[]) => {
    try {
      // In a real app, this would save to the backend
      localStorage.setItem('study-reminders', JSON.stringify(reminders));
      setStudyReminders(reminders);
    } catch (error) {
      console.error('Failed to save notification preferences:', error);
    }
  };

  const handleRequestPermission = async () => {
    try {
      const permission = await requestNotifications();
      if (permission) {
        setNotificationPermission(permission);

        if (permission === 'granted') {
          // Subscribe to push notifications
          const subscription = await subscribeToPush();
          if (subscription) {
            setIsSubscribed(true);
            // Send subscription to backend
            await sendSubscriptionToBackend(subscription);
          }
        }
      }
    } catch (error) {
      console.error('Failed to request notification permission:', error);
    }
  };

  const sendSubscriptionToBackend = async (subscription: PushSubscription) => {
    try {
      // In a real app, send this to your backend
      const response = await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subscription,
          userId: user?.id,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save subscription');
      }
    } catch (error) {
      console.error('Failed to send subscription to backend:', error);
    }
  };

  const toggleReminder = async (reminderId: string) => {
    const updatedReminders = studyReminders.map(reminder =>
      reminder.id === reminderId
        ? { ...reminder, enabled: !reminder.enabled }
        : reminder
    );

    await saveNotificationPreferences(updatedReminders);

    // Schedule or cancel the reminder
    if (notificationPermission === 'granted') {
      const reminder = updatedReminders.find(r => r.id === reminderId);
      if (reminder?.enabled) {
        await scheduleReminder(reminder);
      } else {
        await cancelReminder(reminderId);
      }
    }
  };

  const scheduleReminder = async (reminder: StudyReminder) => {
    try {
      // In a real app, this would schedule the reminder on the backend
      console.log('Scheduling reminder:', reminder);
      
      // For demo purposes, show a test notification
      if (Notification.permission === 'granted') {
        new Notification(`StudyCopilot Reminder: ${reminder.title}`, {
          body: `Time for your ${reminder.title.toLowerCase()}!`,
          icon: '/logo-192.png',
          badge: '/logo-192.png',
        });
      }
    } catch (error) {
      console.error('Failed to schedule reminder:', error);
    }
  };

  const cancelReminder = async (reminderId: string) => {
    try {
      // In a real app, this would cancel the reminder on the backend
      console.log('Cancelling reminder:', reminderId);
    } catch (error) {
      console.error('Failed to cancel reminder:', error);
    }
  };

  const updateReminderTime = async (reminderId: string, newTime: string) => {
    const updatedReminders = studyReminders.map(reminder =>
      reminder.id === reminderId
        ? { ...reminder, time: newTime }
        : reminder
    );

    await saveNotificationPreferences(updatedReminders);
  };

  if (!user) {
    return null; // Only show for authenticated users
  }

  return (
    <Card className={`border-teal-500/20 bg-black/90 backdrop-blur-sm ${className}`}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-teal-400" />
          <CardTitle className="text-white">Study Reminders</CardTitle>
        </div>
        <CardDescription className="text-gray-300">
          Set up notifications to stay on track with your learning goals.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Permission Status */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-gray-800/50">
          <div className="flex items-center gap-2">
            {notificationPermission === 'granted' ? (
              <Bell className="h-4 w-4 text-green-400" />
            ) : (
              <BellOff className="h-4 w-4 text-gray-400" />
            )}
            <span className="text-sm text-white">
              Notifications: {notificationPermission === 'granted' ? 'Enabled' : 'Disabled'}
            </span>
          </div>
          {notificationPermission !== 'granted' && (
            <Button
              onClick={handleRequestPermission}
              size="sm"
              className="bg-teal-600 hover:bg-teal-700 text-white"
            >
              Enable
            </Button>
          )}
        </div>

        {/* Study Reminders */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-white flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Study Reminders
          </h4>
          
          {studyReminders.map((reminder) => (
            <div
              key={reminder.id}
              className="flex items-center justify-between p-3 rounded-lg bg-gray-800/50"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-white">{reminder.title}</span>
                  <span className="text-xs text-gray-400 bg-gray-700 px-2 py-1 rounded">
                    {reminder.frequency}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="time"
                    value={reminder.time}
                    onChange={(e) => updateReminderTime(reminder.id, e.target.value)}
                    className="text-xs bg-gray-700 text-white border border-gray-600 rounded px-2 py-1"
                    disabled={!reminder.enabled}
                  />
                </div>
              </div>
              
              <Button
                onClick={() => toggleReminder(reminder.id)}
                variant={reminder.enabled ? "default" : "outline"}
                size="sm"
                className={
                  reminder.enabled
                    ? "bg-teal-600 hover:bg-teal-700 text-white"
                    : "border-gray-600 text-gray-300 hover:bg-gray-800"
                }
                disabled={notificationPermission !== 'granted'}
              >
                {reminder.enabled ? 'On' : 'Off'}
              </Button>
            </div>
          ))}
        </div>

        {notificationPermission !== 'granted' && (
          <div className="text-xs text-gray-400 text-center">
            Enable notifications to use study reminders
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default NotificationManager;