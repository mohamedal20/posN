
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import GlassCard from '../common/GlassCard';
import NeumorphicButton from '../common/NeumorphicButton';
import { useProducts } from '../../contexts/ProductContext';
import { useNotification } from '../../contexts/NotificationContext';
import { utils, read } from 'xlsx';
import { Upload, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import { Product } from '../../types';

interface ProductImportModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const ProductImportModal: React.FC<ProductImportModalProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation();
    const { addMultipleProducts } = useProducts();
    const { addNotification } = useNotification();
    const [file, setFile] = useState<File | null>(null);
    const [products, setProducts] = useState<Omit<Product, 'id'>[]>([]);
    const [error, setError] = useState('');

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        if (!selectedFile.name.endsWith('.xlsx')) {
            setError(t('invalid_file_format'));
            setFile(null);
            setProducts([]);
            return;
        }

        setFile(selectedFile);
        setError('');

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = new Uint8Array(event.target?.result as ArrayBuffer);
                const workbook = read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json: any[] = utils.sheet_to_json(worksheet);

                const parsedProducts = json.map(row => ({
                    name: row.Name || 'Unnamed Product',
                    category: row.Category || 'Uncategorized',
                    barcode: row.Barcode ? String(row.Barcode) : undefined,
                    stock: Number(row.Stock) || 0,
                    cost: Number(row.Cost) || 0,
                    price: Number(row.Price) || 0,
                }));
                setProducts(parsedProducts);
            } catch (err) {
                setError(t('import_failed'));
                setProducts([]);
            }
        };
        reader.readAsArrayBuffer(selectedFile);
    };

    const handleImport = async () => {
        if (products.length > 0) {
            await addMultipleProducts(products);
            addNotification(t('import_successful'), 'success');
            onClose();
            setFile(null);
            setProducts([]);
        }
    };
    
    if (!isOpen) return null;

    return (
         <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <GlassCard className="w-full max-w-3xl p-6">
                <h3 className="text-xl font-bold mb-4 text-white">{t('product_import')}</h3>
                <p className="text-sm text-gray-300 mb-4">{t('import_instructions')}</p>
                <div className="mb-4">
                    <label htmlFor="file-upload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-400 rounded-lg cursor-pointer bg-black/20 hover:bg-black/30">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <Upload size={32} className="text-gray-400 mb-2"/>
                            <p className="mb-2 text-sm text-gray-400">{file ? file.name : t('upload_file')}</p>
                        </div>
                        <input id="file-upload" type="file" className="hidden" accept=".xlsx" onChange={handleFileChange} />
                    </label>
                </div>
                {error && <p className="text-red-400 text-sm flex items-center gap-2"><AlertTriangle size={16}/>{error}</p>}
                
                {products.length > 0 && (
                    <div>
                        <h4 className="font-semibold text-white mb-2">{t('import_preview')} ({products.length} {t('products_to_import')})</h4>
                        <div className="max-h-64 overflow-y-auto bg-black/20 rounded-lg p-2">
                            <table className="w-full text-sm text-left">
                                <thead className="text-xs text-gray-300 uppercase"><tr>
                                    <th className="px-4 py-2">Name</th><th className="px-4 py-2">Category</th><th className="px-4 py-2">Stock</th><th className="px-4 py-2">Cost</th><th className="px-4 py-2">Price</th>
                                </tr></thead>
                                <tbody>{products.map((p, i) => (<tr key={i} className="border-b border-gray-700"><td className="px-4 py-2">{p.name}</td><td className="px-4 py-2">{p.category}</td><td className="px-4 py-2">{p.stock}</td><td className="px-4 py-2">{p.cost}</td><td className="px-4 py-2">{p.price}</td></tr>))}</tbody>
                            </table>
                        </div>
                    </div>
                )}
                
                <div className="flex justify-end space-x-4 mt-6">
                    <NeumorphicButton onClick={onClose} className="px-6 py-2">{t('cancel')}</NeumorphicButton>
                    <NeumorphicButton onClick={handleImport} variant="accent" disabled={products.length === 0} className="px-6 py-2 flex items-center gap-2">
                        <CheckCircle size={18}/> {t('confirm_import')}
                    </NeumorphicButton>
                </div>
            </GlassCard>
        </div>
    );
};

export default ProductImportModal;
