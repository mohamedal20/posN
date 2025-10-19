
import React, { useState } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import GlassCard from '../components/common/GlassCard';
import NeumorphicButton from '../components/common/NeumorphicButton';
import { useTranslation } from 'react-i18next';
import { Save, AlertTriangle, UserPlus, Edit, Trash2 } from 'lucide-react';
import { StoredUser } from '../types';
import * as db from '../services/db';
import { useNotification } from '../contexts/NotificationContext';
import ConfirmModal from '../components/common/ConfirmModal';

const UserModal: React.FC<{
    user: Partial<StoredUser> | null;
    onClose: () => void;
    onSave: (user: StoredUser | Omit<StoredUser, 'id'>) => void;
}> = ({ user, onClose, onSave }) => {
    const { t } = useTranslation();
    const [formData, setFormData] = useState(user || { username: '', password: '', role: 'cashier' });
    const isEditing = !!(user && 'id' in user);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as StoredUser);
    };

    if (!user) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <GlassCard className="w-full max-w-lg p-6">
                <h3 className="text-xl font-bold mb-6 text-white">{isEditing ? t('edit_user') : t('add_user')}</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">{t('username')}</label>
                        <input name="username" value={formData.username} onChange={handleChange} className="w-full bg-white/10 p-2 rounded border border-white/20 text-white" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">{t('password')}</label>
                        <input name="password" type="password" value={formData.password} onChange={handleChange} placeholder={isEditing ? t('leave_blank') : ''} className="w-full bg-white/10 p-2 rounded border border-white/20 text-white" required={!isEditing} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">{t('role')}</label>
                        <select name="role" value={formData.role} onChange={handleChange} className="w-full bg-accent-dark p-2 rounded border border-white/20 text-white">
                            <option value="admin">{t('admin')}</option>
                            <option value="cashier">{t('cashier')}</option>
                        </select>
                    </div>
                    <div className="flex justify-end space-x-2 pt-4">
                        <NeumorphicButton type="button" onClick={onClose} className="px-4 py-2">{t('cancel')}</NeumorphicButton>
                        <NeumorphicButton type="submit" variant="accent" className="px-4 py-2">{t('save')}</NeumorphicButton>
                    </div>
                </form>
            </GlassCard>
        </div>
    );
}

const ResetDataModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
}> = ({ isOpen, onClose, onConfirm }) => {
    const { t } = useTranslation();
    const [confirmationText, setConfirmationText] = useState('');
    if (!isOpen) return null;

    const handleConfirm = () => {
        if (confirmationText === 'RESET') {
            onConfirm();
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <GlassCard className="w-full max-w-lg p-6">
                <h3 className="text-xl font-bold text-red-400 mb-4">{t('reset_confirmation_title')}</h3>
                <p className="text-gray-300 mb-4">{t('reset_confirmation_message')}</p>
                <input
                    type="text"
                    value={confirmationText}
                    onChange={(e) => setConfirmationText(e.target.value)}
                    className="w-full bg-white/10 p-2 rounded border border-white/20 text-white mb-6"
                    placeholder="RESET"
                />
                <div className="flex justify-end space-x-2 pt-4">
                    <NeumorphicButton type="button" onClick={onClose} className="px-4 py-2">{t('cancel')}</NeumorphicButton>
                    <NeumorphicButton
                        onClick={handleConfirm}
                        className="bg-red-500/80 hover:bg-red-600/90 text-white px-6 py-2"
                        disabled={confirmationText !== 'RESET'}
                    >
                        {t('reset_data')}
                    </NeumorphicButton>
                </div>
            </GlassCard>
        </div>
    );
};


const Settings: React.FC = () => {
    const { settings, updateSettings, users, addUser, updateUser, deleteUser, resetData } = useSettings();
    const { t } = useTranslation();
    const { addNotification } = useNotification();
    const [localSettings, setLocalSettings] = useState(settings);
    const [editingUser, setEditingUser] = useState<Partial<StoredUser> | null>(null);
    const [deletingUserId, setDeletingUserId] = useState<number | null>(null);
    const [isResetModalOpen, setIsResetModalOpen] = useState(false);

    const handleSettingsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setLocalSettings(prev => ({ ...prev, [name]: name === 'lowStockThreshold' ? parseInt(value, 10) : value }));
    };

    const handleSaveSettings = () => {
        updateSettings(localSettings);
        addNotification(t('settings_saved'), 'success');
    };

    const handleResetData = () => {
        resetData();
        setIsResetModalOpen(false);
        setTimeout(() => window.location.reload(), 500);
    };

    const handleSaveUser = (userData: StoredUser | Omit<StoredUser, 'id'>) => {
        if ('id' in userData) {
            // If password field is left blank during edit, retain the original password.
            if (!userData.password) {
                const allStoredUsers = db.getStoredUsers();
                const existingUser = allStoredUsers.find(u => u.id === userData.id);
                if (existingUser) {
                    userData.password = existingUser.password;
                }
            }
            updateUser(userData as StoredUser);
        } else {
            // For new users, a password is required by the form.
            addUser(userData);
        }
        setEditingUser(null);
    };

    const handleDeleteUser = (userId: number) => {
        deleteUser(userId);
        setDeletingUserId(null);
    }

    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-bold text-white">{t('settings')}</h2>

            <GlassCard className="p-6">
                <h3 className="text-xl font-bold text-white mb-4">{t('general_settings')}</h3>
                <div className="space-y-4 max-w-md">
                    <div>
                        <label className="block text-sm text-gray-300 mb-1">{t('store_currency')}</label>
                        <input type="text" name="currency" value={localSettings.currency} onChange={handleSettingsChange} className="w-full bg-white/10 p-2 rounded border border-white/20 text-white" />
                    </div>
                    <div>
                        <label className="block text-sm text-gray-300 mb-1">{t('low_stock_threshold')}</label>
                        <input type="number" name="lowStockThreshold" value={localSettings.lowStockThreshold} onChange={handleSettingsChange} className="w-full bg-white/10 p-2 rounded border border-white/20 text-white" />
                    </div>
                    <div className="pt-2">
                         <NeumorphicButton variant="accent" onClick={handleSaveSettings} className="px-6 py-2 flex items-center space-x-2">
                            <Save size={18}/>
                            <span>{t('save')}</span>
                        </NeumorphicButton>
                    </div>
                </div>
            </GlassCard>

            <GlassCard className="p-6">
                <h3 className="text-xl font-bold text-white mb-4">{t('user_management')}</h3>
                <div className="flex justify-end mb-4">
                    <NeumorphicButton variant="accent" onClick={() => setEditingUser({ role: 'cashier', username: '', password: '' })} className="flex items-center space-x-2 px-4 py-2">
                        <UserPlus size={18} />
                        <span>{t('add_user')}</span>
                    </NeumorphicButton>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-white">
                        <thead>
                            <tr className="border-b border-white/20">
                                <th className="p-3">{t('username')}</th>
                                <th className="p-3">{t('role')}</th>
                                <th className="p-3 text-right">{t('actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(user => (
                                <tr key={user.id} className="border-b border-white/30 hover:bg-white/10">
                                    <td className="p-3">{user.username}</td>
                                    <td className="p-3 capitalize">{user.role}</td>
                                    <td className="p-3 flex justify-end space-x-2">
                                        <button onClick={() => setEditingUser({ ...user, password: '' })} className="text-blue-300 hover:text-blue-100"><Edit size={18}/></button>
                                        <button onClick={() => setDeletingUserId(user.id)} className="text-red-400 hover:text-red-200"><Trash2 size={18}/></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </GlassCard>

            <GlassCard className="p-6 border-red-500/50">
                <h3 className="text-xl font-bold text-red-400 mb-4">{t('data_management')}</h3>
                <p className="text-gray-300 mb-4">{t('reset_data_message')}</p>
                <NeumorphicButton onClick={() => setIsResetModalOpen(true)} className="bg-red-500/80 hover:bg-red-600/90 text-white px-6 py-2 flex items-center space-x-2">
                    <AlertTriangle size={18} />
                    <span>{t('reset_data')}</span>
                </NeumorphicButton>
            </GlassCard>
            {editingUser && <UserModal user={editingUser} onClose={() => setEditingUser(null)} onSave={handleSaveUser} />}
            <ConfirmModal 
                isOpen={deletingUserId !== null}
                onClose={() => setDeletingUserId(null)}
                onConfirm={() => deletingUserId && handleDeleteUser(deletingUserId)}
                title={t('confirm_action')}
                message={t('confirm_delete_user')}
            />
             <ResetDataModal
                isOpen={isResetModalOpen}
                onClose={() => setIsResetModalOpen(false)}
                onConfirm={handleResetData}
            />
        </div>
    );
};

export default Settings;
