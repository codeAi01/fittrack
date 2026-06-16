import React, { useState } from 'react';
import { User, Activity, Settings } from 'lucide-react';

export interface UserProfile {
  id: number;
  age: number;
  gender: string;
  weight: number;
  height: number;
  activity_level: string;
  target_calories: number;
}

interface ProfileSettingsProps {
  profile: UserProfile | null;
  onProfileUpdated: (updated: UserProfile) => void;
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({ profile, onProfileUpdated }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [age, setAge] = useState(profile?.age || 28);
  const [gender, setGender] = useState(profile?.gender || 'male');
  const [weight, setWeight] = useState(profile?.weight || 75);
  const [height, setHeight] = useState(profile?.height || 178);
  const [activityLevel, setActivityLevel] = useState(profile?.activity_level || 'moderate');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (profile) {
      setAge(profile.age);
      setGender(profile.gender);
      setWeight(profile.weight);
      setHeight(profile.height);
      setActivityLevel(profile.activity_level);
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          age: Number(age),
          gender,
          weight: Number(weight),
          height: Number(height),
          activity_level: activityLevel,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        onProfileUpdated(data);
        setIsOpen(false);
      } else {
        console.error('Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="glass-card" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ background: 'rgba(79, 70, 229, 0.1)', padding: '0.5rem', borderRadius: '50%', color: 'var(--color-primary)' }}>
            <User size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Fitness Profile</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {profile ? `${profile.gender.toUpperCase()} • ${profile.age} yrs • ${profile.weight}kg` : 'Loading...'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="btn btn-secondary"
          style={{ padding: '0.4rem', borderRadius: '50%' }}
        >
          <Settings size={18} />
        </button>
      </div>

      {profile && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1.25rem', padding: '0.75rem', background: 'rgba(0,0,0,0.15)', borderRadius: 'var(--radius-sm)' }}>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase' }}>Target Daily Limit</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-secondary)' }}>{profile.target_calories} kcal</span>
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase' }}>Activity Profile</span>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, textTransform: 'capitalize', color: 'var(--text-primary)', display: 'block', marginTop: '3px' }}>
              {profile.activity_level.replace('_', ' ')}
            </span>
          </div>
        </div>
      )}

      {isOpen && (
        <form onSubmit={handleSubmit} style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Age</label>
              <input
                type="number"
                className="form-input"
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                min="1"
                max="120"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Gender</label>
              <select
                className="form-input"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                style={{ background: 'rgba(0,0,0,0.25)' }}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Weight (kg)</label>
              <input
                type="number"
                className="form-input"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                min="10"
                max="300"
                step="0.1"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Height (cm)</label>
              <input
                type="number"
                className="form-input"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                min="50"
                max="250"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Activity Level</label>
            <select
              className="form-input"
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value)}
              style={{ background: 'rgba(0,0,0,0.25)' }}
            >
              <option value="sedentary">Sedentary (Little/no exercise)</option>
              <option value="light">Lightly Active (Exercise 1-3 days/wk)</option>
              <option value="moderate">Moderately Active (Exercise 3-5 days/wk)</option>
              <option value="active">Active (Exercise 6-7 days/wk)</option>
              <option value="very_active">Very Active (Heavy training/work)</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary"
              style={{ flex: 1 }}
            >
              {saving ? 'Saving...' : 'Recalculate Goal'}
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
