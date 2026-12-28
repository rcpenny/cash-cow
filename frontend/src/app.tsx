import React from 'react';
import { GroupProvider } from '@/store/GroupContext';
import './app.css';
import './styles/bento-oak.css';

const App: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <GroupProvider>{children}</GroupProvider>;
};

export default App;
