
import React from 'react';
import NeumorphicButton from './NeumorphicButton';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
    currentPage: number;
    maxPage: number;
    onNext: () => void;
    onPrev: () => void;
    onJump: (page: number) => void;
    className?: string;
}

const Pagination: React.FC<PaginationProps> = ({ currentPage, maxPage, onNext, onPrev, onJump, className = '' }) => {
    if (maxPage <= 1) return null;

    return (
        <div className={`flex items-center justify-center space-x-2 text-white ${className}`}>
            <NeumorphicButton onClick={onPrev} disabled={currentPage === 1} className="p-2">
                <ChevronLeft size={16} />
            </NeumorphicButton>
            
            <span className="px-4 py-2 bg-black/20 rounded-md">
                Page {currentPage} of {maxPage}
            </span>

            <NeumorphicButton onClick={onNext} disabled={currentPage === maxPage} className="p-2">
                <ChevronRight size={16} />
            </NeumorphicButton>
        </div>
    );
};

export default Pagination;
