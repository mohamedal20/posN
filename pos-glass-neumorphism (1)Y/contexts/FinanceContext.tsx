
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Expense } from '../types';
import * as db from '../services/db';

interface FinanceContextType {
    expenses: Expense[];
    addExpense: (expense: Omit<Expense, 'id'>) => Promise<void>;
    updateExpense: (expense: Expense) => Promise<void>;
    deleteExpense: (expenseId: string) => Promise<void>;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [expenses, setExpenses] = useState<Expense[]>([]);

    useEffect(() => {
        setExpenses(db.getExpenses());
    }, []);
    
    const addExpense = useCallback(async (expenseData: Omit<Expense, 'id'>) => {
        const newExpense: Expense = { ...expenseData, id: `EXP-${Date.now()}` };
        const updatedExpenses = [...expenses, newExpense];
        setExpenses(updatedExpenses);
        db.saveExpenses(updatedExpenses);
    }, [expenses]);

    const updateExpense = useCallback(async (updatedExpense: Expense) => {
        const updatedExpenses = expenses.map(e => e.id === updatedExpense.id ? updatedExpense : e);
        setExpenses(updatedExpenses);
        db.saveExpenses(updatedExpenses);
    }, [expenses]);

    const deleteExpense = useCallback(async (expenseId: string) => {
        const updatedExpenses = expenses.filter(e => e.id !== expenseId);
        setExpenses(updatedExpenses);
        db.saveExpenses(updatedExpenses);
    }, [expenses]);

    return (
        <FinanceContext.Provider value={{ expenses, addExpense, updateExpense, deleteExpense }}>
            {children}
        </FinanceContext.Provider>
    );
};

export const useFinance = () => {
    const context = useContext(FinanceContext);
    if (context === undefined) {
        throw new Error('useFinance must be used within a FinanceProvider');
    }
    return context;
};
