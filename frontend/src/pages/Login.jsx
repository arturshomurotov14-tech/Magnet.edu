import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BookOpen, Mail, Lock, LogIn } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const result = await login(email, password);
    
    if (result.success) {
      navigate('/dashboard');
    }
    
    setLoading(false);
  };

  // Demo accounts for quick testing
  const demoAccounts = [
    { email: 'admin@sinf.uz', password: 'admin123', role: 'Admin' },
    { email: 'teacher1@sinf.uz', password: 'teacher123', role: 'O\'qituvchi' },
    { email: 'student1@sinf.uz', password: 'student123', role: 'O\'quvchi' },
  ];

  const fillDemoAccount = (demo) => {
    setEmail(demo.email);
    setPassword(demo.password);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-6xl w-full grid md:grid-cols-2 gap-8 items-center">
        {/* Left Side - Branding */}
        <div className="hidden md:block text-center">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-12 shadow-2xl">
            <div className="flex justify-center mb-6">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-6 rounded-3xl shadow-lg">
                <BookOpen className="w-20 h-20 text-white" />
              </div>
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
              Sinf Boshqaruv Tizimi
            </h1>
            <p className="text-gray-600 text-lg mb-8">
              O'quvchilar, guruhlar va to'lovlarni boshqaring
            </p>
            <div className="space-y-4 text-left">
              <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl">
                <div className="bg-blue-500 text-white p-2 rounded-lg">✓</div>
                <span className="text-gray-700">Guruhlar va o'quvchilarni boshqarish</span>
              </div>
              <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-xl">
                <div className="bg-purple-500 text-white p-2 rounded-lg">✓</div>
                <span className="text-gray-700">Avtomatik to'lov eslatmalari</span>
              </div>
              <div className="flex items-center gap-3 p-4 bg-indigo-50 rounded-xl">
                <div className="bg-indigo-500 text-white p-2 rounded-lg">✓</div>
                <span className="text-gray-700">Hisobotlar va statistika</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="w-full">
          <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Kirish</h2>
              <p className="text-gray-600">Tizimga kirish uchun ma'lumotlaringizni kiriting</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-colors"
                    placeholder="email@example.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Parol
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-colors"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="spinner w-6 h-6 border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <LogIn className="w-5 h-5" />
                    Kirish
                  </>
                )}
              </button>
            </form>

            {/* Demo Accounts */}
            <div className="mt-8 pt-6 border-t border-gray-200">
              <p className="text-sm text-gray-600 text-center mb-4">Demo hisoblar (test uchun):</p>
              <div className="grid gap-2">
                {demoAccounts.map((demo, index) => (
                  <button
                    key={index}
                    onClick={() => fillDemoAccount(demo)}
                    className="text-left px-4 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors text-sm"
                  >
                    <span className="font-medium text-gray-700">{demo.role}:</span>
                    <span className="text-gray-500 ml-2">{demo.email}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="absolute bottom-4 left-0 right-0 text-center">
        <p className="text-sm text-gray-600">
          © 2025 Sinf Boshqaruv Tizimi • Yaratuvchi: <span className="font-semibold">Shomurotov Artur</span>
        </p>
      </div>
    </div>
  );
};

export default Login;
