
import React from 'react';
import { useNotification } from '../../contexts/NotificationContext';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Info, CheckCircle, AlertTriangle } from 'lucide-react';

const icons = {
    info: <Info size={20} />,
    success: <CheckCircle size={20} />,
    error: <AlertTriangle size={20} />,
};

const Toast: React.FC<{ notification: any, onRemove: (id: number) => void }> = ({ notification, onRemove }) => {
    const { id, message, type } = notification;

    const toastVariants = {
        initial: { opacity: 0, y: -50, scale: 0.3 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, scale: 0.5, transition: { duration: 0.2 } },
    };

    const typeClasses = {
        info: 'from-blue-500/50 to-blue-600/50',
        success: 'from-green-500/50 to-green-600/50',
        error: 'from-red-500/50 to-red-600/50',
    };

    React.useEffect(() => {
        const timer = setTimeout(() => {
            onRemove(id);
        }, 5000);
        return () => clearTimeout(timer);
    }, [id, onRemove]);

    return (
        <motion.div
            variants={toastVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            layout
            className={`relative flex items-center w-full max-w-sm p-4 my-2 text-white bg-gradient-to-r ${typeClasses[type]} rounded-lg shadow-lg backdrop-blur-md border border-white/20`}
        >
            <div className="flex-shrink-0">{icons[type]}</div>
            <div className="ms-3 text-sm font-normal flex-1">{message}</div>
            <button
                type="button"
                className="ms-auto -mx-1.5 -my-1.5 p-1.5 inline-flex items-center justify-center h-8 w-8 text-white/70 hover:text-white hover:bg-white/20 rounded-lg"
                onClick={() => onRemove(id)}
                aria-label="Close"
            >
                <span className="sr-only">Close</span>
                <X size={20} />
            </button>
        </motion.div>
    );
};


const ToastContainer: React.FC = () => {
    const { notifications, removeNotification } = useNotification();

    return (
        <div className="fixed top-5 right-5 z-[100] w-full max-w-xs space-y-2">
            <AnimatePresence>
                {notifications.map(n => (
                    <Toast key={n.id} notification={n} onRemove={removeNotification} />
                ))}
            </AnimatePresence>
        </div>
    );
};

export default ToastContainer;
