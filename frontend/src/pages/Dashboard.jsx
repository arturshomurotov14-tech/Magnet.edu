import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  GraduationCap,
  DollarSign,
  AlertCircle,
  TrendingUp,
  Calendar,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user, isAdmin, isTeacher } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAdmin || isTeacher) {
      loadStats();
    } else {
      setLoading(false);
    }
  }, []);

  const loadStats = async () => {
    try {
      const response = await axios.get('/dashboard/stats');
      setStats(response.data.stats);
    } catch (error) {
      console.error('Load stats error:', error);
      toast.error('Statistikani yuklashda xatolik');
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

  if (!isAdmin && !isTeacher) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">
          Xush kelibsiz, {user?.full_name}!
        </h2>
        <p className="text-gray-600">
          Sizning profilingiz va to'lovlaringizni ko'rish uchun "Invoices" bo'limiga o'ting.
        </p>
      </div>
    );
  }

  const COLORS = ['#0ea5e9', '#8b5cf6', '#f59e0b', '#ef4444', '#22c55e'];

  const statCards = [
    {
      title: 'Jami O\'quvchilar',
      value: stats?.total_students || 0,
      icon: GraduationCap,
      gradient: 'from-blue-500 to-cyan-500',
      textColor: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      title: 'Jami Guruhlar',
      value: stats?.total_groups || 0,
      icon: Users,
      gradient: 'from-purple-500 to-pink-500',
      textColor: 'text-purple-600',
      bgColor: 'bg-purple-50'
    },
    {
      title: 'Joriy Oy Yig\'im',
      value: `${new Intl.NumberFormat('uz-UZ').format(stats?.current_month?.total_paid || 0)} so'm`,
      icon: DollarSign,
      gradient: 'from-green-500 to-emerald-500',
      textColor: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      title: 'Kechikkan To\'lovlar',
      value: `${stats?.overdue?.count || 0} ta`,
      icon: AlertCircle,
      gradient: 'from-red-500 to-orange-500',
      textColor: 'text-red-600',
      bgColor: 'bg-red-50',
      subtitle: `${new Intl.NumberFormat('uz-UZ').format(stats?.overdue?.amount || 0)} so'm`
    },
  ];

  // Prepare data for charts
  const monthlyTrends = stats?.monthly_trends?.reverse().map(t => ({
    name: `${t.month}/${t.year}`,
    'To\'lov': t.total_due,
    'To\'langan': t.total_paid
  })) || [];

  const paymentMethodsData = stats?.payment_methods?.map(pm => ({
    name: pm.method === 'cash' ? 'Naqd' : pm.method === 'click' ? 'Click' : pm.method === 'payme' ? 'Payme' : pm.method,
    value: pm.total
  })) || [];

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Welcome Card */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl shadow-xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">
          Xush kelibsiz, {user?.full_name}! 👋
        </h1>
        <p className="text-blue-100">
          Bugungi sana: {new Date().toLocaleDateString('uz-UZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div key={index} className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden">
              <div className={`bg-gradient-to-r ${card.gradient} p-6`}>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-white/80 text-sm font-medium mb-2">{card.title}</p>
                    <h3 className="text-3xl font-bold text-white">{card.value}</h3>
                    {card.subtitle && (
                      <p className="text-white/80 text-sm mt-1">{card.subtitle}</p>
                    )}
                  </div>
                  <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-blue-600" />
            Oylik Tendensiya
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                formatter={(value) => `${new Intl.NumberFormat('uz-UZ').format(value)} so'm`}
              />
              <Legend />
              <Line type="monotone" dataKey="To'lov" stroke="#0ea5e9" strokeWidth={2} dot={{ fill: '#0ea5e9', r: 4 }} />
              <Line type="monotone" dataKey="To'langan" stroke="#22c55e" strokeWidth={2} dot={{ fill: '#22c55e', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Payment Methods */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-green-600" />
            To'lov Usullari
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={paymentMethodsData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {paymentMethodsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => `${new Intl.NumberFormat('uz-UZ').format(value)} so'm`}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Current Month Summary */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <Calendar className="w-6 h-6 text-purple-600" />
          Joriy Oy Xulosasi
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6">
            <p className="text-gray-600 text-sm font-medium mb-2">Jami To'lov</p>
            <p className="text-3xl font-bold text-blue-600">
              {new Intl.NumberFormat('uz-UZ').format(stats?.current_month?.total_due || 0)} so'm
            </p>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6">
            <p className="text-gray-600 text-sm font-medium mb-2">To'langan</p>
            <p className="text-3xl font-bold text-green-600">
              {new Intl.NumberFormat('uz-UZ').format(stats?.current_month?.total_paid || 0)} so'm
            </p>
          </div>
          <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl p-6">
            <p className="text-gray-600 text-sm font-medium mb-2">Qarz</p>
            <p className="text-3xl font-bold text-orange-600">
              {new Intl.NumberFormat('uz-UZ').format(stats?.current_month?.total_outstanding || 0)} so'm
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
