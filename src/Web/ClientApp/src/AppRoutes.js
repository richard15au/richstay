import { BrowseStaysPage } from './pages/BrowseStaysPage';
import { HostDashboardPage } from './pages/HostDashboardPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { PropertyDetailsPage } from './pages/PropertyDetailsPage';

const AppRoutes = [
  {
    index: true,
    element: <BrowseStaysPage />
  },
  {
    path: '/stays/:id',
    element: <PropertyDetailsPage />
  },
  {
    path: '/my-bookings',
    element: <MyBookingsPage />
  },
  {
    path: '/host',
    element: <HostDashboardPage />
  }
];

export default AppRoutes;
