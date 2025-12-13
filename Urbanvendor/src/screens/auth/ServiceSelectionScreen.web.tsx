import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Dimensions, Modal } from 'react-native';
import { Card, Title, Text, Checkbox, Button, IconButton } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppDispatch, useAppSelector } from '@/store';
import { updateVendorServices } from '@/store/slices/authSlice';
import { serviceAPI } from '@/services/api';

export default function ServiceSelectionScreenWeb({ navigation }: any) {
    const [currentCategories, setCurrentCategories] = useState<any[]>([]);
    const [breadcrumbs, setBreadcrumbs] = useState<any[]>([]);
    const [selectedServices, setSelectedServices] = useState<string[]>([]);
    const [selectedServiceObjects, setSelectedServiceObjects] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const dispatch = useAppDispatch();
    const { user } = useAppSelector(state => state.auth);

    useEffect(() => {
        loadMainCategories();

        if (user?.services && user.services.length > 0) {
            const existingIds = user.services.map((s: any) => s.id || s._id);
            setSelectedServices(existingIds);
            setSelectedServiceObjects(user.services);
        }
    }, []);

    const loadMainCategories = async () => {
        setIsLoading(true);
        try {
            const response = await serviceAPI.getCategories('main');
            if (response.data.success) {
                setCurrentCategories(response.data.data as any[]);
            }
        } catch (error) {
            console.error('Failed to load main categories:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const loadSubCategories = async (parentId: string) => {
        setIsLoading(true);
        try {
            const response = await serviceAPI.getCategories(undefined, parentId);
            if (response.data.success) {
                setCurrentCategories(response.data.data as any[]);
            }
        } catch (error) {
            console.error('Failed to load sub categories:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCategoryPress = (category: any) => {
        const categoryId = category.id || category._id;

        if (breadcrumbs.length < 2) {
            setBreadcrumbs([...breadcrumbs, category]);
            loadSubCategories(categoryId);
        } else {
            toggleService(category);
        }
    };

    const handleBack = () => {
        if (breadcrumbs.length === 0) {
            navigation.goBack();
            return;
        }

        const newBreadcrumbs = [...breadcrumbs];
        newBreadcrumbs.pop();
        setBreadcrumbs(newBreadcrumbs);

        if (newBreadcrumbs.length === 0) {
            loadMainCategories();
        } else {
            const lastParent = newBreadcrumbs[newBreadcrumbs.length - 1];
            loadSubCategories(lastParent.id || lastParent._id);
        }
    };

    const toggleService = (service: any) => {
        const serviceId = service.id || service._id;
        const isSelected = selectedServices.includes(serviceId);

        if (isSelected) {
            setSelectedServices(prev => prev.filter(id => id !== serviceId));
            setSelectedServiceObjects(prev => prev.filter(s => (s.id || s._id) !== serviceId));
        } else {
            setSelectedServices(prev => [...prev, serviceId]);
            setSelectedServiceObjects(prev => [...prev, {
                id: serviceId,
                name: service.name,
                icon: service.icon,
                color: service.color,
                basePrice: service.basePrice,
                image: service.image,
                active: true
            }]);
        }
    };

    const handleNext = async () => {
        setIsSubmitting(true);
        try {
            await dispatch(updateVendorServices(selectedServiceObjects)).unwrap();

            navigation.navigate('MainTabs', {
                screen: 'Services',
                params: { addedServiceIds: selectedServices },
            });
        } catch (error) {
            console.error('Failed to save services:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const getCurrentTitle = () => {
        if (breadcrumbs.length === 0) return 'Select Category';
        if (breadcrumbs.length === 1) return 'Select Sub-Category';
        return 'Select Services';
    };

    const getCurrentSubtitle = () => {
        if (breadcrumbs.length === 0) return 'Choose a main category to start';
        if (breadcrumbs.length === 1) return `Choose a sub-category in ${breadcrumbs[0].name}`;
        return `Select services in ${breadcrumbs[1].name}`;
    };

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#6366f1" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <LinearGradient colors={['#6366f1', '#8b5cf6']} style={styles.headerGradient}>
                    <View style={styles.headerContent}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                            {breadcrumbs.length > 0 && (
                                <IconButton
                                    icon="arrow-left"
                                    iconColor="white"
                                    size={28}
                                    onPress={handleBack}
                                    style={{ marginLeft: -12, marginRight: 8 }}
                                />
                            )}
                            <Title style={[styles.headerTitle, { marginBottom: 0 }]}>{getCurrentTitle()}</Title>
                        </View>
                        <Text style={styles.headerSubtitle}>{getCurrentSubtitle()}</Text>
                    </View>
                </LinearGradient>
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
                {currentCategories.length === 0 ? (
                    <View style={{ alignItems: 'center', marginTop: 40 }}>
                        <Text style={{ fontSize: 18, color: '#94a3b8' }}>No categories found.</Text>
                    </View>
                ) : (
                    <View style={styles.gridContainer}>
                        {currentCategories.map(item => {
                            const itemId = item.id || item._id;
                            const isSelected = selectedServices.includes(itemId);
                            const color = item.color || '#6366f1';
                            const isLeaf = breadcrumbs.length >= 2;

                            return (
                                <TouchableOpacity
                                    key={itemId}
                                    style={[
                                        styles.gridItem,
                                        isLeaf && isSelected && styles.gridItemSelected,
                                        { borderColor: isLeaf && isSelected ? color : '#e5e7eb' }
                                    ]}
                                    onPress={() => handleCategoryPress(item)}
                                    activeOpacity={0.9}
                                >
                                    <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
                                        {item.image ? (
                                            <MaterialCommunityIcons name="image" size={32} color={color} />
                                        ) : (
                                            <MaterialCommunityIcons name={item.icon as any || 'shape'} size={32} color={color} />
                                        )}
                                    </View>
                                    <Text style={styles.serviceName}>{item.name}</Text>

                                    {isLeaf ? (
                                        <View style={styles.checkboxContainer}>
                                            <Checkbox
                                                status={isSelected ? 'checked' : 'unchecked'}
                                                onPress={() => toggleService(item)}
                                                color={color}
                                            />
                                        </View>
                                    ) : (
                                        <View style={styles.checkboxContainer}>
                                            <MaterialCommunityIcons name="chevron-right" size={24} color="#94a3b8" />
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
            </ScrollView>

            <View style={styles.footer}>
                <View style={styles.footerContent}>
                    <Button
                        mode="outlined"
                        onPress={() => navigation.goBack()}
                        style={styles.cancelButton}
                        textColor="#64748b"
                    >
                        Cancel
                    </Button>
                    <Button
                        mode="contained"
                        onPress={handleNext}
                        style={styles.saveButton}
                        loading={isSubmitting}
                        disabled={selectedServices.length === 0 || isSubmitting}
                    >
                        Save {selectedServices.length} Services
                    </Button>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
        height: Platform.OS === 'web' ? ('100vh' as any) : '100%',
        position: 'relative',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        height: 120,
        width: '100%',
    },
    headerGradient: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 40,
    },
    headerContent: {
        maxWidth: 1200,
        width: '100%',
        alignSelf: 'center',
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 8,
    },
    headerSubtitle: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.9)',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 40,
        paddingBottom: 120, // Increased space for footer
        alignItems: 'center',
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 20,
        maxWidth: 1200,
        width: '100%',
    },
    gridItem: {
        width: 280,
        height: 180,
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        position: 'relative',
        cursor: 'pointer',
    } as any,
    gridItemSelected: {
        backgroundColor: '#ffffff',
        elevation: 4,
        transform: [{ scale: 1.02 }],
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    serviceName: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1e293b',
        textAlign: 'center',
    },
    checkboxContainer: {
        position: 'absolute',
        top: 12,
        right: 12,
    },
    showMoreButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 32,
        paddingVertical: 12,
        paddingHorizontal: 24,
        backgroundColor: '#eef2ff',
        borderRadius: 30,
        borderWidth: 1,
        borderColor: '#c7d2fe',
    },
    showMoreText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#6366f1',
        marginRight: 8,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'white',
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0',
        paddingVertical: 20,
        paddingHorizontal: 40,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        zIndex: 100,
    },
    footerContent: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        maxWidth: 1200,
        width: '100%',
        alignSelf: 'center',
        gap: 16,
    },
    cancelButton: {
        borderColor: '#cbd5e1',
        width: 120,
    },
    saveButton: {
        backgroundColor: '#6366f1',
        width: 200,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 16,
        width: '100%',
        maxWidth: 1000,
        height: '90%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 24,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    closeButton: {
        padding: 8,
    },
    modalScrollContent: {
        padding: 24,
    },
    modalFooter: {
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0',
        alignItems: 'flex-end',
    },
    doneButton: {
        backgroundColor: '#6366f1',
        width: 120,
    },
});
