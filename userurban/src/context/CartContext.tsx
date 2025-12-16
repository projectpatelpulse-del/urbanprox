import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { api, checkAuth } from '../services/api';

export interface CartItem {
    id: string;
    title: string;
    price: number;
    image: any;
    quantity: number;
    rating?: number;
    vendorId?: string;
    addons?: any[];
}

interface CartContextType {
    items: CartItem[];
    addToCart: (item: CartItem) => void;
    removeFromCart: (id: string) => void;
    updateQuantity: (id: string, quantity: number) => void;
    updateItemVendor: (id: string, vendorId: string) => void;
    clearCart: () => void;
    cartTotal: number;
    cartCount: number;
    scheduleAutoClear: () => void;
    cancelAutoClear: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
    const [items, setItems] = useState<CartItem[]>([]);

    useEffect(() => {
        const loadCart = async () => {
            const isAuthenticated = await checkAuth();
            if (isAuthenticated) {
                try {
                    const cartData = await api.getCart();
                    if (cartData && cartData.items) {
                        const mappedItems = cartData.items.map((item: any) => ({
                            id: item.serviceId,
                            vendorId: item.vendorId,
                            title: item.title,
                            price: item.price,
                            image: { uri: item.image },
                            quantity: item.quantity,
                            addons: item.addons || []
                        }));
                        setItems(mappedItems);
                    }
                } catch (error) {
                    console.error('Failed to load cart', error);
                }
            }
        };
        loadCart();
    }, []);

    const addToCart = async (newItem: CartItem) => {
        setItems((prevItems) => {
            const existingItem = prevItems.find((item) => item.id === newItem.id);
            if (existingItem) {
                return prevItems.map((item) =>
                    item.id === newItem.id
                        ? { ...item, quantity: item.quantity + 1, addons: newItem.addons } // Update addons if re-adding
                        : item
                );
            }
            return [...prevItems, { ...newItem, quantity: 1 }];
        });

        try {
            await api.addToCart({
                id: newItem.id,
                vendorId: newItem.vendorId,
                title: newItem.title,
                price: newItem.price,
                image: newItem.image?.uri || newItem.image,
                quantity: 1,
                addons: newItem.addons
            });
        } catch (error) {
            console.error('Failed to add to cart', error);
        }
    };

    const removeFromCart = async (id: string) => {
        setItems((prevItems) => prevItems.filter((item) => item.id !== id));
        try {
            await api.removeFromCart(id);
        } catch (error) {
            console.error('Failed to remove from cart', error);
        }
    };

    const updateQuantity = async (id: string, quantity: number) => {
        if (quantity <= 0) {
            removeFromCart(id);
            return;
        }
        setItems((prevItems) =>
            prevItems.map((item) =>
                item.id === id ? { ...item, quantity } : item
            )
        );
        try {
            await api.updateCartItem(id, quantity);
        } catch (error) {
            console.error('Failed to update cart quantity', error);
        }
    };

    const updateItemVendor = async (id: string, vendorId: string) => {
        setItems((prevItems) =>
            prevItems.map((item) =>
                item.id === id ? { ...item, vendorId } : item
            )
        );
        try {
            await api.updateCartItem(id, undefined, vendorId);
        } catch (error) {
            console.error('Failed to update item vendor', error);
        }
    };

    const clearCart = async () => {
        setItems([]);
        try {
            await api.clearCart();
        } catch (error) {
            console.error('Failed to clear cart', error);
        }
    };

    const clearTimerRef = React.useRef<NodeJS.Timeout | null>(null);

    const scheduleAutoClear = () => {
        // Auto-clear disabled by request
        // if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
        // console.log('⏳ Cart auto-clear scheduled in 5 seconds...');
        // const timer = setTimeout(() => {
        //     console.log('🧹 Auto-clearing cart now');
        //     clearCart();
        // }, 5000); // 5 seconds
        // clearTimerRef.current = timer;
    };

    const cancelAutoClear = () => {
        if (clearTimerRef.current) {
            console.log('🛑 Cart auto-clear cancelled');
            clearTimeout(clearTimerRef.current);
            clearTimerRef.current = null;
        }
    };

    const cartTotal = items.reduce((total, item) => {
        const addonsTotal = (item.addons || []).reduce((sum, addon) => sum + (Number(addon.price) || 0), 0);
        return total + (item.price + addonsTotal) * item.quantity;
    }, 0);
    const cartCount = items.reduce((count, item) => count + item.quantity, 0);

    return (
        <CartContext.Provider
            value={{
                items,
                addToCart,
                removeFromCart,
                updateQuantity,
                updateItemVendor,
                clearCart,
                scheduleAutoClear,
                cancelAutoClear,
                cartTotal,
                cartCount,
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};
