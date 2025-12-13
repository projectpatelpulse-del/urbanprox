import React from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Card, Text, Button, DataTable, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import WebLayout from '@/components/WebLayout';
import { theme } from '@/theme/theme';

export default function EarningsDashboard() {
    const transactions = [
        { id: 1, date: 'Today, 4:30 PM', description: 'AC Service - Rahul Verma', amount: '+ ₹750', status: 'Completed' },
        { id: 2, date: 'Yesterday, 2:00 PM', description: 'Full Home Cleaning - Karan Singh', amount: '+ ₹1,500', status: 'Completed' },
        { id: 3, date: '20 Nov, 10:00 AM', description: 'Weekly Payout', amount: '- ₹5,200', status: 'Processed' },
        { id: 4, date: '18 Nov, 6:00 PM', description: 'Deep Cleaning - Sneha Kapoor', amount: '+ ₹1,200', status: 'Completed' },
    ];

    return (
        <WebLayout
            title="Earnings"
            subtitle="Track your revenue and payouts."
            actions={
                <Button mode="outlined" icon="download" style={{ borderColor: '#e2e8f0' }}>
                    Export Report
                </Button>
            }
        >
            <ScrollView style={styles.container}>
                {/* Summary Cards */}
                <View style={styles.summaryGrid}>
                    <LinearGradient colors={['#10b981', '#059669']} style={styles.summaryCard}>
                        <View style={styles.summaryIcon}>
                            <MaterialCommunityIcons name="wallet" size={32} color="rgba(255,255,255,0.8)" />
                        </View>
                        <Text style={styles.summaryLabel}>Total Earnings</Text>
                        <Text style={styles.summaryValue}>₹24,500</Text>
                        <Text style={styles.summaryTrend}>+15% from last month</Text>
                    </LinearGradient>

                    <Card style={styles.statCard}>
                        <Card.Content>
                            <Text style={styles.statLabel}>Pending Payout</Text>
                            <Text style={styles.statValue}>₹2,250</Text>
                            <Text style={styles.statSub}>Processing on Friday</Text>
                        </Card.Content>
                    </Card>

                    <Card style={styles.statCard}>
                        <Card.Content>
                            <Text style={styles.statLabel}>Jobs Completed</Text>
                            <Text style={styles.statValue}>48</Text>
                            <Text style={styles.statSub}>This month</Text>
                        </Card.Content>
                    </Card>
                </View>

                {/* Main Content */}
                <View style={styles.contentGrid}>
                    {/* Transaction History */}
                    <Card style={styles.tableCard}>
                        <Card.Content>
                            <Text style={styles.sectionTitle}>Recent Transactions</Text>
                            <DataTable>
                                <DataTable.Header>
                                    <DataTable.Title>Date</DataTable.Title>
                                    <DataTable.Title style={{ flex: 2 }}>Description</DataTable.Title>
                                    <DataTable.Title>Status</DataTable.Title>
                                    <DataTable.Title numeric>Amount</DataTable.Title>
                                </DataTable.Header>

                                {transactions.map((t) => (
                                    <DataTable.Row key={t.id}>
                                        <DataTable.Cell>{t.date}</DataTable.Cell>
                                        <DataTable.Cell style={{ flex: 2 }}>{t.description}</DataTable.Cell>
                                        <DataTable.Cell>
                                            <Text style={{ color: t.status === 'Processed' ? '#3b82f6' : '#10b981', fontWeight: '500' }}>
                                                {t.status}
                                            </Text>
                                        </DataTable.Cell>
                                        <DataTable.Cell numeric>
                                            <Text style={{ fontWeight: 'bold', color: t.amount.startsWith('-') ? '#ef4444' : '#10b981' }}>
                                                {t.amount}
                                            </Text>
                                        </DataTable.Cell>
                                    </DataTable.Row>
                                ))}
                            </DataTable>
                        </Card.Content>
                    </Card>

                    {/* Payout Info */}
                    <Card style={styles.infoCard}>
                        <Card.Content>
                            <Text style={styles.sectionTitle}>Payout Method</Text>
                            <View style={styles.bankInfo}>
                                <View style={styles.bankIcon}>
                                    <MaterialCommunityIcons name="bank" size={24} color="#6366f1" />
                                </View>
                                <View>
                                    <Text style={styles.bankName}>HDFC Bank</Text>
                                    <Text style={styles.accountNumber}>**** **** **** 4582</Text>
                                </View>
                                <Button mode="text" style={{ marginLeft: 'auto' }}>Edit</Button>
                            </View>
                            <Divider style={{ marginVertical: 16 }} />
                            <Text style={styles.infoText}>
                                Payouts are processed every Friday for earnings from the previous week.
                            </Text>
                        </Card.Content>
                    </Card>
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
    summaryGrid: {
        flexDirection: 'row',
        gap: 24,
        marginBottom: 32,
    },
    summaryCard: {
        flex: 1,
        padding: 24,
        borderRadius: 16,
        minWidth: 250,
    },
    summaryIcon: {
        marginBottom: 16,
    },
    summaryLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        marginBottom: 4,
    },
    summaryValue: {
        color: '#ffffff',
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    summaryTrend: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 12,
        fontWeight: '500',
    },
    statCard: {
        flex: 1,
        backgroundColor: '#ffffff',
        borderRadius: 16,
        justifyContent: 'center',
        minWidth: 250,
    },
    statLabel: {
        color: '#64748b',
        fontSize: 14,
        marginBottom: 8,
    },
    statValue: {
        color: '#1e293b',
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    statSub: {
        color: '#94a3b8',
        fontSize: 12,
    },
    contentGrid: {
        flexDirection: 'row',
        gap: 24,
        flexWrap: 'wrap',
    },
    tableCard: {
        flex: 2,
        backgroundColor: '#ffffff',
        borderRadius: 16,
        minWidth: 500,
    },
    infoCard: {
        flex: 1,
        backgroundColor: '#ffffff',
        borderRadius: 16,
        minWidth: 300,
        // height: 'fit-content' as any, // 'fit-content' is not a valid DimensionValue in RN types, but works in web. Using 'auto' or removing it is safer.
        alignSelf: 'flex-start', // This often achieves the same "fit content" behavior in flex containers
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1e293b',
        marginBottom: 16,
    },
    bankInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        padding: 12,
        backgroundColor: '#f8fafc',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    bankIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#e0e7ff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    bankName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1e293b',
    },
    accountNumber: {
        fontSize: 14,
        color: '#64748b',
    },
    infoText: {
        fontSize: 13,
        color: '#64748b',
        lineHeight: 20,
    },
});
