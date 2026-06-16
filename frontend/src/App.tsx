import React, { useState, useEffect } from 'react';
import { Activity, Dumbbell } from 'lucide-react';
import { ProfileSettings, UserProfile } from './components/ProfileSettings';
import { CalorieTracker } from './components/CalorieTracker';
import { MapExplorer } from './components/MapExplorer';

function getTodayDateString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [caloriesEaten, setCaloriesEaten] = useState<number>(0);
  
  // Simulation latitude and longitude (Defaults to Midtown San Francisco)
  const [userLat, setUserLat] = useState<number>(37.7749);
  const [userLng, setUserLng] = useState<number>(-122.4194);

  const fetchProfile = async () => {
    try {
      const response = await fetch('/api/profile');
      if (response.ok) {
        const data = await response.json();
        setProfile(data);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleProfileUpdated = (updated: UserProfile) => {
    setProfile(updated);
  };

  const handleUserCoordsChange = (lat: number, lng: number) => {
    setUserLat(lat);
    setUserLng(lng);
  };

  return (
    <div className="app-container">
      {/* Sidebar Panel */}
      <aside className="sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <div style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))', padding: '0.6rem', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: '0 4px 12px var(--color-primary-glow)' }}>
            <Dumbbell size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, background: 'linear-gradient(to right, #ffffff, var(--text-secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              FitTrack
            </h1>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-secondary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginTop: '-2px' }}>
              Nutrition Planner
            </span>
          </div>
        </div>

        {/* User Profile Config */}
        <ProfileSettings
          profile={profile}
          onProfileUpdated={handleProfileUpdated}
        />

        {/* Calorie Progress & Food Logs */}
        <CalorieTracker
          profile={profile}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          caloriesEaten={caloriesEaten}
          setCaloriesEaten={setCaloriesEaten}
        />
      </aside>

      {/* Main Map & Places Suggestions Screen */}
      <main className="main-content">
        <MapExplorer
          userLat={userLat}
          userLng={userLng}
          setUserCoords={handleUserCoordsChange}
        />
      </main>
    </div>
  );
}
