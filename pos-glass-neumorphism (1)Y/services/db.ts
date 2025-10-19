import { StoredUser, User, Product, Sale, Expense } from '../types';

const initialProductsData: Omit<Product, 'id'>[] = [
    { name: "Laptop Pro", price: 1200, cost: 800, stock: 50, category: "Electronics", image: "https://picsum.photos/seed/laptop/200", barcode: "123456789012" },
    { name: "Wireless Mouse", price: 25, cost: 15, stock: 200, category: "Electronics", image: "https://picsum.photos/seed/mouse/200", barcode: "123456789013" },
    { name: "Mechanical Keyboard", price: 150, cost: 90, stock: 100, category: "Electronics", image: "https://picsum.photos/seed/keyboard/200", barcode: "123456789014" },
    { name: "Coffee Mug", price: 15, cost: 5, stock: 300, category: "Homeware", image: "https://picsum.photos/seed/mug/200", barcode: "123456789015" },
    { name: "Notebook", price: 5, cost: 2, stock: 500, category: "Stationery", image: "https://picsum.photos/seed/notebook/200", barcode: "123456789016" },
    { name: "Backpack", price: 80, cost: 45, stock: 80, category: "Accessories", image: "https://picsum.photos/seed/backpack/200", barcode: "123456789017" },
    { name: "Water Bottle", price: 20, cost: 8, stock: 150, category: "Accessories", image: "https://picsum.photos/seed/bottle/200", barcode: "123456789018" },
    { name: "T-Shirt", price: 30, cost: 12, stock: 250, category: "Apparel", image: "https://picsum.photos/seed/tshirt/200", barcode: "123456789019" },
    { name: "Desk Lamp", price: 45, cost: 25, stock: 120, category: "Homeware", image: "https://picsum.photos/seed/lamp/200", barcode: "123456789020" },
    { name: "Smart Watch", price: 250, cost: 180, stock: 60, category: "Electronics", image: "https://picsum.photos/seed/watch/200", barcode: "123456789021" },
];

const DB_PREFIX = 'pos_glass_';

const get = <T>(key: string, defaultValue: T): T => {
    try {
        const value = localStorage.getItem(`${DB_PREFIX}${key}`);
        return value ? JSON.parse(value) : defaultValue;
    } catch (e) {
        console.error(`Error getting ${key} from localStorage`, e);
        return defaultValue;
    }
};

const set = <T>(key: string, value: T): void => {
    try {
        localStorage.setItem(`${DB_PREFIX}${key}`, JSON.stringify(value));
    } catch (e) {
        console.error(`Error setting ${key} in localStorage`, e);
    }
};

const initializeData = () => {
    // Users
    if (!localStorage.getItem(`${DB_PREFIX}users`)) {
        const initialUsers: StoredUser[] = [
            { id: 1, username: 'admin', password: 'password', role: 'admin' },
            { id: 2, username: 'cashier', password: 'password', role: 'cashier' },
        ];
        set('users', initialUsers);
    }

    // Products
    if (!localStorage.getItem(`${DB_PREFIX}products`)) {
        const productsWithIds: Product[] = initialProductsData.map((p, index) => ({
            ...p,
            id: `PROD-${Date.now()}-${index}`,
            stockHistory: [{
                date: new Date().toISOString(),
                user: 'system',
                reason: 'Initial stock',
                change: p.stock,
                newStock: p.stock,
            }]
        }));
        set('products', productsWithIds);
    }

    // Sales
    if (!localStorage.getItem(`${DB_PREFIX}sales`)) {
        set('sales', []);
    }

    // Expenses
    if (!localStorage.getItem(`${DB_PREFIX}expenses`)) {
        set('expenses', []);
    }
    
    // Settings
    if (!localStorage.getItem(`${DB_PREFIX}settings`)) {
        set('settings', { currency: 'LYD', lowStockThreshold: 10 });
    }
};

initializeData();

// Auth
export const authenticateUser = (username: string, password: string): Promise<User | null> => {
    return new Promise(resolve => {
        const users = get<StoredUser[]>('users', []);
        const user = users.find(u => u.username === username && u.password === password);
        if (user) {
            const { password, ...userToReturn } = user;
            resolve(userToReturn);
        } else {
            resolve(null);
        }
    });
};

export const getLoggedInUser = (): User | null => get('loggedInUser', null);
export const storeLoggedInUser = (user: User) => set('loggedInUser', user);
export const clearLoggedInUser = () => localStorage.removeItem(`${DB_PREFIX}loggedInUser`);

// Users
export const getUsers = (): User[] => {
    const storedUsers = get<StoredUser[]>('users', []);
    return storedUsers.map(({ password, ...user }) => user);
};

export const getStoredUsers = (): StoredUser[] => get('users', []);

export const updateUser = (updatedUser: StoredUser): StoredUser[] => {
    const users = get<StoredUser[]>('users', []);
    const newUsers = users.map(u => u.id === updatedUser.id ? updatedUser : u);
    set('users', newUsers);
    return newUsers;
}

export const addUser = (newUser: Omit<StoredUser, 'id'>): StoredUser[] => {
    const users = get<StoredUser[]>('users', []);
    const userWithId = { ...newUser, id: Date.now() };
    const newUsers = [...users, userWithId];
    set('users', newUsers);
    return newUsers;
}

export const deleteUser = (userId: number): StoredUser[] => {
    const users = get<StoredUser[]>('users', []);
    const newUsers = users.filter(u => u.id !== userId);
    set('users', newUsers);
    return newUsers;
}

// Data
export const getProducts = (): Product[] => get('products', []);
export const saveProducts = (products: Product[]) => set('products', products);

export const getSales = (): Sale[] => get('sales', []);
export const saveSales = (sales: Sale[]) => set('sales', sales);

export const getExpenses = (): Expense[] => get('expenses', []);
export const saveExpenses = (expenses: Expense[]) => set('expenses', expenses);

export const getSettings = () => get('settings', { currency: 'LYD', lowStockThreshold: 10 });
export const saveSettings = (settings: any) => set('settings', settings);

export const resetAllData = () => {
    Object.keys(localStorage).forEach(key => {
        if (key.startsWith(DB_PREFIX)) {
            localStorage.removeItem(key);
        }
    });
    initializeData();
}