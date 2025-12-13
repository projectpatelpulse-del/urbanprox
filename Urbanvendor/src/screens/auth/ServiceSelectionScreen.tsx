import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform, BackHandler } from 'react-native';
import { Card, Title, Text, Checkbox, Button, IconButton } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppDispatch, useAppSelector } from '@/store';
import { updateVendorServices } from '@/store/slices/authSlice';
import { serviceAPI } from '@/services/api';

export default function ServiceSelectionScreen({ navigation }: any) {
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

    // Pre-select existing services
    if (user?.services && user.services.length > 0) {
      const existingIds = user.services.map((s: any) => s.id || s._id);
      setSelectedServices(existingIds);
      setSelectedServiceObjects(user.services);
    }

    // Handle hardware back button
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (breadcrumbs.length > 0) {
        handleBack();
        return true;
      }
      return false;
    });

    return () => backHandler.remove();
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
      // Use parentCategory param as fixed in api.ts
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

    // Logic: Main (0) -> Sub (1) -> Child/Service (2)
    // If we are at Main or Sub level, drill down
    if (breadcrumbs.length < 2) {
      setBreadcrumbs([...breadcrumbs, category]);
      loadSubCategories(categoryId);
    } else {
      // We are at leaf level (Child), toggle selection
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
      // Ensure we store a consistent object structure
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
      // Merge existing user services with new selections to avoid duplicates or data loss
      // Actually, selectedServiceObjects should already contain everything we want to save
      // if we initialized it correctly.

      // However, if the user unselected something that was previously there, it should be removed.
      // So selectedServiceObjects IS the source of truth.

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
    if (breadcrumbs.length === 0) return 'Choose a main category';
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
    <LinearGradient colors={['#6366f1', '#8b5cf6']} style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          iconColor="white"
          size={24}
          onPress={handleBack}
        />
        <Text style={styles.headerTitle}>{getCurrentTitle()}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.subtitle}>{getCurrentSubtitle()}</Text>

              {currentCategories.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No categories found.</Text>
                </View>
              ) : (
                currentCategories.map(item => {
                  const itemId = item.id || item._id;
                  const isSelected = selectedServices.includes(itemId);
                  const color = item.color || '#6366f1';
                  const isLeaf = breadcrumbs.length >= 2;

                  return (
                    <TouchableOpacity
                      key={itemId}
                      style={[
                        styles.serviceItem,
                        isLeaf && isSelected && styles.serviceItemSelected,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => handleCategoryPress(item)}
                    >
                      <View
                        style={[
                          styles.serviceIconCircle,
                          { backgroundColor: `${color}20` },
                        ]}
                      >
                        {item.image ? (
                          <MaterialCommunityIcons name="image" size={22} color={color} />
                        ) : (
                          <MaterialCommunityIcons
                            name={item.icon as any || 'shape'}
                            size={22}
                            color={color}
                          />
                        )}
                      </View>
                      <View style={styles.serviceTextWrapper}>
                        <Text style={styles.serviceName}>{item.name}</Text>
                        {isLeaf && (
                          <Text style={styles.serviceHint}>
                            Tap to {isSelected ? 'remove' : 'add'}
                          </Text>
                        )}
                      </View>
                      {isLeaf ? (
                        <Checkbox
                          status={isSelected ? 'checked' : 'unchecked'}
                          onPress={() => toggleService(item)}
                        />
                      ) : (
                        <MaterialCommunityIcons name="chevron-right" size={24} color="#94a3b8" />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </Card.Content>
          </Card>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={handleNext}
          style={styles.saveButton}
          disabled={selectedServices.length === 0 || isSubmitting}
          loading={isSubmitting}
        >
          Save Selected Services ({selectedServices.length})
        </Button>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    height: Platform.OS === 'web' ? ('100vh' as any) : '100%',
    overflow: 'hidden', // Ensure content doesn't spill out on web
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  card: {
    elevation: 8,
    borderRadius: 16,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 30,
    color: '#64748b',
  },
  serviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  serviceItemSelected: {
    borderColor: '#6366f1',
    backgroundColor: '#eef2ff',
  },
  serviceIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  serviceTextWrapper: {
    flex: 1,
  },
  serviceName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  serviceHint: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  footer: {
    padding: 20,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  saveButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 6,
  },
  emptyState: {
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 16,
  },
});
