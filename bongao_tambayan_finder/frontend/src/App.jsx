import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { UserProvider } from './context/UserContext.jsx';
import AppNavigator from './navigation/AppNavigator.jsx';
import { getAppBase } from './utils/appBase.js';

export default function App() {
  const basename = getAppBase();
  return (
    <BrowserRouter basename={basename || undefined}>
      <AuthProvider>
        <UserProvider>
          <AppNavigator />
        </UserProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
