

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { utils, writeFile } from 'xlsx';
import { Sale, CartItem, Product } from '../types';

export interface UserPerformance {
  username: string;
  totalSaleValue: number;
  totalRevenue: number;
  totalProfit: number; // Represents Gross Profit
  salaryPaid: number;
  netProfit: number;
  transactions: number;
  itemsSold: number;
  avgSaleValue: number;
}


const placeholderImg = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAWSURBVDhPY/z//z8DbsAEpAYSAwD29g4g3wLqRAAAAABJRU5ErkJggg==';

// Base64 encoded SVG logo for "POS Glass"
const logoBase64 = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwIiBoZWlnaHQ9IjQwIiB2aWV3Qm94PSIwIDAgMTIwIDQwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiMyODNFNTEiIHJ4PSI4IiByeT0iOCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyMCIgZmlsbD0iI0ZGRkZGRiIgZm9udC13ZWlnaHQ9ImJvbGQiPlBPUzx0c3BhbiBmaWxsPSIjNEI3OUExIj4gR2xhc3M8L3RzcGFuPjwvdGV4dD48L3N2Zz4=';


const urlToBase64 = (url: string): Promise<string> => {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(img, 0, 0);
                const dataURL = canvas.toDataURL('image/png');
                resolve(dataURL);
            } else {
                resolve(placeholderImg);
            }
        };
        img.onerror = () => {
            resolve(placeholderImg);
        };
        img.src = url;
    });
};

const dateLocaleOptions: Intl.DateTimeFormatOptions = {
    numberingSystem: 'latn'
};

const addHeader = (doc: jsPDF, title: string, dateRange: { start: string, end: string }, lang: string, logo: string) => {
    const pageWidth = doc.internal.pageSize.width;

    doc.setFillColor('#283E51'); // accent-dark
    doc.rect(0, 0, pageWidth, 35, 'F');

    doc.addImage(logo, 'PNG', 15, 8, 30, 10);

    doc.setFontSize(18);
    doc.setTextColor('#FFFFFF');
    doc.setFont('helvetica', 'bold');
    doc.text(title, pageWidth - 15, 17, { align: 'right' });
    
    doc.setFontSize(10);
    doc.setTextColor('#E0E5EC'); // primary
    doc.setFont('helvetica', 'normal');
    const dateRangeText = `Date Range: ${dateRange.start || 'Start'} to ${dateRange.end || 'Today'}`;
    doc.text(dateRangeText, pageWidth - 15, 25, { align: 'right' });
};

const addFooter = (doc: jsPDF, lang: string) => {
    const pageCount = (doc as any).internal.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;

    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        
        doc.setDrawColor('#A3B1C6'); // primary-dark
        doc.setLineWidth(0.2);
        doc.line(15, pageHeight - 15, pageWidth - 15, pageHeight - 15);

        doc.setFontSize(8);
        doc.setTextColor('#6D7B93'); // text-secondary
        const pageText = `Page ${i} of ${pageCount}`;
        doc.text(pageText, pageWidth / 2, pageHeight - 10, { align: 'center' });

        const generationDate = `Generated on: ${new Date().toLocaleString(lang, dateLocaleOptions)}`;
        doc.text(generationDate, 15, pageHeight - 10);
    }
};


// PDF Export for Sales Report
export const exportSalesToPDF = async (sales: Sale[], settings: { currency: string }, dateRange: { start: string, end: string }, lang: string) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    const getSaleProfit = (sale: Sale): number => {
        const totalCost = sale.items.reduce((sum, item) => sum + (item.cost || 0) * item.quantity, 0);
        return sale.finalTotal - totalCost;
    };

    const totalRevenue = sales.reduce((sum, sale) => sum + sale.finalTotal, 0);
    const totalProfit = sales.reduce((sum, sale) => sum + getSaleProfit(sale), 0);
    const totalItemsSold = sales.reduce((sum, sale) => sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0);
    const numberOfTransactions = sales.length;
    
    const saleItems = sales.flatMap(sale =>
        sale.items.map(item => ({
            ...item,
            date: sale.date,
            user: sale.user,
        }))
    );
    
    const [logoPngBase64, ...images] = await Promise.all([
        urlToBase64(logoBase64),
        ...saleItems.map(item => item.image ? urlToBase64(item.image) : Promise.resolve(placeholderImg))
    ]);

    // Draw header and summary for the FIRST page
    addHeader(doc, 'Sales Report', dateRange, lang, logoPngBase64);
    
    doc.setFontSize(12);
    doc.setTextColor('#283E51');
    doc.setFont('helvetica', 'bold');
    doc.text("Report Summary", 15, 48);
    doc.setDrawColor('#A3B1C6');
    doc.setLineWidth(0.2);
    doc.line(15, 50, pageWidth - 15, 50);

    const summaryData = [
        ['Total Revenue:', `${settings.currency}${totalRevenue.toFixed(2)}`],
        ['Total Profit:', `${settings.currency}${totalProfit.toFixed(2)}`],
        ['Items Sold:', totalItemsSold.toString()],
        ['Transactions:', numberOfTransactions.toString()],
    ];

    autoTable(doc, {
        body: summaryData,
        startY: 53,
        theme: 'plain',
        styles: { font: 'helvetica', fontSize: 10, cellPadding: 1.5 },
        columnStyles: {
            0: { fontStyle: 'bold', halign: 'left' },
            1: { halign: 'right' },
        },
        margin: { left: 15, right: pageWidth / 2 + 15 }
    });
    
    const summaryFinalY = (doc as any).lastAutoTable.finalY;

    // Add Transactions title
    doc.setFontSize(12);
    doc.setTextColor('#283E51');
    doc.setFont('helvetica', 'bold');
    doc.text("Transactions", 15, summaryFinalY + 10);
    
    const mainTableStartY = summaryFinalY + 15;
    
    const body = saleItems.map(item => [
        '', // Image placeholder
        item.name,
        new Date(item.date).toLocaleString(lang, dateLocaleOptions),
        item.user,
        item.quantity,
        `${settings.currency}${item.price.toFixed(2)}`,
        `${settings.currency}${(item.price * item.quantity).toFixed(2)}`,
        `${settings.currency}${((item.price * item.quantity) - ((item.cost || 0) * item.quantity)).toFixed(2)}`
    ]);

    autoTable(doc, {
        head: [['', 'Product', 'Date', 'User', 'Qty', 'Price', 'Total', 'Profit']],
        body: body,
        didDrawCell: (data) => {
            if (data.section === 'body' && data.column.index === 0) {
                const imgData = images[data.row.index];
                if (imgData) {
                    const imgProps = doc.getImageProperties(imgData);
                    const imgWidth = 10;
                    const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                    const x = data.cell.x + (data.cell.width - imgWidth) / 2;
                    const y = data.cell.y + (data.cell.height - imgHeight) / 2;
                    doc.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);
                }
            }
        },
        didDrawPage: (data) => {
            if (data.pageNumber > 1) {
                addHeader(doc, 'Sales Report', dateRange, lang, logoPngBase64);
            }
        },
        startY: mainTableStartY,
        theme: 'grid',
        tableLineColor: [224, 229, 236],
        styles: { minCellHeight: 15, valign: 'middle', fontSize: 9 },
        columnStyles: {
            0: { cellWidth: 15, halign: 'center' }
        },
        headStyles: {
            fillColor: '#4B79A1',
            textColor: '#FFFFFF',
            fontStyle: 'bold'
        },
        alternateRowStyles: {
            fillColor: '#F5F7FA'
        },
        margin: { top: 38 }
    });
    
    addFooter(doc, lang);
    const dateString = new Date().toISOString().split('T')[0];
    doc.save(`SalesReport_${dateString}.pdf`);
};

// Excel Export for Sales Report
export const exportSalesToExcel = (sales: Sale[], settings: { currency: string }, lang: string) => {
    const worksheetData = sales.flatMap(sale =>
        sale.items.map(item => ({
            'Product': item.name,
            'Date': new Date(sale.date).toLocaleString(lang, dateLocaleOptions),
            'User': sale.user,
            'Quantity': item.quantity,
            'Price': item.price,
            'Total': item.price * item.quantity,
            'Profit': (item.price - (item.cost || 0)) * item.quantity,
        }))
    );
    const worksheet = utils.json_to_sheet(worksheetData);

    worksheet['!cols'] = [ {wch:25}, {wch:20}, {wch:15}, {wch:10}, {wch:10}, {wch:10}, {wch:10} ];
    worksheetData.forEach((_row, index) => {
        const i = index + 2;
        const priceCell = `E${i}`;
        const totalCell = `F${i}`;
        const profitCell = `G${i}`;
        if(worksheet[priceCell]) worksheet[priceCell].z = `"${settings.currency}"#,##0.00`;
        if(worksheet[totalCell]) worksheet[totalCell].z = `"${settings.currency}"#,##0.00`;
        if(worksheet[profitCell]) worksheet[profitCell].z = `"${settings.currency}"#,##0.00`;
    });

    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, worksheet, "Sales by Item");
    writeFile(workbook, "sales-report-by-item.xlsx");
};


// PDF Export for a single receipt
export const exportReceiptPDF = async (sale: Sale, settings: { currency: string }, lang: string) => {
    const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: [80, 297]
    });

    const logoPngBase64 = await urlToBase64(logoBase64);
    const leftMargin = 5;
    let y = 5;

    doc.addImage(logoPngBase64, 'PNG', 25, y, 30, 10);
    y += 15;

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.text(`Sale ID: ${sale.id}`, leftMargin, y);
    y += 4;
    doc.text(`Date: ${new Date(sale.date).toLocaleString(lang, dateLocaleOptions)}`, leftMargin, y);
    y += 4;
    doc.text(`Cashier: ${sale.user}`, leftMargin, y);
    y += 6;
    
    doc.setLineDashPattern([1, 1], 0);
    doc.line(leftMargin, y, 75, y);
    y += 1;
    doc.setLineDashPattern([], 0);

    autoTable(doc, {
        startY: y,
        head: [['Item', 'Qty', 'Total']],
        body: sale.items.map((item: CartItem) => [
            item.name,
            item.quantity,
            (item.quantity * item.price).toFixed(2),
        ]),
        theme: 'plain',
        styles: { fontSize: 8, cellPadding: 1, font: 'courier' },
        headStyles: { fontStyle: 'bold' },
        margin: { left: leftMargin },
        tableWidth: 70
    });

    y = (doc as any).lastAutoTable.finalY + 3;
    doc.setLineDashPattern([1, 1], 0);
    doc.line(leftMargin, y, 75, y);
    y += 1;
    doc.setLineDashPattern([], 0);

    const summary: (string[])[] = [
        ['Subtotal:', `${settings.currency}${sale.total.toFixed(2)}`],
        ['Discount:', `${settings.currency}${sale.discount.toFixed(2)}`],
        ['TOTAL:', `${settings.currency}${sale.finalTotal.toFixed(2)}`],
    ];
    
    autoTable(doc, {
        startY: y,
        body: summary,
        theme: 'plain',
        styles: { fontSize: 9, cellPadding: 1, font: 'courier' },
        columnStyles: {
            0: { halign: 'left', fontStyle: 'bold' },
            1: { halign: 'right' },
        },
        margin: { left: leftMargin },
        tableWidth: 70
    });
    
    y = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(9);
    doc.setFont('courier', 'bold');
    doc.text("Thank you for your purchase!", 40, y, { align: 'center' });

    doc.save(`receipt-${sale.id}.pdf`);
};

export const exportPerformanceToPDF = async (performanceData: UserPerformance[], settings: { currency: string }, dateRange: { start: string, end: string }, lang: string) => {
    const doc = new jsPDF();
    const logoPngBase64 = await urlToBase64(logoBase64);

    const body = performanceData.map(p => [
        p.username,
        `${settings.currency}${p.totalRevenue.toFixed(2)}`,
        `${settings.currency}${p.totalProfit.toFixed(2)}`,
        `${settings.currency}${p.salaryPaid.toFixed(2)}`,
        `${settings.currency}${p.netProfit.toFixed(2)}`,
        p.transactions.toString(),
        p.itemsSold.toString(),
        `${settings.currency}${p.avgSaleValue.toFixed(2)}`
    ]);

    autoTable(doc, {
        head: [['User', 'Total Revenue', 'Gross Profit', 'Salary Paid', 'Net Profit', 'Transactions', 'Items Sold', 'Avg. Sale']],
        body: body,
        didDrawPage: (data) => {
             addHeader(doc, 'Employee Performance Report', dateRange, lang, logoPngBase64);
        },
        didDrawCell: (data) => {
            if (data.section === 'body') {
                const rowData = performanceData[data.row.index];
                if (data.column.index === 4) { // Net Profit
                    doc.setTextColor(rowData.netProfit < 0 ? '#d9534f' : '#2ca02c');
                }
                if (data.column.index === 3 && rowData.salaryPaid > 0) { // Salary Paid
                    doc.setTextColor('#d9534f');
                }
            }
        },
        startY: 45,
        theme: 'grid',
        headStyles: { fillColor: '#4B79A1', textColor: '#FFFFFF', fontStyle: 'bold' },
        alternateRowStyles: { fillColor: '#F5F7FA' },
        margin: { top: 38 }
    });

    addFooter(doc, lang);
    const dateString = new Date().toISOString().split('T')[0];
    doc.save(`PerformanceReport_${dateString}.pdf`);
};

export const exportPerformanceToExcel = (performanceData: UserPerformance[], settings: { currency: string }, lang: string) => {
    const worksheetData = performanceData.map(p => ({
        'User': p.username,
        'Total Revenue': p.totalRevenue,
        'Gross Profit': p.totalProfit,
        'Salary Paid': p.salaryPaid,
        'Net Profit': p.netProfit,
        'Transactions': p.transactions,
        'Items Sold': p.itemsSold,
        'Avg. Sale Value': p.avgSaleValue
    }));

    const worksheet = utils.json_to_sheet(worksheetData);
    
    worksheet['!cols'] = [ {wch:20}, {wch:20}, {wch:20}, {wch:20}, {wch:20}, {wch:15}, {wch:15}, {wch:20} ];
    worksheetData.forEach((_row, index) => {
        const i = index + 2;
        const revenueCell = `B${i}`;
        const grossProfitCell = `C${i}`;
        const salaryPaidCell = `D${i}`;
        const netProfitCell = `E${i}`;
        const avgSaleCell = `H${i}`;
        if(worksheet[revenueCell]) worksheet[revenueCell].z = `"${settings.currency}"#,##0.00`;
        if(worksheet[grossProfitCell]) worksheet[grossProfitCell].z = `"${settings.currency}"#,##0.00`;
        if(worksheet[salaryPaidCell]) worksheet[salaryPaidCell].z = `"${settings.currency}"#,##0.00`;
        if(worksheet[netProfitCell]) worksheet[netProfitCell].z = `"${settings.currency}"#,##0.00`;
        if(worksheet[avgSaleCell]) worksheet[avgSaleCell].z = `"${settings.currency}"#,##0.00`;
    });

    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, worksheet, "Employee Performance");
    writeFile(workbook, "employee-performance-report.xlsx");
};

export const exportProductsToExcel = (products: Product[], settings: { currency: string }) => {
    const worksheetData = products.map(p => ({
        'Name': p.name,
        'Category': p.category,
        'Barcode': p.barcode || '',
        'Stock': p.stock,
        'Cost': p.cost || 0,
        'Price': p.price
    }));
    const worksheet = utils.json_to_sheet(worksheetData);
    worksheet['!cols'] = [ {wch:30}, {wch:20}, {wch:20}, {wch:10}, {wch:10}, {wch:10} ];
    worksheetData.forEach((_row, index) => {
        const i = index + 2;
        const costCell = `E${i}`;
        const priceCell = `F${i}`;
        if(worksheet[costCell]) worksheet[costCell].z = `"${settings.currency}"#,##0.00`;
        if(worksheet[priceCell]) worksheet[priceCell].z = `"${settings.currency}"#,##0.00`;
    });
    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, worksheet, "Products");
    writeFile(workbook, "product-list.xlsx");
};