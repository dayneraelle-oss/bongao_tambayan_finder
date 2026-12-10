import { Routes, Route, Navigate } from 'react-router-dom';
import LoginScreen from '../screens/auth/LoginScreen.jsx';
import RegisterScreen from '../screens/auth/RegisterScreen.jsx';
import RoleSelectionScreen from '../screens/auth/RoleSelectionScreen.jsx';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen.jsx';
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen.jsx';
import VerifyEmailScreen from '../screens/auth/VerifyEmailScreen.jsx';

export default function AuthNavigator() {
  return (
    <Routes>
      <Route path="login" element={<LoginScreen />} />
      <Route path="register" element={<RegisterScreen />} />
      <Route path="role" element={<RoleSelectionScreen />} />
      <Route path="verify" element={<VerifyEmailScreen />} />
      <Route path="forgot" element={<ForgotPasswordScreen />} />
      <Route path="reset" element={<ResetPasswordScreen />} />
      <Route path="*" element={<Navigate to="login" replace />} />
    </Routes>
  );
}
