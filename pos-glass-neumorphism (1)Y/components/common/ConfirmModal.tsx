
import React from 'react';
import GlassCard from './GlassCard';
import NeumorphicButton from './NeumorphicButton';
import { useTranslation } from 'react-i18next';

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({ isOpen, onClose, onConfirm, title, message }) => {
    const { t } = useTranslation();
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <GlassCard className="w-full max-w-md p-6">
                <h3 className="text-xl font-bold mb-4 text-white">{title}</h3>
                <p className="text-gray-300 mb-6">{message}</p>
                <div className="flex justify-end space-x-4 rtl:space-x-reverse">
                    <NeumorphicButton onClick={onClose} className="px-6 py-2">{t('cancel')}</NeumorphicButton>
                    <NeumorphicButton
                        onClick={onConfirm}
                        variant="accent"
                        className="bg-red-500/80 hover:bg-red-600/80 px-6 py-2"
                    >
                        {t('confirm')}
                    </NeumorphicButton>
                </div>
            </GlassCard>
        </div>
    );
};

export default ConfirmModal;
