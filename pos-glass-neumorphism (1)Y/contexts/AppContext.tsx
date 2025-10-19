
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Product, CartItem, Sale, Expense, User, StoredUser } from '../types';
import * as db from '../services/db';
import { useAuth } from './AuthContext';

interface AppSettings {
    currency: string;
    lowStockThreshold: number;
}

interface AppContextType {
    products: Product[];
    addProduct: (product: Omit<Product, 'id'>) => Promise<void>;
    addMultipleProducts: (newProducts: Omit<Product, 'id'>[]) => Promise<void>;
    updateProduct: (product: Product) => Promise<void>;
    deleteProduct: (productId: string) => Promise<void>;
    cart: CartItem[];
    addToCart: (product: Product) => void;
    removeFromCart: (productId: string) => void;
    updateCartQuantity: (productId: string, quantity: number) => void;
    clearCart: () => void;
    sales: Sale[];
    createSale: (saleData: Omit<Sale, 'id' | 'date'>) => Promise<{ success: boolean; message?: string; sale?: Sale }>;
    updateSale: (originalSale: Sale, updatedSale: Sale, reason: string, user: string) => Promise<void>;
    expenses: Expense[];
    addExpense: (expense: Omit<Expense, 'id'>) => Promise<void>;
    updateExpense: (expense: Expense) => Promise<void>;
    deleteExpense: (expenseId: string) => Promise<void>;
    settings: AppSettings;
    updateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
    users: User[];
    addUser: (user: Omit<StoredUser, 'id'>) => Promise<void>;
    updateUser: (user: StoredUser) => Promise<void>;
    deleteUser: (userId: number) => Promise<void>;
    resetData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppContextProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [sales, setSales] = useState<Sale[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [settings, setSettings] = useState<AppSettings>({ currency: 'LYD', lowStockThreshold: 10 });
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(() => {
        setProducts(db.getProducts());
        setSales(db.getSales());
        setExpenses(db.getExpenses());
        setSettings(db.getSettings());
        setUsers(db.getUsers());
        setLoading(false);
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Products
    const addProduct = async (productData: Omit<Product, 'id'>) => {
        const newProduct: Product = {
            ...productData,
            id: `PROD-${Date.now()}`,
            stockHistory: [{
                date: new Date().toISOString(),
                user: user?.username || 'system',
                reason: 'Initial stock',
                change: productData.stock,
                newStock: productData.stock,
            }]
        };
        const updatedProducts = [...products, newProduct];
        setProducts(updatedProducts);
        db.saveProducts(updatedProducts);
    };
    
    const addMultipleProducts = async (newProductsData: Omit<Product, 'id'>[]) => {
        const newProducts: Product[] = newProductsData.map((productData, index) => ({
             ...productData,
            id: `PROD-${Date.now()}-${index}`,
            stockHistory: [{
                date: new Date().toISOString(),
                user: user?.username || 'system',
                reason: 'Initial stock',
                change: productData.stock,
                newStock: productData.stock,
            }]
        }));
        const updatedProducts = [...products, ...newProducts];
        setProducts(updatedProducts);
        db.saveProducts(updatedProducts);
    };

    const updateProduct = async (updatedProduct: Product) => {
        const updatedProducts = products.map(p => p.id === updatedProduct.id ? updatedProduct : p);
        setProducts(updatedProducts);
        db.saveProducts(updatedProducts);
    };

    const deleteProduct = async (productId: string) => {
        const updatedProducts = products.filter(p => p.id !== productId);
        setProducts(updatedProducts);
        db.saveProducts(updatedProducts);
    };

    // Cart
    const addToCart = (product: Product) => {
        if (product.stock <= 0) return;
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.id === product.id);
            if (existingItem) {
                if (existingItem.quantity < product.stock) {
                    return prevCart.map(item =>
                        item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
                    );
                }
                return prevCart;
            }
            return [...prevCart, { ...product, quantity: 1 }];
        });
    };

    const removeFromCart = (productId: string) => {
        setCart(prevCart => prevCart.filter(item => item.id !== productId));
    };

    const updateCartQuantity = (productId: string, quantity: number) => {
        const product = products.find(p => p.id === productId);
        if (!product) return;
        const newQuantity = Math.min(quantity, product.stock);

        if (newQuantity <= 0) {
            removeFromCart(productId);
        } else {
            setCart(prevCart => prevCart.map(item =>
                item.id === productId ? { ...item, quantity: newQuantity } : item
            ));
        }
    };

    const clearCart = () => setCart([]);

    // Sales
    const createSale = async (saleData: Omit<Sale, 'id' | 'date'>): Promise<{ success: boolean, message?: string, sale?: Sale }> => {
        if (!user) return { success: false, message: 'User not logged in' };
        const newSale: Sale = {
            ...saleData,
            id: `SALE-${Date.now()}`,
            date: new Date().toISOString(),
        };
        
        // Update stock
        const updatedProducts = [...products];
        for (const item of newSale.items) {
            const productIndex = updatedProducts.findIndex(p => p.id === item.id);
            if (productIndex > -1) {
                const product = updatedProducts[productIndex];
                if (product.stock >= item.quantity) {
                    const newStock = product.stock - item.quantity;
                    const historyEntry = {
                        date: newSale.date,
                        user: newSale.user,
                        reason: `Sale #${newSale.id.substring(5,10)}`,
                        change: -item.quantity,
                        newStock,
                    };
                    updatedProducts[productIndex] = { ...product, stock: newStock, stockHistory: [...(product.stockHistory || []), historyEntry] };
                } else {
                    return { success: false, message: `Not enough stock for ${product.name}. Available: ${product.stock}, requested: ${item.quantity}`};
                }
            }
        }

        setProducts(updatedProducts);
        db.saveProducts(updatedProducts);
        const updatedSales = [...sales, newSale];
        setSales(updatedSales);
        db.saveSales(updatedSales);
        return { success: true, sale: newSale };
    };

    const updateSale = async (originalSale: Sale, updatedSale: Sale, reason: string, user: string) => {
        const updatedSales = sales.map(s => s.id === updatedSale.id ? updatedSale : s);
        setSales(updatedSales);
        db.saveSales(updatedSales);

        const stockAdjustments = new Map<string, number>();
        originalSale.items.forEach(item => {
            stockAdjustments.set(item.id, (stockAdjustments.get(item.id) || 0) + item.quantity);
        });
        updatedSale.items.forEach(item => {
            stockAdjustments.set(item.id, (stockAdjustments.get(item.id) || 0) - item.quantity);
        });

        const updatedProducts = products.map(p => {
            if (stockAdjustments.has(p.id)) {
                const change = stockAdjustments.get(p.id) || 0;
                if(change !== 0){
                    const newStock = p.stock + change;
                    const historyEntry = { date: new Date().toISOString(), user, reason, change, newStock };
                    return { ...p, stock: newStock, stockHistory: [...(p.stockHistory || []), historyEntry] };
                }
            }
            return p;
        });
        setProducts(updatedProducts);
        db.saveProducts(updatedProducts);
    };


    // Expenses
    const addExpense = async (expenseData: Omit<Expense, 'id'>) => {
        const newExpense: Expense = { ...expenseData, id: `EXP-${Date.now()}` };
        const updatedExpenses = [...expenses, newExpense];
        setExpenses(updatedExpenses);
        db.saveExpenses(updatedExpenses);
    };

    const updateExpense = async (updatedExpense: Expense) => {
        const updatedExpenses = expenses.map(e => e.id === updatedExpense.id ? updatedExpense : e);
        setExpenses(updatedExpenses);
        db.saveExpenses(updatedExpenses);
    };

    const deleteExpense = async (expenseId: string) => {
        const updatedExpenses = expenses.filter(e => e.id !== expenseId);
        setExpenses(updatedExpenses);
        db.saveExpenses(updatedExpenses);
    };
    
    // Settings
    const updateSettings = async (newSettings: Partial<AppSettings>) => {
        const updatedSettings = { ...settings, ...newSettings };
        setSettings(updatedSettings);
        db.saveSettings(updatedSettings);
    };

    // Users
    const addUser = async (userData: Omit<StoredUser, 'id'>) => {
        const newUsers = db.addUser(userData);
        setUsers(newUsers.map(({ password, ...user }) => user));
    };
    
    const updateUser = async (userData: StoredUser) => {
        const newUsers = db.updateUser(userData);
        setUsers(newUsers.map(({ password, ...user }) => user));
    };

    const deleteUser = async (userId: number) => {
        const newUsers = db.deleteUser(userId);
        setUsers(newUsers.map(({ password, ...user }) => user));
    };

    const resetData = () => {
        db.resetAllData();
        loadData();
    }


    if (loading) return <div>Loading Application...</div>;

    return (
        <AppContext.Provider value={{
            products, addProduct, addMultipleProducts, updateProduct, deleteProduct,
            cart, addToCart, removeFromCart, updateCartQuantity, clearCart,
            sales, createSale, updateSale,
            expenses, addExpense, updateExpense, deleteExpense,
            settings, updateSettings,
            users, addUser, updateUser, deleteUser,
            resetData,
        }}>
            {children}
        </AppContext.Provider>
    );
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useAppContext must be used within an AppContextProvider');
    }
    return context;
};
