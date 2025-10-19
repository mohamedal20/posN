
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Product } from '../types';
import * as db from '../services/db';
import { useAuth } from './AuthContext';

interface ProductContextType {
    products: Product[];
    addProduct: (product: Omit<Product, 'id'>) => Promise<void>;
    addMultipleProducts: (newProducts: Omit<Product, 'id'>[]) => Promise<void>;
    updateProduct: (product: Product) => Promise<void>;
    deleteProduct: (productId: string) => Promise<void>;
    adjustProductStock: (productId: string, change: number, reason: string) => Promise<boolean>;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);

    useEffect(() => {
        setProducts(db.getProducts());
    }, []);

    const addProduct = useCallback(async (productData: Omit<Product, 'id'>) => {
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
    }, [products, user]);
    
    const addMultipleProducts = useCallback(async (newProductsData: Omit<Product, 'id'>[]) => {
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
    }, [products, user]);


    const updateProduct = useCallback(async (updatedProduct: Product) => {
        const updatedProducts = products.map(p => p.id === updatedProduct.id ? updatedProduct : p);
        setProducts(updatedProducts);
        db.saveProducts(updatedProducts);
    }, [products]);

    const deleteProduct = useCallback(async (productId: string) => {
        const updatedProducts = products.filter(p => p.id !== productId);
        setProducts(updatedProducts);
        db.saveProducts(updatedProducts);
    }, [products]);

    const adjustProductStock = useCallback(async (productId: string, change: number, reason: string): Promise<boolean> => {
        const updatedProducts = [...products];
        const productIndex = updatedProducts.findIndex(p => p.id === productId);

        if (productIndex === -1) return false;

        const product = updatedProducts[productIndex];
        const newStock = product.stock + change;

        if (newStock < 0) return false;

        const historyEntry = {
            date: new Date().toISOString(),
            user: user?.username || 'system',
            reason,
            change,
            newStock,
        };
        
        updatedProducts[productIndex] = { 
            ...product, 
            stock: newStock, 
            stockHistory: [...(product.stockHistory || []), historyEntry] 
        };

        setProducts(updatedProducts);
        db.saveProducts(updatedProducts);
        return true;
    }, [products, user]);

    return (
        <ProductContext.Provider value={{
            products, addProduct, addMultipleProducts, updateProduct, deleteProduct, adjustProductStock
        }}>
            {children}
        </ProductContext.Provider>
    );
};

export const useProducts = () => {
    const context = useContext(ProductContext);
    if (context === undefined) {
        throw new Error('useProducts must be used within a ProductProvider');
    }
    return context;
};
