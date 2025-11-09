import { useState } from 'react';
import { Calendar, BookOpen } from 'lucide-react';

const Lessons = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Darslar</h1>
        <p className="text-gray-600 mt-1">Dars rejalari va davomat</p>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600 mb-4">Bu sahifa ishlab chiqilmoqda</p>
        <p className="text-sm text-gray-500">
          Dars rejalarini yaratish va davomatni belgilash funksiyasi qo'shiladi
        </p>
      </div>
    </div>
  );
};

export default Lessons;
