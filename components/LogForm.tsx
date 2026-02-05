
import React, { useState, useEffect } from 'react';
import { ReadingSlot, GlucoseReading } from '../types';

interface LogFormProps {
  readings: GlucoseReading[];
  onSave: (reading: GlucoseReading) => void;
}

const LogForm: React.FC<LogFormProps> = ({ readings, onSave }) => {
  // Use local date for YYYY-MM-DD format
  const getTodayLocal = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const [selectedDate, setSelectedDate] = useState(getTodayLocal());
  const [editingSlot, setEditingSlot] = useState<ReadingSlot | null>(null);
  const [inputValue, setInputValue] = useState<string>('');
  const [notes, setNotes] = useState('');

  const currentDayData = readings.find(r => r.date === selectedDate) || {
    id: selectedDate,
    date: selectedDate,
    readings: {},
    notes: ''
  };

  useEffect(() => {
    setNotes(currentDayData.notes || '');
  }, [selectedDate, currentDayData.notes]);

  const slots = Object.values(ReadingSlot);
  const completedCount = Object.keys(currentDayData.readings).length;
  const progressPercent = (completedCount / slots.length) * 100;

  const handleSaveSlot = (slot: ReadingSlot) => {
    const numValue = inputValue === '' ? undefined : parseFloat(inputValue);
    if (numValue === undefined) return;

    const updatedReadings = {
      ...currentDayData.readings,
      [slot]: numValue
    };

    onSave({
      ...currentDayData,
      readings: updatedReadings,
      notes
    });
    
    setEditingSlot(null);
    setInputValue('');
  };

  const handleNotesChange = (newNotes: string) => {
    setNotes(newNotes);
    onSave({
      ...currentDayData,
      notes: newNotes
    });
  };

  const openEdit = (slot: ReadingSlot) => {
    setEditingSlot(slot);
    setInputValue(currentDayData.readings[slot]?.toString() || '');
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-2xl mx-auto">
      {/* Date Entry Point Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-500 text-xl">
              <i className="fas fa-calendar-day"></i>
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">Active Log Day</h2>
              <p className="text-slate-500 text-xs">Switch date to view or add past entries</p>
            </div>
          </div>
          <div className="relative">
            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full md:w-auto px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none transition-all text-sm font-bold bg-slate-50 hover:bg-white cursor-pointer text-slate-900"
            />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="mb-8">
          <div className="flex justify-between items-end mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Daily Progress</span>
            <span className="text-xs font-bold text-rose-600">{completedCount} of {slots.length} Checkpoints</span>
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-rose-500 transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Checkpoint List */}
        <div className="space-y-3">
          {slots.map((slot) => {
            const value = currentDayData.readings[slot];
            const isEditing = editingSlot === slot;
            const isDone = value !== undefined;

            return (
              <div 
                key={slot} 
                className={`group relative p-4 rounded-2xl border transition-all duration-200 ${
                  isEditing 
                    ? 'border-rose-300 ring-4 ring-rose-50 bg-white' 
                    : isDone 
                      ? 'border-slate-100 bg-slate-50/50' 
                      : 'border-slate-100 bg-white hover:border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      isDone ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-400'
                    }`}>
                      {isDone ? <i className="fas fa-check"></i> : slots.indexOf(slot) + 1}
                    </div>
                    <span className={`font-semibold text-sm ${isDone ? 'text-slate-700' : 'text-slate-400'}`}>
                      {slot}
                    </span>
                  </div>

                  {!isEditing ? (
                    <div className="flex items-center gap-4">
                      {isDone && (
                        <span className="text-lg font-bold text-rose-600">
                          {value} <span className="text-[10px] text-slate-400 uppercase">mg/dL</span>
                        </span>
                      )}
                      <button 
                        onClick={() => openEdit(slot)}
                        className={`text-xs font-bold px-4 py-2 rounded-lg transition-colors ${
                          isDone 
                            ? 'text-slate-400 hover:text-slate-600' 
                            : 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                        }`}
                      >
                        {isDone ? 'Edit' : 'Add Reading'}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <input
                          autoFocus
                          type="number"
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSaveSlot(slot)}
                          className="w-24 px-3 py-2 border border-rose-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none text-right font-black text-rose-700 bg-slate-50 placeholder-slate-300 shadow-inner"
                          placeholder="---"
                        />
                      </div>
                      <button 
                        onClick={() => handleSaveSlot(slot)}
                        className="bg-rose-500 text-white p-2 rounded-lg hover:bg-rose-600 transition-colors shadow-sm"
                      >
                        <i className="fas fa-save"></i>
                      </button>
                      <button 
                        onClick={() => setEditingSlot(null)}
                        className="text-slate-400 p-2 hover:text-slate-600"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 pt-8 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Daily Notes</label>
          <textarea
            value={notes}
            onChange={(e) => handleNotesChange(e.target.value)}
            placeholder="Add context (e.g., 'Ate pizza', 'Ran 5km')..."
            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none h-24 resize-none text-sm transition-all text-slate-700"
          />
          <p className="mt-2 text-[10px] text-slate-400 italic text-right">Progress is saved automatically.</p>
        </div>
      </div>

      {completedCount === slots.length && (
        <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center text-white">
            <i className="fas fa-check-double"></i>
          </div>
          <div>
            <h4 className="text-emerald-800 font-bold text-sm">Log Complete for {selectedDate}</h4>
            <p className="text-emerald-700 text-xs opacity-80">All checkpoints recorded. Trends are now up to date.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default LogForm;
