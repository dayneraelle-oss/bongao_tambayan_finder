import { Routes, Route } from 'react-router-dom';
import HomeScreen from '../screens/user/HomeScreen.jsx';
import SearchScreen from '../screens/user/SearchScreen.jsx';
import BusinessDetailsScreen from '../screens/user/BusinessDetailsScreen.jsx';
import FavoritesScreen from '../screens/user/FavoritesScreen.jsx';
import ReviewScreen from '../screens/user/ReviewScreen.jsx';
import ProfileScreen from '../screens/user/ProfileScreen.jsx';
import MapScreen from '../screens/user/MapScreen.jsx';

export default function UserNavigator() {
  return (
    <Routes>
      <Route path="/" element={<HomeScreen />} />
      <Route path="/search" element={<SearchScreen />} />
      <Route path="/map" element={<MapScreen />} />
      <Route path="/business/:id" element={<BusinessDetailsScreen />} />
      <Route path="/business/:id/review" element={<ReviewScreen />} />
      <Route path="/favorites" element={<FavoritesScreen />} />
      <Route path="/profile" element={<ProfileScreen />} />
    </Routes>
  );
}
