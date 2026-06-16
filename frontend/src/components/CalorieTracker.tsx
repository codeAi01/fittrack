import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Calendar, Sparkles } from 'lucide-react';
import { UserProfile } from './ProfileSettings';

interface FoodHistoryItem {
  id: number;
  date_str: string;
  food_name: string;
  calories: number;
  quantity: number;
  original_text: string;
}

interface CalorieTrackerProps {
  profile: UserProfile | null;
  selectedDate: string;
  onDateChange: (date: string) => void;
  caloriesEaten: number;
  setCaloriesEaten: (cals: number) => void;
}

export const CalorieTracker: React.FC<CalorieTrackerProps> = ({
  profile,
  selectedDate,
  onDateChange,
  caloriesEaten,
  setCaloriesEaten,
}) => {
  const [inputText, setInputText] = useState('');
  const [history, setHistory] = useState<FoodHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [nlpMessage, setNlpMessage] = useState<{ text: string; success: boolean } | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/calorie/history?date_str=${selectedDate}`);
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
        const total = data.reduce((sum: number, item: FoodHistoryItem) => sum + item.calories, 0);
        setCaloriesEaten(total);
      }
    } catch (error) {
      console.error('Error fetching food history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [selectedDate]);

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setParsing(true);
    setNlpMessage(null);
    try {
      const response = await fetch('/api/calorie/log-text', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: inputText,
          date_str: selectedDate,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setNlpMessage({ text: data.message, success: true });
        setInputText('');
        fetchHistory();
      } else {
        setNlpMessage({ text: data.message, success: false });
      }
    } catch (error) {
      console.error('Error logging food:', error);
      setNlpMessage({ text: 'Error communicating with server.', success: false });
    } finally {
      setParsing(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`/api/calorie/history/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        fetchHistory();
      }
    } catch (error) {
      console.error('Error deleting entry:', error);
    }
  };

  const target = profile?.target_calories || 2000;
  const percentage = Math.min(Math.round((caloriesEaten / target) * 100), 999);
  const remaining = target - caloriesEaten;

  // Progress ring math
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(percentage, 100) / 100) * circumference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Target Progress Card */}
      <div className="glass-card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={16} /> Date Selector
          </span>
          <input
            type="date"
            className="form-input"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            style={{ width: 'auto', padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
          />
        </div>

        <div className="progress-ring-container">
          <div className="calorie-gauge">
            <svg width="100" height="100">
              <circle
                stroke="rgba(255,255,255,0.05)"
                fill="transparent"
                strokeWidth="8"
                r={radius}
                cx="50"
                cy="50"
              />
              <circle
                className="progress-ring-circle"
                stroke={caloriesEaten > target ? 'var(--color-danger)' : 'var(--color-success)'}
                fill="transparent"
                strokeWidth="8"
                strokeDasharray={`${circumference} ${circumference}`}
                style={{ strokeDashoffset }}
                r={radius}
                cx="50"
                cy="50"
              />
            </svg>
            <div className="calorie-gauge-text">
              <div className="calorie-gauge-num" style={{ color: caloriesEaten > target ? 'var(--color-danger)' : 'var(--color-success)' }}>
                {percentage}%
              </div>
              <div className="calorie-gauge-label">Goal</div>
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Eaten:</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>{caloriesEaten} kcal</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Target:</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>{target} kcal</span>
            </div>
            <div style={{ borderTop: '1px solid var(--border-color)', margin: '0.5rem 0', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {remaining >= 0 ? 'Remaining:' : 'Over limit:'}
              </span>
              <span style={{ fontSize: '0.95rem', fontWeight: 800, color: remaining >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                {Math.abs(remaining)} kcal
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* NLP Intake Logger */}
      <div className="glass-card" style={{ padding: '1.25rem' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Sparkles size={16} className="text-secondary" style={{ color: 'var(--color-secondary)' }} /> Log Meal via NLP
        </h3>
        
        <form onSubmit={handleLogSubmit}>
          <div className="form-group" style={{ marginBottom: '0.75rem' }}>
            <textarea
              className="form-input"
              rows={3}
              placeholder="e.g., I ate two eggs and a slice of bread for breakfast"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              style={{ resize: 'none', fontSize: '0.875rem' }}
              required
            />
          </div>
          <button
            type="submit"
            disabled={parsing || !inputText.trim()}
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.6rem' }}
          >
            {parsing ? 'Parsing meals...' : 'Log Intake'}
          </button>
        </form>

        {nlpMessage && (
          <div
            style={{
              marginTop: '0.75rem',
              padding: '0.5rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.75rem',
              backgroundColor: nlpMessage.success ? 'var(--color-success-glow)' : 'var(--color-danger-glow)',
              border: `1px solid ${nlpMessage.success ? 'var(--color-success)' : 'var(--color-danger)'}`,
              color: nlpMessage.success ? '#d1fae5' : '#fee2e2',
            }}
          >
            {nlpMessage.text}
          </div>
        )}
      </div>

      {/* Intake History */}
      <div className="glass-card" style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column', maxHeight: '380px' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem' }}>Meal Log History</h3>
        
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {loading ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '1.5rem' }}>Loading log...</div>
          ) : history.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem' }}>
              No food logged for this day.
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.5rem 0.75rem',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <div style={{ flex: 1, minWidth: 0, paddingRight: '0.5rem' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.food_name}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    "{item.original_text}"
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-secondary)' }}>
                    +{item.calories} kcal
                  </span>
                  <button
                    onClick={() => handleDelete(item.id)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', transition: 'color var(--transition-fast)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-danger)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
