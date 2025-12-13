import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Card, Text, Button, Chip, Avatar, IconButton } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchActiveBookings, acceptBooking, rejectBooking } from '@/store/slices/bookingSlice';
import { toggleOnlineStatus } from '@/store/slices/authSlice';
import WebLayout from '@/components/WebLayout';
import { theme } from '@/theme/theme';

export default function VendorDashboard({ navigation }: any) {
    const dispatch = useAppDispatch();
    const { user } = useAppSelector((state) => state.auth);
    const { activeBookings } = useAppSelector((state) => state.booking);
    const [timers, setTimers] = React.useState<{ [key: string]: number }>({});
    const isOnline = user?.isOnline || false;

    useEffect(() => {
        dispatch(fetchActiveBookings());
    }, [dispatch]);

    // Timer Logic for Pending Bookings
    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            const newTimers: { [key: string]: number } = {};

            activeBookings.forEach((b: any) => {
                if (b.status === 'waiting_vendor_response' && b.vendorOfferExpiresAt) {
                    const expiresAt = new Date(b.vendorOfferExpiresAt).getTime();
                    const diff = Math.max(0, Math.floor((expiresAt - now) / 1000));
                    newTimers[b.id] = diff;
                }
            });
            setTimers(newTimers);
        }, 1000);

        return () => clearInterval(interval);
    }, [activeBookings]);

    const handleToggleOnline = () => {
        dispatch(toggleOnlineStatus(!isOnline));
    };

    const handleAccept = (bookingId: string) => {
        dispatch(acceptBooking(bookingId));
    };

    const handleReject = (bookingId: string) => {
        dispatch(rejectBooking({ bookingId, reason: 'Vendor rejected' }));
    };

    // Filter bookings
    // Update pending filter to include 'waiting_vendor_response'
    const pendingBookings = activeBookings.filter((b: any) => b.status === 'pending' || b.status === 'waiting_vendor_response') || [];
    const todayBookings = activeBookings.filter((b: any) => b.status !== 'pending' && b.status !== 'waiting_vendor_response' && b.status !== 'completed') || [];

    const displayPending = pendingBookings;
    const displayToday = todayBookings;

    return (
        <WebLayout title="Home">
            <ScrollView style={styles.container} contentContainerStyle={styles.content}>

                {/* Hero Section */}
                <LinearGradient
                    colors={[theme.colors.primary, '#4f46e5']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.hero}
                >
                    <View style={styles.heroContent}>
                        <View>
                            <Text style={styles.heroGreeting}>Good Afternoon, {user?.name?.split(' ')[0] || 'Partner'}! 👋</Text>
                            <Text style={styles.heroSubtitle}>You have {displayPending.length} new requests waiting for you.</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 }}>
                                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Vendor ID: {user?.id}</Text>
                                <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 }}>
                                    <Text style={{ color: '#fff', fontSize: 12 }}>{isOnline ? 'Online' : 'Offline'}</Text>
                                </View>
                            </View>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 12 }}>
                            <Button
                                mode="contained"
                                buttonColor={isOnline ? "#22c55e" : "#ef4444"}
                                textColor="#ffffff"
                                icon={isOnline ? "check-circle" : "close-circle"}
                                onPress={handleToggleOnline}
                            >
                                {isOnline ? 'Accepting Orders' : 'Offline'}
                            </Button>
                            <Button
                                mode="contained"
                                buttonColor="#ffffff"
                                textColor={theme.colors.primary}
                                icon="lightning-bolt"
                                onPress={() => navigation.navigate('Bookings')}
                            >
                                View Schedule
                            </Button>
                        </View>
                    </View>

                    {/* Quick Stats Overlay */}
                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>₹{user?.earnings?.todayEarnings || 0}</Text>
                            <Text style={styles.statLabel}>Today's Earnings</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{activeBookings.length}</Text>
                            <Text style={styles.statLabel}>Active Jobs</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Text style={styles.statValue}>{user?.rating || 'N/A'}</Text>
                                <MaterialCommunityIcons name="star" size={20} color="#fbbf24" />
                            </View>
                            <Text style={styles.statLabel}>Rating</Text>
                        </View>
                    </View>
                </LinearGradient>

                <View style={styles.mainGrid}>
                    {/* Left Column: Pending Requests & Today's Schedule */}
                    <View style={styles.leftColumn}>

                        {/* Pending Requests */}
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>New Requests</Text>
                            <TouchableOpacity onPress={() => navigation.navigate('Bookings')}>
                                <Text style={styles.seeAll}>See all</Text>
                            </TouchableOpacity>
                        </View>

                        {displayPending.length === 0 ? (
                            <Card style={styles.emptyCard}>
                                <Card.Content style={{ alignItems: 'center', padding: 24 }}>
                                    <MaterialCommunityIcons name="calendar-check" size={48} color="#cbd5e1" />
                                    <Text style={{ marginTop: 12, color: '#64748b' }}>No new requests at the moment.</Text>
                                </Card.Content>
                            </Card>
                        ) : (
                            <View style={styles.cardsGrid}>
                                {displayPending.map((booking: any, index: number) => (
                                    <Animated.View
                                        key={booking.id || index}
                                        entering={FadeInDown.delay(index * 100)}
                                        style={styles.requestCardWrapper}
                                    >
                                        <Card style={styles.requestCard}>
                                            <Card.Content>
                                                <View style={styles.cardHeader}>
                                                    <Avatar.Text size={40} label={booking.customerName?.[0] || 'C'} style={{ backgroundColor: '#e0e7ff' }} color="#4338ca" />
                                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                                        <Text style={styles.customerName}>{booking.customerName || 'Unknown Customer'}</Text>
                                                        <Text style={styles.serviceName}>{booking.serviceName || 'Service'}</Text>
                                                    </View>
                                                    <View style={{ alignItems: 'flex-end' }}>
                                                        <Chip style={styles.priceChip}>₹{booking.amount || booking.totalAmount || 0}</Chip>
                                                        {timers[booking.id] !== undefined && (
                                                            <Text style={{ color: timers[booking.id] < 10 ? '#ef4444' : '#f59e0b', fontSize: 12, fontWeight: 'bold', marginTop: 4 }}>
                                                                Expires in {timers[booking.id]}s
                                                            </Text>
                                                        )}
                                                    </View>
                                                </View>

                                                <View style={styles.cardMeta}>
                                                    <View style={styles.metaItem}>
                                                        <MaterialCommunityIcons name="calendar-clock" size={16} color="#64748b" />
                                                        <Text style={styles.metaText}>{booking.scheduledTime || booking.time || 'Time TBD'}</Text>
                                                    </View>
                                                    <View style={styles.metaItem}>
                                                        <MaterialCommunityIcons name="map-marker" size={16} color="#64748b" />
                                                        <Text style={styles.metaText} numberOfLines={1}>{booking.customerLocation?.address || booking.address || 'No Address'}</Text>
                                                    </View>
                                                </View>

                                                <View style={styles.cardActions}>
                                                    <Button
                                                        mode="outlined"
                                                        style={{ flex: 1, borderColor: '#ef4444' }}
                                                        textColor="#ef4444"
                                                        onPress={() => handleReject(booking.id)}
                                                    >
                                                        Reject
                                                    </Button>
                                                    <Button
                                                        mode="contained"
                                                        style={{ flex: 1 }}
                                                        buttonColor={theme.colors.primary}
                                                        onPress={() => handleAccept(booking.id)}
                                                        disabled={timers[booking.id] === 0}
                                                    >
                                                        Accept
                                                    </Button>
                                                </View>
                                            </Card.Content>
                                        </Card>
                                    </Animated.View>
                                ))}
                            </View>
                        )}

                        {/* Today's Schedule */}
                        <View style={[styles.sectionHeader, { marginTop: 32 }]}>
                            <Text style={styles.sectionTitle}>Today's Schedule</Text>
                        </View>

                        {displayToday.length === 0 ? (
                            <Card style={styles.emptyCard}>
                                <Card.Content style={{ alignItems: 'center', padding: 24 }}>
                                    <MaterialCommunityIcons name="calendar-blank" size={48} color="#cbd5e1" />
                                    <Text style={{ marginTop: 12, color: '#64748b' }}>No scheduled jobs for today.</Text>
                                </Card.Content>
                            </Card>
                        ) : (
                            <Card style={styles.scheduleCard}>
                                <Card.Content>
                                    {displayToday.map((booking: any, index: number) => (
                                        <View key={booking.id}>
                                            <View style={styles.scheduleItem}>
                                                <View style={styles.timeColumn}>
                                                    <Text style={styles.scheduleTime}>{booking.scheduledTime || booking.time}</Text>
                                                    <View style={styles.timelineLine} />
                                                </View>
                                                <View style={styles.scheduleContent}>
                                                    <View style={[styles.statusIndicator, { backgroundColor: '#f59e0b' }]} />
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.scheduleTitle}>{booking.serviceName}</Text>
                                                        <Text style={styles.scheduleCustomer}>for {booking.customerName}</Text>
                                                        <Text style={styles.scheduleAddress}>{booking.customerLocation?.address || booking.address}</Text>
                                                    </View>
                                                    <IconButton icon="chevron-right" onPress={() => navigation.navigate('BookingDetail', { bookingId: booking.id })} />
                                                </View>
                                            </View>
                                            {index < displayToday.length - 1 && <View style={{ height: 16 }} />}
                                        </View>
                                    ))}
                                </Card.Content>
                            </Card>
                        )}
                    </View>

                    {/* Right Column: Quick Actions & Updates */}
                    <View style={styles.rightColumn}>
                        <Card style={styles.actionCard}>
                            <Card.Content>
                                <Text style={styles.sectionTitle}>Quick Actions</Text>
                                <View style={styles.actionList}>
                                    <TouchableOpacity style={styles.actionItem} onPress={() => navigation.navigate('Services')}>
                                        <View style={[styles.actionIcon, { backgroundColor: '#ecfdf5' }]}>
                                            <MaterialCommunityIcons name="plus-circle" size={24} color="#10b981" />
                                        </View>
                                        <Text style={styles.actionText}>Add Service</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.actionItem} onPress={() => navigation.navigate('Earnings')}>
                                        <View style={[styles.actionIcon, { backgroundColor: '#eff6ff' }]}>
                                            <MaterialCommunityIcons name="wallet" size={24} color="#3b82f6" />
                                        </View>
                                        <Text style={styles.actionText}>Withdraw</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.actionItem} onPress={() => navigation.navigate('Profile')}>
                                        <View style={[styles.actionIcon, { backgroundColor: '#fff7ed' }]}>
                                            <MaterialCommunityIcons name="account-edit" size={24} color="#f59e0b" />
                                        </View>
                                        <Text style={styles.actionText}>Edit Profile</Text>
                                    </TouchableOpacity>
                                </View>
                            </Card.Content>
                        </Card>

                        <LinearGradient colors={['#1e293b', '#334155']} style={styles.promoCard}>
                            <MaterialCommunityIcons name="crown" size={32} color="#fbbf24" />
                            <Text style={styles.promoTitle}>Go Premium</Text>
                            <Text style={styles.promoText}>Get more visibility and 0% commission on your first 10 jobs.</Text>
                            <Button mode="contained" buttonColor="#fbbf24" textColor="#1e293b" style={{ marginTop: 12 }}>
                                Upgrade Now
                            </Button>
                        </LinearGradient>
                    </View>
                </View>
            </ScrollView>
        </WebLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 32,
    },
    hero: {
        borderRadius: 24,
        padding: 32,
        marginBottom: 32,
        position: 'relative',
        overflow: 'visible', // Allow stats to overlap
    },
    heroContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 40,
    },
    heroGreeting: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#ffffff',
        marginBottom: 8,
    },
    heroSubtitle: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.9)',
    },
    statsRow: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 24,
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#1e293b',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 13,
        color: '#64748b',
        fontWeight: '500',
    },
    statDivider: {
        width: 1,
        height: '100%',
        backgroundColor: '#e2e8f0',
    },
    mainGrid: {
        flexDirection: 'row',
        gap: 32,
        marginTop: 24, // Space for overlapping stats if needed, but here stats are inside hero container for simplicity in this layout
    },
    leftColumn: {
        flex: 2,
        minWidth: 500,
    },
    rightColumn: {
        flex: 1,
        minWidth: 300,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    seeAll: {
        color: theme.colors.primary,
        fontWeight: '600',
    },
    cardsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    requestCardWrapper: {
        flex: 1,
        minWidth: 300,
    },
    requestCard: {
        backgroundColor: '#ffffff',
        borderRadius: 16,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    customerName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    serviceName: {
        fontSize: 13,
        color: '#64748b',
    },
    priceChip: {
        backgroundColor: '#f0fdf4',
    },
    cardMeta: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 20,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
    },
    metaText: {
        fontSize: 13,
        color: '#64748b',
    },
    cardActions: {
        flexDirection: 'row',
        gap: 12,
    },
    scheduleCard: {
        backgroundColor: '#ffffff',
        borderRadius: 16,
        elevation: 2,
    },
    scheduleItem: {
        flexDirection: 'row',
    },
    timeColumn: {
        width: 80,
        alignItems: 'flex-end',
        paddingRight: 16,
    },
    scheduleTime: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1e293b',
    },
    timelineLine: {
        width: 2,
        flex: 1,
        backgroundColor: '#e2e8f0',
        marginRight: -1, // Align with right edge
        marginTop: 8,
    },
    scheduleContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8fafc',
        borderRadius: 12,
        padding: 16,
        gap: 12,
    },
    statusIndicator: {
        width: 4,
        height: 40,
        borderRadius: 2,
    },
    scheduleTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1e293b',
    },
    scheduleCustomer: {
        fontSize: 13,
        color: '#64748b',
    },
    scheduleAddress: {
        fontSize: 12,
        color: '#94a3b8',
        marginTop: 2,
    },
    actionCard: {
        backgroundColor: '#ffffff',
        borderRadius: 16,
        elevation: 2,
        marginBottom: 24,
    },
    actionList: {
        marginTop: 16,
        gap: 12,
    },
    actionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#f8fafc',
    },
    actionIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    actionText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#334155',
    },
    promoCard: {
        borderRadius: 16,
        padding: 24,
        alignItems: 'center',
    },
    promoTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#ffffff',
        marginTop: 12,
        marginBottom: 8,
    },
    promoText: {
        fontSize: 13,
        color: '#cbd5e1',
        textAlign: 'center',
        marginBottom: 16,
        lineHeight: 20,
    },
    emptyCard: {
        backgroundColor: '#ffffff',
        borderRadius: 16,
        elevation: 2,
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: '#cbd5e1',
    },
});
