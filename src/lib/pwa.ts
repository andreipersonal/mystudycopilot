// PWA utility functions for service worker registration and management

export interface PWAInstallPrompt {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: Event & {
      preventDefault(): void;
      prompt(): Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
  }
}

// PWA Manager class for handling PWA features
export class PWAManager {
  private registration: ServiceWorkerRegistration | null = null;
  private deferredPrompt: any = null;
  private _backgroundSyncManager: any = null;

  constructor() {
    this.setupBeforeInstallPrompt();
  }

  // Lazy load background sync manager only on client-side
  private get backgroundSyncManager() {
    if (!this._backgroundSyncManager && typeof window !== 'undefined') {
      const { backgroundSyncManager } = require('./background-sync');
      this._backgroundSyncManager = backgroundSyncManager;
    }
    return this._backgroundSyncManager;
  }

  // Setup before install prompt event listener
  private setupBeforeInstallPrompt(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this.deferredPrompt = e;
        console.log('PWA install prompt available');
      });
    }
  }

  // Register service worker
  async registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if ('serviceWorker' in navigator) {
      try {
        this.registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
        });

        console.log('Service Worker registered successfully:', this.registration);

        // Handle service worker updates
        this.registration.addEventListener('updatefound', () => {
          const newWorker = this.registration!.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('New service worker available');
                this.showUpdateNotification();
              }
            });
          }
        });

        return this.registration;
      } catch (error) {
        console.error('Service Worker registration failed:', error);
        return null;
      }
    }
    return null;
  }

  // Show update notification
  private showUpdateNotification(): void {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('App Update Available', {
        body: 'A new version of the app is available. Refresh to update.',
        icon: '/logo-192.png',
        badge: '/logo-192.png',
      });
    }
  }

  // Check if PWA can be installed
  canInstallPWA(): boolean {
    return this.deferredPrompt !== null;
  }

  // Install PWA
  async installPWA(): Promise<boolean> {
    if (!this.deferredPrompt) {
      return false;
    }

    try {
      this.deferredPrompt.prompt();
      const { outcome } = await this.deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        console.log('PWA installation accepted');
        this.deferredPrompt = null;
        return true;
      } else {
        console.log('PWA installation dismissed');
        return false;
      }
    } catch (error) {
      console.error('PWA installation failed:', error);
      return false;
    }
  }

  // Check if PWA is installed
  isPWAInstalled(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches ||
           (window.navigator as any).standalone === true;
  }

  // Request notification permission
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications');
      return 'denied';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission;
    }

    return Notification.permission;
  }

  // Subscribe to push notifications
  async subscribeToPushNotifications(): Promise<PushSubscription | null> {
    if (!this.registration) {
      console.error('Service worker not registered');
      return null;
    }

    try {
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ''
        ),
      });

      console.log('Push subscription successful:', subscription);
      
      // Send subscription to server
      await this.sendSubscriptionToServer(subscription);
      
      return subscription;
    } catch (error) {
      console.error('Push subscription failed:', error);
      return null;
    }
  }

  // Convert VAPID key
  private urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // Send subscription to server
  private async sendSubscriptionToServer(subscription: PushSubscription): Promise<void> {
    try {
      await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subscription),
      });
    } catch (error) {
      console.error('Failed to send subscription to server:', error);
    }
  }

  // Schedule study reminder
  async scheduleStudyReminder(
    title: string,
    message: string,
    scheduledTime: Date
  ): Promise<void> {
    const permission = await this.requestNotificationPermission();
    
    if (permission !== 'granted') {
      throw new Error('Notification permission not granted');
    }

    // Calculate delay
    const delay = scheduledTime.getTime() - Date.now();
    
    if (delay <= 0) {
      throw new Error('Scheduled time must be in the future');
    }

    // Store reminder in IndexedDB for persistence
    await this.storeReminder({
      id: `reminder_${Date.now()}`,
      title,
      message,
      scheduledTime: scheduledTime.getTime(),
      created: Date.now(),
    });

    // Schedule immediate notification if delay is short
    if (delay <= 24 * 60 * 60 * 1000) { // Within 24 hours
      setTimeout(() => {
        this.showNotification(title, message);
      }, delay);
    }

    console.log('Study reminder scheduled:', { title, scheduledTime });
  }

  // Show notification
  private showNotification(title: string, body: string): void {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/logo-192.png',
        badge: '/logo-192.png',
        tag: 'study-reminder',
        requireInteraction: true
      });
    }
  }

  // Store reminder in IndexedDB
  private async storeReminder(reminder: any): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('StudyCopilotReminders', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(['reminders'], 'readwrite');
        const store = transaction.objectStore('reminders');
        const addRequest = store.add(reminder);
        
        addRequest.onsuccess = () => resolve();
        addRequest.onerror = () => reject(addRequest.error);
      };
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('reminders')) {
          const store = db.createObjectStore('reminders', { keyPath: 'id' });
          store.createIndex('scheduledTime', 'scheduledTime', { unique: false });
        }
      };
    });
  }

  // Get pending reminders
  async getPendingReminders(): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('StudyCopilotReminders', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(['reminders'], 'readonly');
        const store = transaction.objectStore('reminders');
        const getAllRequest = store.getAll();
        
        getAllRequest.onsuccess = () => {
          const now = Date.now();
          const pending = getAllRequest.result.filter(
            reminder => reminder.scheduledTime > now
          );
          resolve(pending);
        };
        getAllRequest.onerror = () => reject(getAllRequest.error);
      };
    });
  }

  // Cancel reminder
  async cancelReminder(reminderId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('StudyCopilotReminders', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(['reminders'], 'readwrite');
        const store = transaction.objectStore('reminders');
        const deleteRequest = store.delete(reminderId);
        
        deleteRequest.onsuccess = () => resolve();
        deleteRequest.onerror = () => reject(deleteRequest.error);
      };
    });
  }

  // Queue upload with background sync
  async queueUploadWithSync(file: File, formData: FormData, userId?: string): Promise<string> {
    if (!this.backgroundSyncManager) {
      console.warn('Background sync not available on server-side');
      return '';
    }
    return this.backgroundSyncManager.queueUpload(file, formData, userId);
  }

  // Queue document processing with background sync
  async queueDocumentProcessingWithSync(
    documentId: string,
    action: 'process' | 'analyze' | 'generate-flashcards',
    userId?: string
  ): Promise<string> {
    if (!this.backgroundSyncManager) {
      console.warn('Background sync not available on server-side');
      return '';
    }
    return this.backgroundSyncManager.queueDocumentProcessing(documentId, action, userId);
  }
}

// Create singleton instance only on client-side
export const pwaManager = typeof window !== 'undefined' ? new PWAManager() : null;

// Export utility functions
export const registerPWA = () => pwaManager?.registerServiceWorker();
export const canInstallPWA = () => pwaManager?.canInstallPWA();
export const installPWA = () => pwaManager?.installPWA();
export const isPWAInstalled = () => pwaManager?.isPWAInstalled();
export const requestNotificationPermission = () => pwaManager?.requestNotificationPermission();
export const subscribeToPushNotifications = () => pwaManager?.subscribeToPushNotifications();
export const scheduleStudyReminder = (title: string, message: string, scheduledTime: Date) =>
  pwaManager?.scheduleStudyReminder(title, message, scheduledTime);
export const getPendingReminders = () => pwaManager?.getPendingReminders();
export const cancelReminder = (reminderId: string) => pwaManager?.cancelReminder(reminderId);
export const queueUploadWithSync = (file: File, formData: FormData, userId?: string) =>
  pwaManager?.queueUploadWithSync(file, formData, userId);
export const queueDocumentProcessingWithSync = (
  documentId: string,
  action: 'process' | 'analyze' | 'generate-flashcards',
  userId?: string
) => pwaManager?.queueDocumentProcessingWithSync(documentId, action, userId);

// Add missing exports for NotificationManager compatibility
export const requestNotifications = () => pwaManager?.requestNotificationPermission();
export const subscribeToPush = () => pwaManager?.subscribeToPushNotifications();