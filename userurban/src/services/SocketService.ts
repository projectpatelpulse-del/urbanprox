import { io, Socket } from 'socket.io-client';
import { Platform } from 'react-native';
import { Audio } from 'expo-av';

type NotificationHandler = (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error') => void;

class SocketService {
    private socket: Socket | null = null;
    private isConnected = false;
    private sound: Audio.Sound | null = null;
    private onNotification: NotificationHandler | null = null;

    initialize() {
        console.log('SocketService initialized');
    }

    setNotificationHandler(handler: NotificationHandler) {
        this.onNotification = handler;
    }

    async playSound() {
        try {
            if (this.sound) {
                await this.sound.unloadAsync();
            }
            // Use a default sound or ensure the file exists
            const { sound } = await Audio.Sound.createAsync(
                require('../../assets/sounds/notification.mp3'),
                { shouldPlay: true }
            );
            this.sound = sound;
        } catch (error) {
            console.log('Error playing sound:', error);
        }
    }

    connect(userId: string, token: string) {
        if (this.socket) {
            this.disconnect();
        }

        // Replace with your actual socket server URL
        const SOCKET_URL = process.env.EXPO_PUBLIC_API_URL || (
            __DEV__
                ? Platform.OS === 'web'
                    ? 'http://localhost:3000'
                    : 'http://192.168.1.48:3000'
                : 'https://your-production-url.com'
        );

        this.socket = io(SOCKET_URL, {
            auth: {
                token,
                userId,
            },
            transports: ['websocket'],
        });

        this.setupEventListeners(userId);
    }

    private setupEventListeners(userId: string) {
        if (!this.socket) return;

        this.socket.on('connect', () => {
            console.log('✅ Socket connected');
            this.isConnected = true;
            // Join user-specific room
            this.socket?.emit('join_room', `user_${userId}`);
            // Join global users room for admin announcements
            this.socket?.emit('join_room', 'users');
        });

        this.socket.on('disconnect', () => {
            this.isConnected = false;
        });

        // Booking events
        this.socket.on('booking_accepted', (data: any) => {
            console.log('✅ Booking accepted:', data);
            this.playSound();
            if (this.onNotification) {
                this.onNotification('Booking Accepted', `Your booking for ${data.serviceName || 'service'} has been accepted!`, 'success');
            }
        });

        this.socket.on('booking_rejected', (data: any) => {
            console.log('❌ Booking rejected:', data);
            this.playSound();
            if (this.onNotification) {
                this.onNotification('Booking Rejected', `Your booking for ${data.serviceName || 'service'} was rejected.`, 'error');
            }
        });

        this.socket.on('booking_completed', (data: any) => {
            console.log('✅ Booking completed:', data);
            this.playSound();
            if (this.onNotification) {
                this.onNotification('Booking Completed', `Your service ${data.serviceName || ''} has been completed.`, 'success');
            }
        });

        this.socket.on('technician_en_route', (data: any) => {
            console.log('🚗 Technician en route:', data);
            this.playSound();
            if (this.onNotification) {
                this.onNotification('On the Way', `Your professional is on the way!`, 'info');
            }
        });

        this.socket.on('technician_arrived', (data: any) => {
            console.log('📍 Technician arrived:', data);
            this.playSound();
            if (this.onNotification) {
                this.onNotification('Arrived', `Your professional has arrived at your location.`, 'info');
            }
        });

        this.socket.on('booking_started', (data: any) => {
            console.log('▶️ Booking started:', data);
            this.playSound();
            if (this.onNotification) {
                this.onNotification('Work Started', `Your service has started.`, 'info');
            }
        });

        // Admin Notifications
        this.socket.on('admin_notification', (data: any) => {
            console.log('📢 Admin Notification:', data);
            this.playSound();
            if (this.onNotification) {
                this.onNotification(data.title, data.body, data.type || 'info');
            }
        });

        // Generic Notifications
        this.socket.on('notification', (data: any) => {
            console.log('🔔 Notification:', data);
            this.playSound();
            if (this.onNotification) {
                this.onNotification(data.title, data.body, data.type || 'info');
            }
        });
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.isConnected = false;
            console.log('🔌 Socket disconnected');
        }
    }
}

export default new SocketService();
