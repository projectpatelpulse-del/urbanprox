import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput } from 'react-native';
import { WebLayout } from './WebLayout';
import { colors, spacing, typography, borderRadius, shadows } from '../../theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { useCart } from '../../context/CartContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const WebCheckout = ({ onNavigate, params }: { onNavigate: (route: string, params?: any) => void, params?: any }) => {
    const { items: cartItems, cartTotal, clearCart } = useCart();
    const [vendors, setVendors] = useState<any[]>([]);
    const [selectedVendor, setSelectedVendor] = useState<any>(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [loading, setLoading] = useState(true);
    const [checkingAvailability, setCheckingAvailability] = useState(false);
    const [availableSlots, setAvailableSlots] = useState<string[]>([]);
    const [address, setAddress] = useState<string>('');

    const getNextDays = () => {
        const days = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date();
            date.setDate(date.getDate() + i);
            days.push({
                date: date.toISOString().split('T')[0],
                label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
            });
        }
        return days;
    };

    const TIME_SLOTS = [
        '09:00 AM', '10:00 AM', '11:00 AM',
        '12:00 PM', '01:00 PM', '02:00 PM',
        '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'
    ];

    useEffect(() => {
        checkAuthAndLoadVendors();
        loadUserAddress();
    }, []);

    useEffect(() => {
        if (selectedVendor && selectedDate) {
            checkVendorAvailability();
        } else {
            setAvailableSlots([]);
            setSelectedTime('');
        }
    }, [selectedVendor, selectedDate]);

    const checkAuthAndLoadVendors = async () => {
        try {
            const token = await AsyncStorage.getItem('userToken');
            if (!token) {
                alert('Please login to book services');
                onNavigate('login');
                return;
            }
            loadVendors();
        } catch (error) {
            console.error('Auth check failed:', error);
            onNavigate('home');
        }
    };

    const loadVendors = async () => {
        try {
            setLoading(true);
            setSelectedVendor(null);
            setSelectedDate('');
            setSelectedTime('');

            if (cartItems.length === 0) {
                setVendors([]);
                setLoading(false);
                return;
            }

            const serviceIds = cartItems.map(item => item.id);
            const vendorPromises = serviceIds.map(serviceId =>
                api.getAvailableVendors({
                    serviceId: serviceId,
                    time: undefined,
                    location: null
                })
            );

            const responses = await Promise.all(vendorPromises);
            const allVendorLists = responses
                .filter(res => res.success)
                .map(res => res.data || []);

            if (allVendorLists.length === 0) {
                setVendors([]);
                setLoading(false);
                return;
            }

            const firstVendorList = allVendorLists[0];
            const commonVendors = firstVendorList.filter((vendor: any) => {
                const vendorId = vendor._id;
                return allVendorLists.every(vendorList =>
                    vendorList.some((v: any) => v._id === vendorId)
                );
            });

            setVendors(commonVendors);
        } catch (error) {
            console.error('Failed to load vendors:', error);
            setVendors([]);
        } finally {
            setLoading(false);
        }
    };

    const checkVendorAvailability = async () => {
        if (!selectedVendor || !selectedDate) return;

        try {
            setCheckingAvailability(true);
            const availabilityPromises = TIME_SLOTS.map(async (time) => {
                try {
                    const response = await api.checkVendorAvailability(
                        selectedVendor._id,
                        selectedDate,
                        time
                    );
                    return (response && response.available) ? time : null;
                } catch (error) {
                    return null;
                }
            });

            const results = await Promise.all(availabilityPromises);
            setAvailableSlots(results.filter((slot): slot is string => slot !== null));
        } catch (error) {
            console.error('Failed to check availability:', error);
            setAvailableSlots(TIME_SLOTS);
        } finally {
            setCheckingAvailability(false);
        }
    };

    const loadUserAddress = async () => {
        try {
            const response = await api.getProfile();
            if (response.success && response.data?.address) {
                setAddress(response.data.address);
            }
        } catch (error) {
            console.error('Failed to load address:', error);
        }
    };

    const isTimeSlotAvailable = (time: string) => {
        if (!selectedVendor || !selectedDate) return false;
        if (checkingAvailability) return false;

        const today = new Date().toISOString().split('T')[0];
        if (selectedDate === today) {
            const now = new Date();
            const currentHour = now.getHours();
            const currentMinute = now.getMinutes();

            const [timeStr, period] = time.split(' ');
            const [hourStr, minuteStr] = timeStr.split(':');
            let hour = parseInt(hourStr);
            const minute = parseInt(minuteStr);

            if (period === 'PM' && hour !== 12) hour += 12;
            else if (period === 'AM' && hour === 12) hour = 0;

            if (hour < currentHour || (hour === currentHour && minute <= currentMinute)) {
                return false;
            }
        }
        return availableSlots.includes(time);
    };

    const handleBooking = async () => {
        if (!selectedVendor || !selectedDate || !selectedTime) {
            alert('Please select vendor, date and time');
            return;
        }

        try {
            const bookingPromises = cartItems.map(item => {
                const bookingData: any = {
                    serviceId: item.id,
                    vendorId: selectedVendor._id,
                    serviceName: item.title,
                    serviceImage: item.image,
                    servicePrice: item.price,
                    scheduledDate: selectedDate,
                    scheduledTime: selectedTime,
                    location: {
                        latitude: 0,
                        longitude: 0,
                        address: address
                    },
                    totalAmount: item.price * (item.quantity || 1)
                };
                return api.createBooking(bookingData);
            });

            const responses = await Promise.all(bookingPromises);
            const allSuccessful = responses.every(res => res.success);

            if (allSuccessful) {
                clearCart();
                alert('All bookings confirmed!');
                onNavigate('bookings');
            } else {
                alert('Some bookings failed. Please try again.');
            }
        } catch (error: any) {
            console.error('Booking error:', error);
            if (error.response?.status === 401) {
                alert('Please login to book services');
                onNavigate('login');
            } else {
                alert('Error creating booking');
            }
        }
    };

    if (cartItems.length === 0) {
        return (
            <WebLayout onNavigate={onNavigate}>
                <View style={styles.container}>
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>Your cart is empty</Text>
                        <TouchableOpacity style={styles.shopButton} onPress={() => onNavigate('home')}>
                            <Text style={styles.shopButtonText}>Start Shopping</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </WebLayout>
        );
    }

    return (
        <WebLayout onNavigate={onNavigate}>
            <ScrollView contentContainerStyle={styles.container}>
                <View style={styles.content}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => onNavigate('cart')} style={styles.backButton}>
                            <Ionicons name="arrow-back" size={24} color={colors.text} />
                        </TouchableOpacity>
                        <Text style={styles.pageTitle}>Book Services</Text>
                    </View>

                    <View style={styles.serviceCard}>
                        <Text style={styles.sectionTitle}>Your Services ({cartItems.length})</Text>
                        {cartItems.map((item, index) => (
                            <View key={index} style={styles.cartItemRow}>
                                <Text style={styles.serviceName}>{item.title}</Text>
                                <Text style={styles.servicePrice}>₹{item.price}</Text>
                            </View>
                        ))}
                        <View style={[styles.cartItemRow, { marginTop: spacing.m, paddingTop: spacing.m, borderTopWidth: 1, borderTopColor: colors.border }]}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalValue}>₹{cartTotal.toFixed(2)}</Text>
                        </View>
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Select Professional</Text>
                        <Text style={styles.helperText}>
                            {loading ? 'Loading...' : `Showing professionals who provide all ${cartItems.length} services`}
                        </Text>
                        {loading ? (
                            <ActivityIndicator size="large" color={colors.primary} />
                        ) : vendors.length === 0 ? (
                            <Text style={styles.emptyText}>No professionals available for all selected services</Text>
                        ) : (
                            <View style={styles.vendorsList}>
                                {vendors.map((vendor, index) => {
                                    const isSelected = selectedVendor && selectedVendor._id === vendor._id;
                                    return (
                                        <TouchableOpacity
                                            key={vendor._id || `vendor-${index}`}
                                            style={[
                                                styles.vendorCard,
                                                isSelected && styles.vendorCardSelected
                                            ]}
                                            onPress={() => setSelectedVendor(vendor)}
                                        >
                                            <View style={styles.vendorInfo}>
                                                <View style={styles.vendorAvatar}>
                                                    <Ionicons name="person" size={24} color={colors.white} />
                                                </View>
                                                <View style={styles.vendorDetails}>
                                                    <Text style={styles.vendorName}>{vendor.name || 'Professional'}</Text>
                                                    <View style={styles.vendorRating}>
                                                        <Ionicons name="star" size={14} color="#FFB400" />
                                                        <Text style={styles.ratingText}>{vendor.rating || 4.5}</Text>
                                                        <Text style={styles.reviewCount}>({vendor.reviewCount || 120} reviews)</Text>
                                                    </View>
                                                </View>
                                            </View>
                                            {isSelected && (
                                                <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Select Date</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
                            {getNextDays().map((day) => (
                                <TouchableOpacity
                                    key={day.date}
                                    style={[
                                        styles.dateCard,
                                        selectedDate === day.date && styles.dateCardSelected
                                    ]}
                                    onPress={() => setSelectedDate(day.date)}
                                >
                                    <Text style={[
                                        styles.dateLabel,
                                        selectedDate === day.date && styles.dateLabelSelected
                                    ]}>{day.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    <View style={styles.section}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.m }}>
                            <Text style={styles.sectionTitle}>Select Time Slot</Text>
                            {checkingAvailability && (
                                <ActivityIndicator size="small" color={colors.primary} style={{ marginLeft: spacing.s }} />
                            )}
                        </View>
                        {!selectedVendor || !selectedDate ? (
                            <Text style={styles.emptyText}>Please select a professional and date first</Text>
                        ) : (
                            <View style={styles.timeGrid}>
                                {TIME_SLOTS.map((time) => {
                                    const isAvailable = isTimeSlotAvailable(time);
                                    return (
                                        <TouchableOpacity
                                            key={time}
                                            style={[
                                                styles.timeSlot,
                                                selectedTime === time && styles.timeSlotSelected,
                                                !isAvailable && styles.timeSlotDisabled
                                            ]}
                                            onPress={() => isAvailable && setSelectedTime(time)}
                                            disabled={!isAvailable}
                                        >
                                            <Text style={[
                                                styles.timeText,
                                                selectedTime === time && styles.timeTextSelected,
                                                !isAvailable && styles.timeTextDisabled
                                            ]}>{time}</Text>
                                            {!isAvailable && !checkingAvailability && (
                                                <Text style={styles.unavailableLabel}>Not Available</Text>
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Service Address</Text>
                        <TextInput
                            style={styles.addressInput}
                            placeholder="Enter your address"
                            value={address}
                            onChangeText={setAddress}
                            multiline
                            numberOfLines={3}
                        />
                    </View>

                    <TouchableOpacity
                        style={[
                            styles.bookButton,
                            (!selectedVendor || !selectedDate || !selectedTime) && styles.bookButtonDisabled
                        ]}
                        onPress={handleBooking}
                        disabled={!selectedVendor || !selectedDate || !selectedTime}
                    >
                        <Text style={styles.bookButtonText}>Confirm Booking</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </WebLayout>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingBottom: spacing.xl,
    },
    content: {
        maxWidth: 900,
        alignSelf: 'center',
        width: '100%',
        padding: spacing.xl,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    backButton: {
        marginRight: spacing.m,
    },
    pageTitle: {
        ...typography.h1,
        fontSize: 32,
    },
    serviceCard: {
        backgroundColor: colors.surface,
        padding: spacing.l,
        borderRadius: borderRadius.l,
        marginBottom: spacing.xl,
        ...shadows.small,
    },
    cartItemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.s,
    },
    serviceName: {
        ...typography.body,
        flex: 1,
    },
    servicePrice: {
        ...typography.bodyBold,
        color: colors.primary,
    },
    totalLabel: {
        ...typography.h3,
    },
    totalValue: {
        ...typography.h2,
        color: colors.primary,
    },
    section: {
        marginBottom: spacing.xl,
    },
    sectionTitle: {
        ...typography.h3,
        marginBottom: spacing.m,
    },
    helperText: {
        ...typography.caption,
        color: colors.textSecondary,
        marginBottom: spacing.m,
    },
    emptyText: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
        padding: spacing.l,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    shopButton: {
        backgroundColor: colors.primary,
        paddingVertical: spacing.m,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.m,
        marginTop: spacing.l,
    },
    shopButtonText: {
        ...typography.bodyBold,
        color: colors.white,
    },
    vendorsList: {
        gap: spacing.m,
    },
    vendorCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: spacing.m,
        backgroundColor: colors.white,
        borderRadius: borderRadius.m,
        borderWidth: 2,
        borderColor: colors.border,
        ...shadows.small,
    },
    vendorCardSelected: {
        borderColor: colors.primary,
        backgroundColor: colors.primary + '10',
    },
    vendorInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    vendorAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.m,
    },
    vendorDetails: {
        flex: 1,
    },
    vendorName: {
        ...typography.bodyBold,
        fontSize: 16,
        marginBottom: 4,
    },
    vendorRating: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    ratingText: {
        ...typography.caption,
        fontWeight: '600',
    },
    reviewCount: {
        ...typography.caption,
        color: colors.textSecondary,
    },
    dateScroll: {
        marginBottom: spacing.m,
    },
    dateCard: {
        padding: spacing.m,
        paddingHorizontal: spacing.l,
        backgroundColor: colors.white,
        borderRadius: borderRadius.m,
        borderWidth: 2,
        borderColor: colors.border,
        marginRight: spacing.m,
        minWidth: 120,
        alignItems: 'center',
    },
    dateCardSelected: {
        borderColor: colors.primary,
        backgroundColor: colors.primary + '10',
    },
    dateLabel: {
        ...typography.body,
        color: colors.text,
    },
    dateLabelSelected: {
        ...typography.bodyBold,
        color: colors.primary,
    },
    timeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.m,
    },
    timeSlot: {
        paddingVertical: spacing.s,
        paddingHorizontal: spacing.m,
        backgroundColor: colors.white,
        borderRadius: borderRadius.m,
        borderWidth: 2,
        borderColor: colors.border,
        minWidth: 100,
        alignItems: 'center',
    },
    timeSlotSelected: {
        borderColor: colors.primary,
        backgroundColor: colors.primary + '10',
    },
    timeSlotDisabled: {
        backgroundColor: colors.border + '30',
        borderColor: colors.border,
        opacity: 0.5,
    },
    timeText: {
        ...typography.body,
        color: colors.text,
    },
    timeTextSelected: {
        ...typography.bodyBold,
        color: colors.primary,
    },
    timeTextDisabled: {
        color: colors.textSecondary,
        textDecorationLine: 'line-through',
    },
    unavailableLabel: {
        ...typography.caption,
        color: colors.error,
        fontSize: 10,
        marginTop: 2,
    },
    addressInput: {
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: borderRadius.m,
        padding: spacing.m,
        ...typography.body,
        minHeight: 80,
        textAlignVertical: 'top',
    },
    bookButton: {
        backgroundColor: colors.primary,
        padding: spacing.m,
        borderRadius: borderRadius.m,
        alignItems: 'center',
        ...shadows.medium,
    },
    bookButtonDisabled: {
        backgroundColor: colors.textSecondary,
        opacity: 0.5,
    },
    bookButtonText: {
        ...typography.h3,
        color: colors.white,
    },
});
