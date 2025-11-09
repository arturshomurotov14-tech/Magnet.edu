import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FileText, Download, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';

const Invoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  useEffect(() => {
    loadInvoices();
  }, [selectedYear, selectedMonth, filter]);

  const loadInvoices = async () => {
    try {
      const params = { year: selectedYear, month: selectedMonth };
      if (filter !== 'all') params.status = filter;

      const response = await axios.get('/invoices', { params });
      setInvoices(response.data.invoices);
    } catch (error) {
      toast.error('Invoices yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      paid: 'bg-green-100 text-green-700',
      unpaid: 'bg-red-100 text-red-700',
      partial: 'bg-yellow-100 text-yellow-700',
      overdue: 'bg-orange-100 text-orange-700'
    };

    const labels = {
      paid: 'To\'langan',
      unpaid: 'To\'lanmagan',
      partial: 'Qisman',
      overdue: 'Kechikkan'
    };

    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const downloadCSV = async () => {
    try {
      const response = await axios.get('/dashboard/export/csv', {
        params: { year: selectedYear, month: selectedMonth },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `hisobot-${selectedYear}-${selectedMonth}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success('CSV yuklab olindi');
    } catch (error) {
      toast.error('Yuklab olishda xatolik');
    }
  };

  const downloadPDF = async () => {
    try {
      const response = await axios.get('/dashboard/export/pdf', {
        params: { year: selectedYear, month: selectedMonth },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `hisobot-${selectedYear}-${selectedMonth}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success('PDF yuklab olindi');
    } catch (error) {
      toast.error('Yuklab olishda xatolik');
    }
  };

  const monthNames = [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
    'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Invoices</h1>
          <p className="text-gray-600 mt-1">{invoices.length} ta invoice</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={downloadCSV}
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={downloadPDF}
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
        >
          {[2024, 2025, 2026].map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>

        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
        >
          {monthNames.map((month, index) => (
            <option key={index + 1} value={index + 1}>{month}</option>
          ))}
        </select>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
        >
          <option value="all">Barcha statuslar</option>
          <option value="paid">To'langan</option>
          <option value="unpaid">To'lanmagan</option>
          <option value="partial">Qisman</option>
          <option value="overdue">Kechikkan</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">O'quvchi</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Guruh</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Summa</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">To'langan</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Qarz</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Muddat</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-gray-800">{invoice.student_name}</p>
                      <p className="text-sm text-gray-500">{invoice.student_phone}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-gray-700">{invoice.group_name || '-'}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-medium text-gray-800">
                      {new Intl.NumberFormat('uz-UZ').format(invoice.amount_due)} so'm
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-green-600 font-medium">
                      {new Intl.NumberFormat('uz-UZ').format(invoice.amount_paid)} so'm
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-red-600 font-medium">
                      {new Intl.NumberFormat('uz-UZ').format(invoice.balance)} so'm
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-gray-700">
                      {new Date(invoice.due_date).toLocaleDateString('uz-UZ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(invoice.status)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {invoices.length === 0 && (
          <div className="p-12 text-center">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Invoices topilmadi</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Invoices;
