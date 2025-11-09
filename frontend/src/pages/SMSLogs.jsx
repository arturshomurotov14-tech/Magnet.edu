import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { MessageSquare, CheckCircle, XCircle, Clock } from 'lucide-react';

const SMSLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    try {
      const response = await axios.get('/sms/logs');
      setLogs(response.data.logs);
    } catch (error) {
      toast.error('SMS logs yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    if (status === 'sent' || status === 'delivered') {
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    } else if (status === 'failed') {
      return <XCircle className="w-5 h-5 text-red-500" />;
    } else {
      return <Clock className="w-5 h-5 text-yellow-500" />;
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
        <h1 className="text-3xl font-bold text-gray-800">SMS Logs</h1>
        <p className="text-gray-600 mt-1">{logs.length} ta SMS</p>
      </div>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Telefon</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Xabar</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Sana</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-medium text-gray-800">{log.phone}</span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-gray-700 max-w-md truncate">{log.message}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-gray-600">
                      {new Date(log.sent_at).toLocaleString('uz-UZ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(log.status)}
                      <span className="capitalize text-gray-700">{log.status}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {logs.length === 0 && (
          <div className="p-12 text-center">
            <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">SMS logs topilmadi</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SMSLogs;
