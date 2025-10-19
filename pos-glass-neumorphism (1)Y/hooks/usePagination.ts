
import { useState, useMemo, useEffect } from 'react';

export const usePagination = <T,>(items: T[], itemsPerPage = 10) => {
    const [currentPage, setCurrentPage] = useState(1);

    const maxPage = Math.ceil(items.length / itemsPerPage);

    useEffect(() => {
        if (currentPage > maxPage && maxPage > 0) {
            setCurrentPage(maxPage);
        }
    }, [items.length, maxPage, currentPage]);

    const currentData = useMemo(() => {
        const begin = (currentPage - 1) * itemsPerPage;
        const end = begin + itemsPerPage;
        return items.slice(begin, end);
    }, [items, currentPage, itemsPerPage]);

    const next = () => {
        setCurrentPage(page => Math.min(page + 1, maxPage));
    };

    const prev = () => {
        setCurrentPage(page => Math.max(page - 1, 1));
    };

    const jump = (page: number) => {
        const pageNumber = Math.max(1, page);
        setCurrentPage(() => Math.min(pageNumber, maxPage));
    };

    return { next, prev, jump, currentData, currentPage, maxPage };
};
