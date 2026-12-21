import React from 'react';
import { GroupProvider } from '@/store/GroupContext';
import './app.css';
import './styles/classic-mac.css';

const App: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <GroupProvider>{children}</GroupProvider>;
};

export default App;
