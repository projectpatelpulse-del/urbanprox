import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography, borderRadius, shadows } from '../../theme/tokens';
import { AppButton } from '../../components/ui/AppButton';

const { width } = Dimensions.get('window');

export const TrackJobScreen = ({ navigation, route }: any) => {
    const { colors } = useTheme();
    const [statusIndex, setStatusIndex] = useState(0);
    const progress = new Animated.Value(0);

    const STATUS_STEPS = [
        { title: 'Booking Confirmed', time: '10:00 AM', active: true },
        { title: 'Provider Assigned', time: '10:05 AM', active: true },
        { title: 'Out for Service', time: '10:30 AM', active: true },
        { title: 'Arrived', time: '10:45 AM', active: false },
        { title: 'Job Started', time: '-', active: false },
    ];

    useEffect(() => {
        // Simulate progress
        Animated.timing(progress, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: false,
        }).start();

        // Simulate status updates
        const timer = setInterval(() => {
            setStatusIndex((prev) => (prev < 3 ? prev + 1 : prev));
        }, 3000);

        return () => clearInterval(timer);
    }, []);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
            <View style={[styles.header, { backgroundColor: colors.background }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Track Job</Text>
                <View style={{ width: 24 }} />
            </View>

            {/* Map Placeholder */}
            <View style={styles.mapContainer}>
                <Image
                    source={{ uri: 'https://i.imgur.com/4h8i9f4.png' }} // Placeholder map image
                    style={styles.mapImage}
                    resizeMode="cover"
                />
                <View style={styles.providerMarker}>
                    <Image
                        source={{ uri: 'https://randomuser.me/api/portraits/men/32.jpg' }}
                        style={[styles.markerImage, { borderColor: colors.white }]}
                    />
                    <View style={styles.markerPulse} />
                </View>
            </View>

            <View style={[styles.bottomSheet, { backgroundColor: colors.surface }]}>
                <View style={styles.providerCard}>
                    <Image
                        source={{ uri: 'https://randomuser.me/api/portraits/men/32.jpg' }}
                        style={styles.providerImage}
                    />
                    <View style={styles.providerInfo}>
                        <Text style={[styles.providerName, { color: colors.text }]}>Rahul Kumar</Text>
                        <Text style={[styles.providerRole, { color: colors.textSecondary }]}>Expert Technician</Text>
                        <View style={styles.ratingRow}>
                            <Ionicons name="star" size={14} color="#FFD700" />
                            <Text style={[styles.ratingText, { color: colors.textSecondary }]}>4.8 (120 reviews)</Text>
                        </View>
                    </View>
                    <View style={styles.actionButtons}>
                        <TouchableOpacity style={[styles.callButton, { backgroundColor: colors.primary }]}>
                            <Ionicons name="call" size={20} color={colors.white} />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.messageButton, { backgroundColor: colors.background, borderColor: colors.primary }]}>
                            <Ionicons name="chatbubble" size={20} color={colors.primary} />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />

                <Text style={[styles.timelineTitle, { color: colors.text }]}>Job Status</Text>
                <View style={styles.timeline}>
                    {STATUS_STEPS.map((step, index) => (
                        <View key={index} style={styles.timelineItem}>
                            <View style={styles.timelineLeft}>
                                <View style={[
                                    styles.timelineDot,
                                    { backgroundColor: colors.background, borderColor: colors.border },
                                    index <= statusIndex ? { backgroundColor: colors.primary, borderColor: colors.primary } : null
                                ]}>
                                    {index <= statusIndex && <Ionicons name="checkmark" size={12} color={colors.white} />}
                                </View>
                                {index < STATUS_STEPS.length - 1 && (
                                    <View style={[
                                        styles.timelineLine,
                                        { backgroundColor: colors.border },
                                        index < statusIndex ? { backgroundColor: colors.primary } : null
                                    ]} />
                                )}
                            </View>
                            <View style={styles.timelineContent}>
                                <Text style={[
                                    styles.timelineStepTitle,
                                    { color: colors.textSecondary },
                                    index <= statusIndex ? { color: colors.text, fontWeight: 'bold' } : null
                                ]}>{step.title}</Text>
                                <Text style={[styles.timelineTime, { color: colors.textSecondary }]}>{step.time}</Text>
                            </View>
                        </View>
                    ))}
                </View>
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
        zIndex: 10,
    },
    backButton: {
        padding: spacing.xs,
    },
    headerTitle: {
        ...typography.h2,
    },
    mapContainer: {
        height: '40%',
        width: '100%',
        position: 'relative',
    },
    mapImage: {
        width: '100%',
        height: '100%',
    },
    providerMarker: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    markerImage: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 2,
        zIndex: 2,
    },
    markerPulse: {
        position: 'absolute',
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'rgba(233, 30, 99, 0.3)', // Pinkish pulse
        zIndex: 1,
    },
    bottomSheet: {
        flex: 1,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        marginTop: -20,
        padding: spacing.m,
        ...shadows.medium,
    },
    providerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.m,
    },
    providerImage: {
        width: 60,
        height: 60,
        borderRadius: 30,
        marginRight: spacing.m,
    },
    providerInfo: {
        flex: 1,
    },
    providerName: {
        ...typography.h3,
    },
    providerRole: {
        ...typography.body,
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    ratingText: {
        ...typography.caption,
        marginLeft: 4,
    },
    actionButtons: {
        flexDirection: 'row',
    },
    callButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.s,
    },
    messageButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    divider: {
        height: 1,
        marginVertical: spacing.m,
    },
    timelineTitle: {
        ...typography.h3,
        marginBottom: spacing.m,
    },
    timeline: {
        paddingLeft: spacing.s,
    },
    timelineItem: {
        flexDirection: 'row',
        marginBottom: 24,
    },
    timelineLeft: {
        alignItems: 'center',
        marginRight: spacing.m,
        width: 20,
    },
    timelineDot: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    timelineLine: {
        position: 'absolute',
        top: 20,
        bottom: -24,
        width: 2,
        zIndex: 1,
    },
    timelineContent: {
        flex: 1,
        justifyContent: 'center',
    },
    timelineStepTitle: {
        ...typography.body,
        marginBottom: 2,
    },
    timelineTime: {
        ...typography.caption,
    },
});
