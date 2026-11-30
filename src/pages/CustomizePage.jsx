import { useLocation, Navigate } from 'react-router-dom';
import CashierPage from './CashierPage';

export default function CustomizePage() {
  const { state } = useLocation();

  if (!state) {
    return <Navigate to="/cashier" replace />;
  }

  return <CashierPage initialCustomizing={state} />;
}
