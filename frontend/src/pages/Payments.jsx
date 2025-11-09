import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { CreditCard, DollarSign } from 'lucide-react';

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      const response = await axios.get('/payments');
      setPayments(response.data.payments);
    } catch (error) {
      toast.error('To\'lovlarni yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">To'lovlar</h1>
        <p className="text-gray-600 mt-1">{payments.length} ta to'lov</p>
      </div>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">O'quvchi</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Summa</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Usul</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Sana</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {payments.map((payment) => (
                <tr key={payment.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-800">{payment.student_name}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-medium text-green-600">
                      {new Intl.NumberFormat('uz-UZ').format(payment.amount)} so'm
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium capitalize">
                      {payment.payment_method}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {new Date(payment.payment_date).toLocaleDateString('uz-UZ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {payments.length === 0 && (
          <div className="p-12 text-center">
            <CreditCard className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">To'lovlar topilmadi</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Payments;
