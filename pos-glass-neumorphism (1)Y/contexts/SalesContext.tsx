
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { CartItem, Sale, Product } from '../types';
import * as db from '../services/db';
import { useProducts } from './ProductContext';

interface SalesContextType {
    cart: CartItem[];
    addToCart: (product: Product) => void;
    removeFromCart: (productId: string) => void;
    updateCartQuantity: (productId: string, quantity: number) => void;
    clearCart: () => void;
    sales: Sale[];
    createSale: (saleData: Omit<Sale, 'id' | 'date'>) => Promise<{ success: boolean; message?: string; sale?: Sale }>;
    updateSale: (originalSale: Sale, updatedSale: Sale, reason: string, user: string) => Promise<void>;
}

const SalesContext = createContext<SalesContextType | undefined>(undefined);

export const SalesProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { products, adjustProductStock } = useProducts();
    const [cart, setCart] = useState<CartItem[]>([]);
    const [sales, setSales] = useState<Sale[]>([]);

    useEffect(() => {
        setSales(db.getSales());
    }, []);

    const addToCart = useCallback((product: Product) => {
        if (product.stock <= 0) return;
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.id === product.id);
            if (existingItem) {
                if (existingItem.quantity < product.stock) {
                    return prevCart.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
                }
                return prevCart;
            }
            return [...prevCart, { ...product, quantity: 1 }];
        });
    }, []);
    
    const removeFromCart = useCallback((productId: string) => {
        setCart(prevCart => prevCart.filter(item => item.id !== productId));
    }, []);

    const updateCartQuantity = useCallback((productId: string, quantity: number) => {
        const product = products.find(p => p.id === productId);
        if (!product) return;
        const newQuantity = Math.min(quantity, product.stock);

        if (newQuantity <= 0) {
            removeFromCart(productId);
        } else {
            setCart(prevCart => prevCart.map(item => item.id === productId ? { ...item, quantity: newQuantity } : item));
        }
    }, [products, removeFromCart]);

    const clearCart = () => setCart([]);

    const createSale = async (saleData: Omit<Sale, 'id' | 'date'>): Promise<{ success: boolean, message?: string, sale?: Sale }> => {
        const newSale: Sale = { ...saleData, id: `SALE-${Date.now()}`, date: new Date().toISOString() };
        
        for (const item of newSale.items) {
            const success = await adjustProductStock(item.id, -item.quantity, `Sale #${newSale.id.substring(5,10)}`);
            if (!success) {
                const product = products.find(p => p.id === item.id);
                return { success: false, message: `Not enough stock for ${product?.name}.`};
            }
        }

        const updatedSales = [...sales, newSale];
        setSales(updatedSales);
        db.saveSales(updatedSales);
        return { success: true, sale: newSale };
    };

    const updateSale = async (originalSale: Sale, updatedSale: Sale, reason: string, user: string) => {
        const stockAdjustments = new Map<string, number>();
        originalSale.items.forEach(item => {
            stockAdjustments.set(item.id, (stockAdjustments.get(item.id) || 0) + item.quantity);
        });
        updatedSale.items.forEach(item => {
            stockAdjustments.set(item.id, (stockAdjustments.get(item.id) || 0) - item.quantity);
        });

        for (const [productId, change] of stockAdjustments.entries()) {
            if (change !== 0) {
                await adjustProductStock(productId, change, reason);
            }
        }
        
        const updatedSales = sales.map(s => s.id === updatedSale.id ? updatedSale : s);
        setSales(updatedSales);
        db.saveSales(updatedSales);
    };

    return (
        <SalesContext.Provider value={{
            cart, addToCart, removeFromCart, updateCartQuantity, clearCart,
            sales, createSale, updateSale
        }}>
            {children}
        </SalesContext.Provider>
    );
};

export const useSales = () => {
    const context = useContext(SalesContext);
    if (context === undefined) {
        throw new Error('useSales must be used within a SalesProvider');
    }
    return context;
};
