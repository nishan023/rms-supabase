import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import OrderMenu from '../../components/admin/OrderMenu';
import { useCartStore } from '../../store/useCartStore';
import { createStaffOrder } from '../../api/orders';
import axios from 'axios';


const AdminCreateOrderView: React.FC = () => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const { table } = state || {};

    const cart = useCartStore(`table:${table?.tableCode}`);
    const { items: cartItems, clearCart } = cart;
    const [isPlacingOrder, setIsPlacingOrder] = useState(false);

    if (!table) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-gray-100">
                <p className="text-red-600 font-semibold">No table selected. Please go back and select a table.</p>
                <button onClick={() => navigate('/admin/orders')} className="mt-4 px-6 py-2 bg-orange-600 text-white rounded-lg shadow hover:bg-orange-700 transition-colors">
                    Go Back to Orders
                </button>
            </div>
        );
    }

    const handlePlaceOrder = async () => {
        if (cartItems.length === 0) {
            alert('Your cart is empty.');
            return;
        }
        setIsPlacingOrder(true);
        try {
            const orderPayload = {
                items: cartItems.map(item => ({ menuItemId: item.id, quantity: item.quantity })),
                customerType: table.tableCode === 'Walk-in' ? 'WALK_IN' : 'DINE_IN' as 'WALK_IN' | 'DINE_IN',
                tableCode: table.tableCode === 'Walk-in' ? undefined : table.tableCode,
            };
            await createStaffOrder(orderPayload);
            clearCart();
            navigate('/admin/orders');
        } catch (error: unknown) {
            console.error('Error placing order:', error);
            let message = 'Failed to place order.';
            if (axios.isAxiosError(error)) {
                message = error.response?.data?.message || error.message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            alert(message);
        } finally {
            setIsPlacingOrder(false);
        }
    };

    return (
        <div className="min-h-dvh bg-slate-50 text-slate-900">
            <header className="flex items-center gap-4 px-4 xl:px-6 py-5 border-b bg-white">
                <button onClick={() => navigate(-1)} aria-label="Go back"><ArrowLeft size={20} /></button>
                <h1 className="text-xl font-semibold">New order · {table.tableCode}</h1>
            </header>
            <OrderMenu cart={cart} placing={isPlacingOrder} onSubmit={handlePlaceOrder} />
        </div>
    );
};

export default AdminCreateOrderView;
