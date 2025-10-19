

import React, { useState, useMemo } from 'react';
import GlassCard from '../components/common/GlassCard';
import { useSales } from '../contexts/SalesContext';
import { useProducts } from '../contexts/ProductContext';
import { useSettings } from '../contexts/SettingsContext';
import { DollarSign, Package, TrendingUp, ShoppingCart, Hash } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTranslation } from 'react-i18next';
import { Product, Sale } from '../types';

const getSaleProfit = (sale: Sale): number => {
    const totalCost = sale.items.reduce((sum, item) => sum + (item.cost || 0) * item.quantity, 0);
    return sale.finalTotal - totalCost;
};

const Dashboard: React.FC = () => {
    const { sales } = useSales();
    const { products } = useProducts();
    const { settings } = useSettings();
    const { t } = useTranslation();
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const filteredSales = useMemo(() => {
        return sales.filter(sale => {
            if (!startDate && !endDate) return true;
            const saleDate = new Date(sale.date);
            if (startDate && saleDate < new Date(startDate)) return false;
            if (endDate) {
                 const end = new Date(endDate);
                 end.setHours(23, 59, 59, 999);
                 if (saleDate > end) return false;
            }
            return true;
        });
    }, [sales, startDate, endDate]);

    const stats = useMemo(() => {
        const revenue = filteredSales.reduce((sum, sale) => sum + sale.finalTotal, 0);
        const profit = filteredSales.reduce((sum, sale) => sum + getSaleProfit(sale), 0);
        const transactions = filteredSales.length;
        const unitsSold = filteredSales.reduce((sum, sale) => sum + sale.items.reduce((q, i) => q + i.quantity, 0), 0);
        const atv = transactions > 0 ? revenue / transactions : 0;
        const upt = transactions > 0 ? unitsSold / transactions : 0;
        return { revenue, profit, transactions, unitsSold, atv, upt };
    }, [filteredSales]);
    
    const topProducts = useMemo(() => {
        const productSales: Record<string, number> = {};
        filteredSales.forEach(sale => {
            sale.items.forEach(item => {
                productSales[item.id] = (productSales[item.id] || 0) + item.quantity;
            });
        });
        const topProductId = Object.keys(productSales).sort((a,b) => productSales[b] - productSales[a])[0];
        const topProduct = products.find(p => p.id === topProductId);
        const topProductCount = topProductId ? productSales[topProductId] : 0;
        return { topProduct, topProductCount };
    }, [filteredSales, products]);
    
    const salesByHourData = useMemo(() => {
        const hours = Array(24).fill(0).map((_, i) => ({ hour: `${i}:00`, [t('revenue')]: 0 }));
        filteredSales.forEach(sale => {
            const hour = new Date(sale.date).getHours();
            (hours[hour][t('revenue')] as number) += sale.finalTotal;
        });
        return hours.filter(h => (h[t('revenue')] as number) > 0);
    }, [filteredSales, t]);

    const topCategoriesData = useMemo(() => {
        const categories: Record<string, number> = {};
        filteredSales.forEach(sale => {
            sale.items.forEach(item => {
                const category = item.category || 'Uncategorized';
                categories[category] = (categories[category] || 0) + (item.price * item.quantity);
            });
        });
        return Object.entries(categories).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5);
    }, [filteredSales]);

    const PIE_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'];

    const SummaryCard = ({ title, value, icon, color }: { title: string, value: string, icon: React.ReactNode, color: string }) => (
        <GlassCard className="p-6 flex items-center space-x-4 rtl:space-x-reverse">
            <div className={`p-3 rounded-full ${color}`}>{icon}</div>
            <div><p className="text-gray-300 text-sm">{title}</p><p className="text-2xl font-bold text-white">{value}</p></div>
        </GlassCard>
    );

    return (
        <div className="space-y-8">
            <GlassCard className="p-4">
                <div className="flex flex-wrap gap-4 items-center">
                    <h3 className="text-lg font-semibold text-white">{t('filter_by_date')}</h3>
                    <div className="flex-1 min-w-[200px]"><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-white/10 p-2 rounded border border-white/20 text-white mt-1" /></div>
                    <div className="flex-1 min-w-[200px]"><input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-white/10 p-2 rounded border border-white/20 text-white mt-1" /></div>
                    <button onClick={() => {setStartDate(''); setEndDate('');}} className="text-gray-300 hover:text-white transition-colors">{t('all_time')}</button>
                </div>
            </GlassCard>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <SummaryCard title={t('revenue')} value={`${settings.currency}${stats.revenue.toFixed(2)}`} icon={<DollarSign />} color="bg-blue-500/30"/>
                <SummaryCard title={t('profit')} value={`${settings.currency}${stats.profit.toFixed(2)}`} icon={<TrendingUp />} color="bg-green-500/30"/>
                <SummaryCard title={t('avg_transaction_value')} value={`${settings.currency}${stats.atv.toFixed(2)}`} icon={<ShoppingCart />} color="bg-purple-500/30"/>
                <SummaryCard title={t('units_per_transaction')} value={stats.upt.toFixed(2)} icon={<Package />} color="bg-yellow-500/30"/>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 <GlassCard className="lg:col-span-2 p-6">
                    <h3 className="text-xl font-semibold text-white mb-4">{t('sales_by_hour')}</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={salesByHourData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey="hour" stroke="rgba(255,255,255,0.7)" />
                            <YAxis stroke="rgba(255,255,255,0.7)" />
                            <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.7)', border: 'none' }}/>
                            <Bar dataKey={t('revenue')} fill="#4B79A1" />
                        </BarChart>
                    </ResponsiveContainer>
                </GlassCard>
                <GlassCard className="p-6">
                    <h3 className="text-xl font-semibold text-white mb-4">{t('top_categories_by_revenue')}</h3>
                     <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            {/* FIX: The 'percent' prop can be undefined. Added a fallback to 0 to prevent a crash. */}
                            <Pie data={topCategoriesData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} labelLine={false} label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}>
                                {topCategoriesData.map((entry, index) => <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.7)', border: 'none' }} />
                        </PieChart>
                    </ResponsiveContainer>
                </GlassCard>
            </div>
        </div>
    );
};

export default Dashboard;
