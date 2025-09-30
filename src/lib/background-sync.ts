// Background sync utilities for document processing and uploads

interface QueuedUpload {
  id: string;
  file: File;
  formData: FormData;
  timestamp: number;
  retryCount: number;
  userId?: string;
}

interface QueuedDocument {
  id: string;
  documentId: string;
  action: 'process' | 'analyze' | 'generate-flashcards';
  timestamp: number;
  retryCount: number;
  userId?: string;
}

class BackgroundSyncManager {
  private dbName = 'StudyCopilotSync';
  private dbVersion = 1;
  private db: IDBDatabase | null = null;
  private isClient = typeof window !== 'undefined';

  constructor() {
    // Only initialize IndexedDB on the client side
    if (this.isClient) {
      this.initDB();
    }
  }

  private async initDB(): Promise<void> {
    // Guard against server-side execution
    if (!this.isClient || typeof indexedDB === 'undefined') {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object stores
        if (!db.objectStoreNames.contains('uploads')) {
          const uploadStore = db.createObjectStore('uploads', { keyPath: 'id' });
          uploadStore.createIndex('timestamp', 'timestamp', { unique: false });
          uploadStore.createIndex('userId', 'userId', { unique: false });
        }

        if (!db.objectStoreNames.contains('documents')) {
          const docStore = db.createObjectStore('documents', { keyPath: 'id' });
          docStore.createIndex('timestamp', 'timestamp', { unique: false });
          docStore.createIndex('userId', 'userId', { unique: false });
        }
      };
    });
  }

  // Queue upload for background sync
  async queueUpload(file: File, formData: FormData, userId?: string): Promise<string> {
    // Guard against server-side execution
    if (!this.isClient || !this.db) {
      console.warn('Background sync not available on server-side');
      return Promise.resolve('');
    }

    if (!this.db) await this.initDB();

    const upload: QueuedUpload = {
      id: `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      file,
      formData,
      timestamp: Date.now(),
      retryCount: 0,
      userId,
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['uploads'], 'readwrite');
      const store = transaction.objectStore('uploads');
      const request = store.add(upload);

      request.onsuccess = () => {
        console.log('Upload queued for background sync:', upload.id);
        this.scheduleSync('document-upload');
        resolve(upload.id);
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Queue document processing for background sync
  async queueDocumentProcessing(
    documentId: string,
    action: 'process' | 'analyze' | 'generate-flashcards',
    userId?: string
  ): Promise<string> {
    // Guard against server-side execution
    if (!this.isClient || !this.db) {
      console.warn('Background sync not available on server-side');
      return Promise.resolve('');
    }

    if (!this.db) await this.initDB();

    const document: QueuedDocument = {
      id: `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      documentId,
      action,
      timestamp: Date.now(),
      retryCount: 0,
      userId,
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['documents'], 'readwrite');
      const store = transaction.objectStore('documents');
      const request = store.add(document);

      request.onsuccess = () => {
        console.log('Document processing queued for background sync:', document.id);
        this.scheduleSync('document-processing');
        resolve(document.id);
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Get queued uploads
  async getQueuedUploads(): Promise<QueuedUpload[]> {
    // Guard against server-side execution
    if (!this.isClient || !this.db) {
      return Promise.resolve([]);
    }

    if (!this.db) await this.initDB();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['uploads'], 'readonly');
      const store = transaction.objectStore('uploads');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Get queued documents
  async getQueuedDocuments(): Promise<QueuedDocument[]> {
    // Guard against server-side execution
    if (!this.isClient || !this.db) {
      return Promise.resolve([]);
    }

    if (!this.db) await this.initDB();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['documents'], 'readonly');
      const store = transaction.objectStore('documents');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Remove upload from queue
  async removeUploadFromQueue(id: string): Promise<void> {
    // Guard against server-side execution
    if (!this.isClient || !this.db) {
      return Promise.resolve();
    }

    if (!this.db) await this.initDB();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['uploads'], 'readwrite');
      const store = transaction.objectStore('uploads');
      const request = store.delete(id);

      request.onsuccess = () => {
        console.log('Upload removed from queue:', id);
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Remove document from queue
  async removeDocumentFromQueue(id: string): Promise<void> {
    // Guard against server-side execution
    if (!this.isClient || !this.db) {
      return Promise.resolve();
    }

    if (!this.db) await this.initDB();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['documents'], 'readwrite');
      const store = transaction.objectStore('documents');
      const request = store.delete(id);

      request.onsuccess = () => {
        console.log('Document removed from queue:', id);
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Update retry count
  async updateRetryCount(type: 'upload' | 'document', id: string): Promise<void> {
    // Guard against server-side execution
    if (!this.isClient || !this.db) {
      return Promise.resolve();
    }

    if (!this.db) await this.initDB();

    const storeName = type === 'upload' ? 'uploads' : 'documents';

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const getRequest = store.get(id);

      getRequest.onsuccess = () => {
        const item = getRequest.result;
        if (item) {
          item.retryCount += 1;
          const putRequest = store.put(item);
          putRequest.onsuccess = () => resolve();
          putRequest.onerror = () => reject(putRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  // Schedule background sync
  private async scheduleSync(tag: string): Promise<void> {
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      try {
        const registration = await navigator.serviceWorker.ready;
        await (registration as any).sync.register(tag);
        console.log('Background sync scheduled:', tag);
      } catch (error) {
        console.error('Background sync scheduling failed:', error);
        // Fallback: try to process immediately
        this.processSyncFallback(tag);
      }
    } else {
      console.log('Background sync not supported, using fallback');
      this.processSyncFallback(tag);
    }
  }

  // Fallback processing when background sync is not available
  private async processSyncFallback(tag: string): Promise<void> {
    if (navigator.onLine) {
      if (tag === 'document-upload') {
        await this.processQueuedUploads();
      } else if (tag === 'document-processing') {
        await this.processQueuedDocuments();
      }
    }
  }

  // Process queued uploads
  async processQueuedUploads(): Promise<void> {
    try {
      const uploads = await this.getQueuedUploads();
      
      for (const upload of uploads) {
        try {
          // Recreate FormData from stored data
          const formData = new FormData();
          formData.append('file', upload.file);
          
          // Add other form data if needed
          for (const [key, value] of upload.formData.entries()) {
            if (key !== 'file') {
              formData.append(key, value);
            }
          }

          const response = await fetch('/api/documents/upload', {
            method: 'POST',
            body: formData,
          });

          if (response.ok) {
            await this.removeUploadFromQueue(upload.id);
            console.log('Background sync: Upload processed successfully');
            
            // Notify user of successful upload
            this.showNotification('Upload Complete', 'Your document has been uploaded successfully!');
          } else {
            throw new Error(`Upload failed with status: ${response.status}`);
          }
        } catch (error) {
          console.error('Background sync: Upload failed:', error);
          
          // Update retry count
          await this.updateRetryCount('upload', upload.id);
          
          // Remove if too many retries
          if (upload.retryCount >= 3) {
            await this.removeUploadFromQueue(upload.id);
            this.showNotification('Upload Failed', 'Failed to upload document after multiple attempts.');
          }
        }
      }
    } catch (error) {
      console.error('Background sync: Error processing uploads:', error);
    }
  }

  // Process queued documents
  async processQueuedDocuments(): Promise<void> {
    try {
      const documents = await this.getQueuedDocuments();
      
      for (const doc of documents) {
        try {
          const endpoint = this.getDocumentEndpoint(doc.action, doc.documentId);
          const response = await fetch(endpoint, {
            method: 'POST',
          });

          if (response.ok) {
            await this.removeDocumentFromQueue(doc.id);
            console.log('Background sync: Document processed successfully');
            
            // Notify user of successful processing
            this.showNotification('Processing Complete', `Your document ${doc.action} is ready!`);
          } else {
            throw new Error(`Document processing failed with status: ${response.status}`);
          }
        } catch (error) {
          console.error('Background sync: Document processing failed:', error);
          
          // Update retry count
          await this.updateRetryCount('document', doc.id);
          
          // Remove if too many retries
          if (doc.retryCount >= 3) {
            await this.removeDocumentFromQueue(doc.id);
            this.showNotification('Processing Failed', 'Failed to process document after multiple attempts.');
          }
        }
      }
    } catch (error) {
      console.error('Background sync: Error processing documents:', error);
    }
  }

  private getDocumentEndpoint(action: string, documentId: string): string {
    switch (action) {
      case 'process':
        return `/api/documents/${documentId}/process`;
      case 'analyze':
        return `/api/documents/${documentId}/analyze`;
      case 'generate-flashcards':
        return `/api/documents/${documentId}/flashcards`;
      default:
        return `/api/documents/${documentId}/process`;
    }
  }

  private showNotification(title: string, body: string): void {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/logo-192.png',
        badge: '/logo-192.png',
      });
    }
  }

  // Clear all queues (for testing/debugging)
  async clearAllQueues(): Promise<void> {
    // Guard against server-side execution
    if (!this.isClient || !this.db) {
      return Promise.resolve();
    }

    if (!this.db) await this.initDB();

    const transaction = this.db!.transaction(['uploads', 'documents'], 'readwrite');
    
    await Promise.all([
      new Promise<void>((resolve, reject) => {
        const request = transaction.objectStore('uploads').clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      }),
      new Promise<void>((resolve, reject) => {
        const request = transaction.objectStore('documents').clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      })
    ]);

    console.log('All sync queues cleared');
  }
}

// Create singleton instance
export const backgroundSyncManager = new BackgroundSyncManager();

// Export utility functions
export const queueUpload = (file: File, formData: FormData, userId?: string) =>
  backgroundSyncManager.queueUpload(file, formData, userId);

export const queueDocumentProcessing = (
  documentId: string,
  action: 'process' | 'analyze' | 'generate-flashcards',
  userId?: string
) => backgroundSyncManager.queueDocumentProcessing(documentId, action, userId);

export const processQueuedUploads = () => backgroundSyncManager.processQueuedUploads();
export const processQueuedDocuments = () => backgroundSyncManager.processQueuedDocuments();
export const clearSyncQueues = () => backgroundSyncManager.clearAllQueues();