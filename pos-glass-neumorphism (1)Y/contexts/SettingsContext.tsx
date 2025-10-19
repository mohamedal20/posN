
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { User, StoredUser } from '../types';
import * as db from '../services/db';

interface AppSettings {
    currency: string;
    lowStockThreshold: number;
}

interface SettingsContextType {
    settings: AppSettings;
    updateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
    users: User[];
    addUser: (user: Omit<StoredUser, 'id'>) => Promise<void>;
    updateUser: (user: StoredUser) => Promise<void>;
    deleteUser: (userId: number) => Promise<void>;
    resetData: () => void;
    loading: boolean;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [settings, setSettings] = useState<AppSettings>({ currency: 'LYD', lowStockThreshold: 10 });
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(() => {
        setSettings(db.getSettings());
        setUsers(db.getUsers());
        setLoading(false);
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const updateSettings = async (newSettings: Partial<AppSettings>) => {
        const updatedSettings = { ...settings, ...newSettings };
        setSettings(updatedSettings);
        db.saveSettings(updatedSettings);
    };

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
    };

    return (
        <SettingsContext.Provider value={{
            settings, updateSettings,
            users, addUser, updateUser, deleteUser,
            resetData, loading
        }}>
            {children}
        </SettingsContext.Provider>
    );
};

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (context === undefined) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
};
