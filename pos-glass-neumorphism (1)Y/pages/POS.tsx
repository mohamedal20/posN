
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSales } from '../contexts/SalesContext';
import { useProducts } from '../contexts/ProductContext';
import { useSettings } from '../contexts/SettingsContext';
import { useAuth } from '../contexts/AuthContext';
import { Product } from '../types';
import GlassCard from '../components/common/GlassCard';
import NeumorphicButton from '../components/common/NeumorphicButton';
import { Search, Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { exportReceiptPDF } from '../utils/export';
import { useNotification } from '../contexts/NotificationContext';
import { motion, AnimatePresence } from 'framer-motion';

const POS: React.FC = () => {
    const { products } = useProducts();
    const { cart, addToCart, updateCartQuantity, clearCart, createSale } = useSales();
    const { settings } = useSettings();
    const { user } = useAuth();
    const { t, i18n } = useTranslation();
    const { addNotification } = useNotification();
    const [searchTerm, setSearchTerm] = useState('');
    const [discount, setDiscount] = useState(0);
    const [isClearCartModalOpen, setIsClearCartModalOpen] = useState(false);
    const [paymentModalState, setPaymentModalState] = useState<{ isOpen: boolean; paymentMethod: 'cash' | 'card' | 'multiple' | null }>({ isOpen: false, paymentMethod: null });
    const [amountReceived, setAmountReceived] = useState<string>('');
    
    const barcodeInputRef = useRef<HTMLInputElement>(null);
    const amountInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        barcodeInputRef.current?.focus();
    }, []);

    useEffect(() => {
        if (paymentModalState.isOpen) {
            setTimeout(() => amountInputRef.current?.focus(), 100);
        } else {
            barcodeInputRef.current?.focus();
        }
    }, [paymentModalState.isOpen]);

    const filteredProducts = useMemo(() => {
        if (!searchTerm) return products;
        return products.filter(p =>
            p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.barcode?.includes(searchTerm)
        );
    }, [products, searchTerm]);

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchTerm(value);

        const product = products.find(p => p.barcode === value);
        if (product) {
            addToCart(product);
            setSearchTerm(''); 
        }
    };
    
    const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
    const total = useMemo(() => subtotal - discount, [subtotal, discount]);
    const totalProfit = useMemo(() => {
        const grossProfit = cart.reduce((sum, item) => sum + (item.price - (item.cost || 0)) * item.quantity, 0);
        return grossProfit - discount;
    }, [cart, discount]);


    const change = useMemo(() => {
        const received = parseFloat(amountReceived);
        if (isNaN(received) || !amountReceived) return 0;
        return received - total;
    }, [amountReceived, total]);

    const openPaymentModal = (method: 'cash' | 'card' | 'multiple') => {
        if (cart.length === 0) return;
        setAmountReceived(total.toFixed(2));
        setPaymentModalState({ isOpen: true, paymentMethod: method });
    };

    const handleCompleteSale = async () => {
        if (cart.length === 0 || !paymentModalState.paymentMethod || parseFloat(amountReceived) < total) return;
        
        const newSaleData = {
            items: cart, total: subtotal, discount, finalTotal: total,
            paymentMethod: paymentModalState.paymentMethod, user: user!.username,
        };

        const result = await createSale(newSaleData);
        
        if (result.success && result.sale) {
            exportReceiptPDF(result.sale, settings, i18n.language);
            clearCart(); setDiscount(0);
            setPaymentModalState({ isOpen: false, paymentMethod: null });
            setAmountReceived('');
        } else {
             addNotification(result.message || t('sale_creation_failed'), 'error');
        }
    };

    const handleConfirmClearCart = () => {
        clearCart();
        setIsClearCartModalOpen(false);
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-120px)]">
            <div className="lg:col-span-2 h-full flex flex-col">
                <GlassCard className="p-4 mb-4">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-300" size={20} />
                        <input ref={barcodeInputRef} type="text" placeholder={t('search_or_scan_barcode')} value={searchTerm} onChange={handleSearchChange} className="w-full bg-white/10 border border-white/20 rounded-lg py-2 pl-10 pr-4 text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-accent"/>
                    </div>
                </GlassCard>
                <GlassCard className="flex-1 p-4 overflow-y-auto">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {filteredProducts.map(product => {
                            const isLowStock = product.stock <= settings.lowStockThreshold;
                            return (
                                <div key={product.id} onClick={() => addToCart(product)} className="relative bg-black/20 p-4 rounded-lg text-center cursor-pointer transition-transform hover:scale-105">
                                    {isLowStock && (<div className="absolute top-1 right-1 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full z-10">{t('low_stock')}</div>)}
                                    <img src={product.image || 'https://picsum.photos/200'} alt={product.name} className="w-24 h-24 object-cover mx-auto rounded-md mb-2" />
                                    <p className="text-sm font-semibold text-white truncate">{product.name}</p>
                                    <p className="text-xs text-gray-300">{settings.currency}{product.price.toFixed(2)}</p>
                                </div>
                            );
                        })}
                    </div>
                </GlassCard>
            </div>

            <div className="h-full flex flex-col">
                <GlassCard className="flex-1 p-4 flex flex-col">
                    <h3 className="text-xl font-bold text-white mb-4 border-b border-white/20 pb-2">{t('cart')}</h3>
                    <div className="flex-1 overflow-y-auto -mr-2 pr-2 space-y-3">
                        {cart.length === 0 ? (<p className="text-gray-300 text-center mt-10">{t('cart_is_empty')}</p>)
                        : (
                            <AnimatePresence>
                                {cart.map(item => (
                                    <motion.div key={item.id} layout initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.3 }} className="p-4 bg-accent-dark rounded-xl flex items-center gap-4">
                                        <div className="flex items-center gap-4">
                                            <img src={item.image || 'https://picsum.photos/200'} alt={item.name} className="w-16 h-16 object-cover rounded-lg flex-shrink-0"/>
                                            <div>
                                                <p className="text-sm text-gray-300">{settings.currency.trim()}</p>
                                                <p className="text-2xl font-bold text-white -mt-1"><span className="border-b-2 border-slate-500 pb-0.5">{item.price.toFixed(2)}</span></p>
                                                <p className="text-xs text-green-400 mt-2">{t('profit')}:</p>
                                                <p className="text-sm font-semibold text-green-400 -mt-1">{settings.currency}{((item.price - (item.cost || 0)) * item.quantity).toFixed(2)}</p>
                                            </div>
                                        </div>
                                        <div className="flex-1 flex items-center justify-end gap-2 sm:gap-6">
                                            <div className="flex items-center bg-black/20 rounded-full p-1">
                                                <button onClick={() => updateCartQuantity(item.id, item.quantity - 1)} className="p-2 text-gray-300 hover:text-white rounded-full transition-colors" aria-label="Decrease quantity"><Minus size={16} /></button>
                                                <input type="number" value={item.quantity} onChange={(e) => { const q = parseInt(e.target.value, 10); updateCartQuantity(item.id, isNaN(q) || q < 0 ? 0 : q); }} aria-label={t('quantity')} className="w-12 bg-transparent text-center text-lg font-bold text-blue-400 focus:outline-none appearance-none [-moz-appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"/>
                                                <button onClick={() => updateCartQuantity(item.id, item.quantity + 1)} className="p-2 text-gray-300 hover:text-white rounded-full transition-colors" aria-label="Increase quantity"><Plus size={16} /></button>
                                            </div>
                                            <div className="w-28 text-right">
                                                <p className="text-sm text-gray-300">{settings.currency.trim()}</p>
                                                <p className="text-2xl font-bold text-white -mt-1">{(item.price * item.quantity).toFixed(2)}</p>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        )}
                    </div>
                    {cart.length > 0 && (
                        <div className="border-t border-white/20 pt-4 mt-4 text-sm">
                            <div className="flex justify-between mb-1"><span>{t('subtotal')}</span><span>{settings.currency}{subtotal.toFixed(2)}</span></div>
                            <div className="flex justify-between mb-1 text-green-400 font-semibold"><span>{t('total_profit')}</span><span>{settings.currency}{totalProfit.toFixed(2)}</span></div>
                            <div className="flex justify-between items-center mb-2"><span>{t('discount')}</span><input type="number" value={discount} onChange={e => setDiscount(parseFloat(e.target.value) || 0)} className="w-20 bg-white/10 text-right rounded-md p-1 border border-white/20" /></div>
                            <div className="flex justify-between font-bold text-lg text-white mt-2 pt-2 border-t border-white/20"><span>{t('total')}</span><span>{settings.currency}{total.toFixed(2)}</span></div>
                            <div className="mt-4 grid grid-cols-3 gap-2">
                                <NeumorphicButton variant="accent" onClick={() => openPaymentModal('cash')} className="py-3">{t('cash')}</NeumorphicButton>
                                <NeumorphicButton variant="accent" onClick={() => openPaymentModal('card')} className="py-3">{t('card')}</NeumorphicButton>
                                <NeumorphicButton variant="accent" onClick={() => openPaymentModal('multiple')} className="py-3">{t('multiple')}</NeumorphicButton>
                            </div>
                            <NeumorphicButton onClick={() => setIsClearCartModalOpen(true)} className="w-full mt-2 py-2 text-red-400">{t('clear_cart')}</NeumorphicButton>
                        </div>
                    )}
                </GlassCard>
            </div>

            {paymentModalState.isOpen && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
                <GlassCard className="w-full max-w-md p-6">
                    <h3 className="text-xl font-bold mb-4 text-white">{t('complete_sale')}</h3>
                    <div className="space-y-4">
                        <div className="p-4 bg-black/20 rounded-lg text-center"><p className="text-gray-300 text-sm">{t('total_due')}</p><p className="text-3xl font-bold text-white">{settings.currency}{total.toFixed(2)}</p></div>
                        <div>
                            <label className="text-sm font-medium text-gray-200">{t('amount_received')}</label>
                            <input ref={amountInputRef} type="number" value={amountReceived} onChange={(e) => setAmountReceived(e.target.value)} className="w-full mt-1 p-3 text-2xl bg-white/20 rounded-lg border border-white/30 focus:outline-none focus:ring-2 focus:ring-accent text-white text-center"/>
                        </div>
                        <div className={`p-4 rounded-lg text-center ${change >= 0 ? 'bg-green-500/30' : 'bg-red-500/30'}`}><p className="text-sm">{change >= 0 ? t('change_due') : t('amount_remaining')}</p><p className="text-2xl font-bold">{settings.currency}{Math.abs(change).toFixed(2)}</p></div>
                    </div>
                    <div className="flex justify-end space-x-4 rtl:space-x-reverse mt-6">
                        <NeumorphicButton onClick={() => setPaymentModalState({ isOpen: false, paymentMethod: null })} className="px-6 py-2">{t('cancel')}</NeumorphicButton>
                        <NeumorphicButton onClick={handleCompleteSale} variant="accent" className="px-6 py-2" disabled={parseFloat(amountReceived) < total || !amountReceived}>{t('complete_sale')}</NeumorphicButton>
                    </div>
                </GlassCard>
            </div>)}

            {isClearCartModalOpen && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
                <GlassCard className="w-full max-w-md p-6">
                    <h3 className="text-xl font-bold mb-4 text-white">{t('confirm_clear_cart_title')}</h3>
                    <p className="text-gray-300 mb-6">{t('confirm_clear_cart_message')}</p>
                    <div className="flex justify-end space-x-4 rtl:space-x-reverse">
                        <NeumorphicButton onClick={() => setIsClearCartModalOpen(false)} className="px-6 py-2">{t('cancel')}</NeumorphicButton>
                        <NeumorphicButton onClick={handleConfirmClearCart} variant="accent" className="bg-red-500/80 hover:bg-red-600/80 px-6 py-2">{t('confirm')}</NeumorphicButton>
                    </div>
                </GlassCard>
            </div>)}
        </div>
    );
};

export default POS;
