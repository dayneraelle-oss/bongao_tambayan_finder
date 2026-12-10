import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { UserProvider } from './context/UserContext.jsx';
import AppNavigator from './navigation/AppNavigator.jsx';

export default function App() {
  return (
    <BrowserRouter basename="/app">
      <AuthProvider>
        <UserProvider>
          <AppNavigator />
        </UserProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
