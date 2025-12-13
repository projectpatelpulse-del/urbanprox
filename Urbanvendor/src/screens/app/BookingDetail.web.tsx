import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView, Image } from 'react-native';
import { Card, Text, Button, Chip, Divider, Avatar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchActiveBookings, fetchCompletedBookings, acceptBooking, rejectBooking, updateBookingStatus } from '@/store/slices/bookingSlice';
import WebLayout from '@/components/WebLayout';
import { theme } from '@/theme/theme';

export default function BookingDetail({ route, navigation }: any) {
    const { bookingId } = route.params || {};
    const { activeBookings, completedBookings } = useAppSelector((state) => state.booking);
    const dispatch = useAppDispatch();

    useEffect(() => {
        if (activeBookings.length === 0 && completedBookings.length === 0) {
            dispatch(fetchActiveBookings());
            dispatch(fetchCompletedBookings(1));
        }
    }, [dispatch, activeBookings.length, completedBookings.length]);

    const booking = (activeBookings.find((b: any) => b.id === bookingId) || completedBookings.find((b: any) => b.id === bookingId)) as any;

    const handleAccept = () => {
        if (booking) {
            dispatch(acceptBooking(booking.id));
            navigation.goBack();
        }
    };

    const handleReject = () => {
        if (booking) {
            dispatch(rejectBooking({ bookingId: booking.id, reason: 'Vendor rejected' }));
            navigation.goBack();
        }
    };

    const handleCancel = () => {
        if (booking) {
            dispatch(updateBookingStatus({ bookingId: booking.id, status: 'cancelled' }));
            navigation.goBack();
        }
    };

    if (!booking) {
        return (
            <WebLayout title="Booking Details">
                <View style={styles.centerContainer}>
                    <MaterialCommunityIcons name="alert-circle-outline" size={48} color="#ef4444" />
                    <Text style={styles.errorText}>Booking not found.</Text>
                    <Button mode="contained" onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
                        Go Back
                    </Button>
                </View>
            </WebLayout>
        );
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'accepted': return '#3b82f6';
            case 'pending': return '#f59e0b';
            case 'completed': case 'work_completed': return '#10b981';
            case 'cancelled': case 'rejected': case 'rejected_by_vendor': case 'cancelled_by_user': case 'no_vendor_available': return '#ef4444';
            default: return '#64748b';
        }
    };

    return (
        <WebLayout
            title="Booking Details"
            subtitle={`ID: ${booking.id}`}
            actions={
                <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Button mode="outlined" icon="message-text-outline" onPress={() => navigation.navigate('Chat', { bookingId, name: booking.customerName })}>
                        Chat with Customer
                    </Button>
                    {booking.status === 'accepted' && (
                        <Button mode="contained" buttonColor="#ef4444" onPress={handleCancel}>
                            Cancel Booking
                        </Button>
                    )}
                    {booking.status === 'pending' && (
                        <>
                            <Button mode="contained" buttonColor="#ef4444" onPress={handleReject}>
                                Reject
                            </Button>
                            <Button mode="contained" buttonColor="#10b981" onPress={handleAccept}>
                                Accept Booking
                            </Button>
                        </>
                    )}
                </View>
            }
        >
            <ScrollView style={styles.container}>
                <View style={styles.grid}>
                    {/* Left Column - Booking Info */}
                    <View style={styles.leftColumn}>
                        <Card style={styles.card}>
                            <Card.Content>
                                <View style={styles.headerRow}>
                                    <View>
                                        <Text style={styles.serviceTitle}>{booking.serviceName}</Text>
                                        <View style={styles.metaRow}>
                                            <MaterialCommunityIcons name="calendar-clock" size={16} color="#64748b" />
                                            <Text style={styles.metaText}>{booking.time || booking.scheduledTime}</Text>
                                        </View>
                                    </View>
                                    <Chip
                                        style={{ backgroundColor: getStatusColor(booking.status) + '20' }}
                                        textStyle={{ color: getStatusColor(booking.status) }}
                                    >
                                        {booking.status?.toUpperCase()}
                                    </Chip>
                                </View>

                                <Divider style={styles.divider} />

                                <Text style={styles.sectionTitle}>Order Summary</Text>
                                {/* Assuming items are in booking.items or we just show service name if items not available */}
                                {booking.items && booking.items.length > 0 ? (
                                    booking.items.map((item: any, index: number) => (
                                        <View key={index} style={styles.itemRow}>
                                            <Text style={styles.itemName}>{item.name} x{item.qty}</Text>
                                            <Text style={styles.itemPrice}>{item.price}</Text>
                                        </View>
                                    ))
                                ) : (
                                    <View style={styles.itemRow}>
                                        <Text style={styles.itemName}>{booking.serviceName}</Text>
                                        <Text style={styles.itemPrice}>₹{booking.amount}</Text>
                                    </View>
                                )}

                                <Divider style={styles.divider} />

                                <View style={styles.totalRow}>
                                    <Text style={styles.totalLabel}>Total Amount</Text>
                                    <Text style={styles.totalValue}>₹{booking.amount || booking.totalAmount}</Text>
                                </View>
                            </Card.Content>
                        </Card>

                        <Card style={[styles.card, { marginTop: 24 }]}>
                            <Card.Content>
                                <Text style={styles.sectionTitle}>Job Status Timeline</Text>
                                {/* Simple Timeline Visualization */}
                                <View style={styles.timelineItem}>
                                    <View style={[styles.timelineDot, { backgroundColor: '#3b82f6' }]} />
                                    <View style={styles.timelineContent}>
                                        <Text style={styles.timelineTitle}>Booking Received</Text>
                                        <Text style={styles.timelineTime}>{booking.createdAt ? new Date(booking.createdAt).toLocaleString() : 'Recently'}</Text>
                                    </View>
                                </View>
                            </Card.Content>
                        </Card>
                    </View>

                    {/* Right Column - Customer Info */}
                    <View style={styles.rightColumn}>
                        <Card style={styles.card}>
                            <Card.Content>
                                <Text style={styles.sectionTitle}>Customer Details</Text>
                                <View style={styles.customerProfile}>
                                    <Avatar.Text size={64} label={booking.customerName?.[0] || 'C'} style={{ backgroundColor: '#e0e7ff' }} color="#4338ca" />
                                    <View style={{ marginLeft: 16 }}>
                                        <Text style={styles.customerName}>{booking.customerName}</Text>
                                        <Text style={styles.customerType}>Customer</Text>
                                    </View>
                                </View>

                                <View style={styles.contactRow}>
                                    <View style={styles.iconBox}>
                                        <MaterialCommunityIcons name="map-marker" size={20} color="#6366f1" />
                                    </View>
                                    <View>
                                        <Text style={styles.contactLabel}>Address</Text>
                                        <Text style={styles.contactValue}>{booking.address || booking.customerLocation?.address}</Text>
                                    </View>
                                </View>

                                <Button mode="outlined" style={{ marginTop: 16, borderColor: '#e2e8f0' }}>
                                    View on Map
                                </Button>
                            </Card.Content>
                        </Card>
                    </View>
                </View>
            </ScrollView>
        </WebLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 32,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        fontSize: 18,
        color: '#64748b',
        marginTop: 16,
    },
    grid: {
        flexDirection: 'row',
        gap: 32,
        flexWrap: 'wrap',
    },
    leftColumn: {
        flex: 2,
        minWidth: 400,
    },
    rightColumn: {
        flex: 1,
        minWidth: 300,
    },
    card: {
        backgroundColor: '#ffffff',
        borderRadius: 16,
        elevation: 2,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    serviceTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1e293b',
        marginBottom: 4,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    metaText: {
        color: '#64748b',
        fontSize: 14,
    },
    divider: {
        marginVertical: 20,
        backgroundColor: '#e2e8f0',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1e293b',
        marginBottom: 16,
    },
    itemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    itemName: {
        fontSize: 15,
        color: '#334155',
    },
    itemPrice: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1e293b',
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1e293b',
    },
    totalValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    customerProfile: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    customerName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    customerType: {
        fontSize: 13,
        color: '#64748b',
    },
    contactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        gap: 12,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#e0e7ff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    contactLabel: {
        fontSize: 12,
        color: '#64748b',
    },
    contactValue: {
        fontSize: 14,
        color: '#1e293b',
        fontWeight: '500',
        flex: 1,
    },
    timelineItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    timelineDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginTop: 6,
    },
    timelineContent: {
        flex: 1,
    },
    timelineTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1e293b',
    },
    timelineTime: {
        fontSize: 12,
        color: '#64748b',
    },
});
