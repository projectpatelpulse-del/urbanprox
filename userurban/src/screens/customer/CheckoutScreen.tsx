import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { spacing, typography, shadows, borderRadius } from '../../theme/tokens';
import { AppButton } from '../../components/ui/AppButton';
import { api } from '../../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const CheckoutScreen = ({ navigation }: any) => {
    const { colors } = useTheme();
    const { items: cartItems, cartTotal, clearCart } = useCart();
    const { location, fullAddress } = useLocation();

    const [vendors, setVendors] = useState<any[]>([]);
    const [selectedVendor, setSelectedVendor] = useState<any>(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [loading, setLoading] = useState(true);
    const [checkingAvailability, setCheckingAvailability] = useState(false);
    const [availableSlots, setAvailableSlots] = useState<string[]>([]);
    const [address, setAddress] = useState<string>(fullAddress || '');
    const [bookingLoading, setBookingLoading] = useState(false);

    // Generate next 7 days
    const getNextDays = () => {
        const days = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date();
            date.setDate(date.getDate() + i);
            days.push({
                date: date.toISOString().split('T')[0],
                label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
                dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
                dayNumber: date.getDate()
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
        if (fullAddress) setAddress(fullAddress);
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
                Alert.alert(
                    'Login Required',
                    'Please login to book services',
                    [
                        { text: 'Cancel', onPress: () => navigation.goBack(), style: 'cancel' },
                        { text: 'Login', onPress: () => navigation.navigate('Login') }
                    ]
                );
                return;
            }
            loadVendors();
        } catch (error) {
            console.error('Auth check failed:', error);
            navigation.goBack();
        }
    };

    const loadVendors = async () => {
        try {
            setLoading(true);
            if (cartItems.length === 0) {
                setVendors([]);
                return;
            }

            const serviceIds = cartItems.map(item => item.id);
            const vendorPromises = serviceIds.map(serviceId =>
                api.getAvailableVendors({ serviceId, time: undefined, location: null })
            );

            const responses = await Promise.all(vendorPromises);
            const allVendorLists = responses
                .filter(res => res.success)
                .map(res => res.data || []);

            if (allVendorLists.length === 0) {
                setVendors([]);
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
            setAvailableSlots(TIME_SLOTS); // Fallback
        } finally {
            setCheckingAvailability(false);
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

    const handlePlaceOrder = async () => {
        if (!selectedVendor || !selectedDate || !selectedTime) {
            Alert.alert('Missing Information', 'Please select a professional, date, and time.');
            return;
        }

        try {
            setBookingLoading(true);
            const bookingPromises = cartItems.map(item => {
                const bookingData = {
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
                Alert.alert(
                    'Order Placed!',
                    'Your bookings have been confirmed.',
                    [{ text: 'OK', onPress: () => navigation.navigate('MainTabs', { screen: 'Bookings' }) }]
                );
            } else {
                Alert.alert('Error', 'Some bookings failed. Please try again.');
            }
        } catch (error) {
            console.error('Booking error:', error);
            Alert.alert('Error', 'Failed to place order.');
        } finally {
            setBookingLoading(false);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Checkout</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {/* Order Summary */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Order Summary</Text>
                    {cartItems.map((item) => (
                        <View key={item.id} style={styles.orderItem}>
                            <Text style={[styles.itemTitle, { color: colors.text }]}>{item.title}</Text>
                            <Text style={[styles.itemPrice, { color: colors.primary }]}>₹{item.price}</Text>
                        </View>
                    ))}
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                    <View style={styles.totalRow}>
                        <Text style={[styles.totalLabel, { color: colors.text }]}>Total Amount</Text>
                        <Text style={[styles.totalAmount, { color: colors.primary }]}>₹{cartTotal.toFixed(2)}</Text>
                    </View>
                </View>

                {/* Vendor Selection */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Professional</Text>
                    <Text style={[styles.helperText, { color: colors.textSecondary }]}>
                        Showing professionals who provide all services
                    </Text>

                    {loading ? (
                        <ActivityIndicator size="large" color={colors.primary} />
                    ) : vendors.length === 0 ? (
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No professionals available for all selected services</Text>
                    ) : (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.vendorScroll}>
                            {vendors.map((vendor) => {
                                const isSelected = selectedVendor && selectedVendor._id === vendor._id;
                                return (
                                    <TouchableOpacity
                                        key={vendor._id}
                                        style={[
                                            styles.vendorCard,
                                            { backgroundColor: colors.background, borderColor: isSelected ? colors.primary : colors.border },
                                            isSelected && { backgroundColor: colors.primary + '10' }
                                        ]}
                                        onPress={() => setSelectedVendor(vendor)}
                                    >
                                        <View style={[styles.vendorAvatar, { backgroundColor: colors.primary }]}>
                                            <Ionicons name="person" size={20} color="#fff" />
                                        </View>
                                        <Text style={[styles.vendorName, { color: colors.text }]}>{vendor.name}</Text>
                                        <View style={styles.ratingContainer}>
                                            <Ionicons name="star" size={12} color="#FFB400" />
                                            <Text style={[styles.ratingText, { color: colors.text }]}>{vendor.rating || 4.5}</Text>
                                        </View>
                                        {isSelected && (
                                            <View style={styles.checkIcon}>
                                                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    )}
                </View>

                {/* Date Selection */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Date</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {getNextDays().map((day) => {
                            const isSelected = selectedDate === day.date;
                            return (
                                <TouchableOpacity
                                    key={day.date}
                                    style={[
                                        styles.dateCard,
                                        { backgroundColor: colors.background, borderColor: isSelected ? colors.primary : colors.border },
                                        isSelected && { backgroundColor: colors.primary + '10' }
                                    ]}
                                    onPress={() => setSelectedDate(day.date)}
                                >
                                    <Text style={[styles.dayName, { color: isSelected ? colors.primary : colors.textSecondary }]}>{day.dayName}</Text>
                                    <Text style={[styles.dayNumber, { color: isSelected ? colors.primary : colors.text }]}>{day.dayNumber}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>

                {/* Time Selection */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <View style={styles.timeHeader}>
                        <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Time</Text>
                        {checkingAvailability && <ActivityIndicator size="small" color={colors.primary} />}
                    </View>

                    {!selectedVendor || !selectedDate ? (
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Please select professional and date first</Text>
                    ) : (
                        <View style={styles.timeGrid}>
                            {TIME_SLOTS.map((time) => {
                                const isAvailable = isTimeSlotAvailable(time);
                                const isSelected = selectedTime === time;
                                return (
                                    <TouchableOpacity
                                        key={time}
                                        style={[
                                            styles.timeSlot,
                                            { backgroundColor: colors.background, borderColor: isSelected ? colors.primary : colors.border },
                                            !isAvailable && { opacity: 0.5, backgroundColor: colors.border + '30' },
                                            isSelected && { backgroundColor: colors.primary + '10' }
                                        ]}
                                        onPress={() => isAvailable && setSelectedTime(time)}
                                        disabled={!isAvailable}
                                    >
                                        <Text style={[
                                            styles.timeText,
                                            { color: isSelected ? colors.primary : colors.text },
                                            !isAvailable && { textDecorationLine: 'line-through', color: colors.textSecondary }
                                        ]}>{time}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    )}
                </View>

                {/* Address */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Service Address</Text>
                    <TextInput
                        style={[styles.addressInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                        value={address}
                        onChangeText={setAddress}
                        placeholder="Enter your address"
                        placeholderTextColor={colors.textSecondary}
                        multiline
                    />
                </View>
            </ScrollView>

            <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
                <AppButton
                    title={bookingLoading ? "Processing..." : "Confirm Booking"}
                    onPress={handlePlaceOrder}
                    disabled={bookingLoading || !selectedVendor || !selectedDate || !selectedTime}
                    style={styles.placeOrderButton}
                />
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.m,
        borderBottomWidth: 1,
    },
    backButton: {
        padding: spacing.xs,
    },
    headerTitle: {
        ...typography.h2,
    },
    content: {
        padding: spacing.m,
    },
    section: {
        padding: spacing.m,
        borderRadius: borderRadius.m,
        marginBottom: spacing.m,
        ...shadows.small,
    },
    sectionTitle: {
        ...typography.h3,
        marginBottom: spacing.s,
    },
    helperText: {
        ...typography.caption,
        marginBottom: spacing.m,
    },
    orderItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.s,
    },
    itemTitle: {
        ...typography.body,
        flex: 1,
    },
    itemPrice: {
        ...typography.bodyBold,
    },
    divider: {
        height: 1,
        marginVertical: spacing.m,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    totalLabel: {
        ...typography.h3,
    },
    totalAmount: {
        ...typography.h2,
    },
    vendorScroll: {
        flexDirection: 'row',
    },
    vendorCard: {
        width: 120,
        padding: spacing.m,
        borderRadius: borderRadius.m,
        borderWidth: 2,
        marginRight: spacing.m,
        alignItems: 'center',
    },
    vendorAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.s,
    },
    vendorName: {
        ...typography.bodyBold,
        textAlign: 'center',
        marginBottom: 4,
        fontSize: 12,
    },
    ratingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    ratingText: {
        ...typography.caption,
        fontWeight: '600',
    },
    checkIcon: {
        position: 'absolute',
        top: 4,
        right: 4,
    },
    dateCard: {
        padding: spacing.m,
        borderRadius: borderRadius.m,
        borderWidth: 2,
        marginRight: spacing.m,
        alignItems: 'center',
        minWidth: 70,
    },
    dayName: {
        ...typography.caption,
        marginBottom: 4,
        textTransform: 'uppercase',
    },
    dayNumber: {
        ...typography.h3,
    },
    timeHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.m,
    },
    timeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.s,
    },
    timeSlot: {
        paddingVertical: spacing.s,
        paddingHorizontal: spacing.m,
        borderRadius: borderRadius.m,
        borderWidth: 1,
        minWidth: '30%',
        alignItems: 'center',
        marginBottom: spacing.s,
    },
    timeText: {
        ...typography.caption,
        fontWeight: '600',
    },
    addressInput: {
        borderWidth: 1,
        borderRadius: borderRadius.m,
        padding: spacing.m,
        minHeight: 80,
        textAlignVertical: 'top',
        ...typography.body,
    },
    emptyText: {
        ...typography.body,
        textAlign: 'center',
        padding: spacing.m,
    },
    footer: {
        padding: spacing.m,
        borderTopWidth: 1,
        ...shadows.medium,
    },
    placeOrderButton: {
        width: '100%',
    },
});
