
import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  MoveLeft,
  User,
  Check,
  X,
  SquarePen,
} from 'lucide-react';
import OrderMenu from './OrderMenu';
import { useCartStore } from '../../store/useCartStore';
import { useOrderStore } from '../../store/useOrderStore';
import { useCreditStore } from '../../store/useCreditStore';
import { CheckCircle } from 'lucide-react';
import type { Customer } from '../../types/Customer';

export const WalkInOrder: React.FC = () => {
  const navigate = useNavigate();

  const { currentOrder, updateOrder, addOrder, fetchOrders, orders, initializeRealtime } = useOrderStore();

  const location = useLocation();
  const cart = useCartStore(`walk-in:${location.key}`);
  const { items: cartItems, getTotalAmount, clearCart } = cart;
  const originalCustomerNameRef = useRef(currentOrder?.customerName || '');
  const [customerName, setCustomerName] = useState(currentOrder?.customerName || '');
  const [mobileNumber, setMobileNumber] = useState(currentOrder?.customerPhone || '');
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  const { customers, fetchCustomers: fetchCreditCustomers } = useCreditStore();
  const [foundCustomer, setFoundCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    fetchOrders();
    fetchCreditCustomers();
    const cleanup = initializeRealtime();
    return () => cleanup && cleanup();
  }, [fetchOrders, initializeRealtime, fetchCreditCustomers]);

  // Lookup customer by phone
  useEffect(() => {
    if (isEditingCustomer && mobileNumber.length >= 7) {
      const matched = customers.find((c: Customer) =>
        c.phone === mobileNumber ||
        c.phone.replace(/\D/g, '') === mobileNumber.replace(/\D/g, '')
      );
      setFoundCustomer(matched || null);
    } else {
      setFoundCustomer(null);
    }
  }, [mobileNumber, customers, isEditingCustomer]);

  // Update customer name if changed outside
  useEffect(() => {
    if (
      typeof currentOrder?.customerName === 'string' &&
      currentOrder.customerName !== '' &&
      currentOrder.customerName !== originalCustomerNameRef.current
    ) {
      originalCustomerNameRef.current = currentOrder.customerName;
      setCustomerName(currentOrder.customerName);
      setMobileNumber(currentOrder.customerPhone || '');
    }
  }, [currentOrder?.customerName, currentOrder?.customerPhone]);

  // Sync customer from URL query
  const [searchParams] = useSearchParams();
  const customerFromQuery = searchParams.get('customer');
  useEffect(() => {
    if (!customerFromQuery) return;

    setCustomerName(customerFromQuery);
    originalCustomerNameRef.current = customerFromQuery;

    if (currentOrder) {
      updateOrder(currentOrder.id, { customerName: customerFromQuery });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerFromQuery, currentOrder]);

  const handleSaveCustomerName = () => {
    if (foundCustomer) {
      setCustomerName(foundCustomer.name);
      setMobileNumber(foundCustomer.phone);
    }
    setIsEditingCustomer(false);
    setFoundCustomer(null);
  };

  /**
   * Place the order using the cart items, customer, etc.
   * FIX: include price and name for each item in the order, as some backends require these for display and receipt.
   */
  const handlePlaceOrder = async () => {
    setOrderError(null);
    setOrderSuccess(null);

    if (placingOrder) return; // Prevent double click
    if (!cartItems.length) {
      setOrderError('Cart is empty!');
      return;
    }
    setPlacingOrder(true);
    try {
      // Prepare order structure; fix: include price & name in each item
      const newOrder = {
        customerType: "WALK_IN" as const,
        customerName: customerName.trim() || "Walk-in Customer",
        mobileNumber: mobileNumber.trim() || undefined,
        items: cartItems.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
        total: getTotalAmount(),
      };
      await addOrder(newOrder);
      setOrderSuccess("Order placed successfully!");
      clearCart();
      setTimeout(() => navigate("/admin/orders"), 1200);
    } catch (error) {
      setOrderError(error instanceof Error ? error.message : "Failed to place order.");
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="px-4 xl:px-6 py-4 flex flex-wrap gap-2 items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Walk-in order</h1>
            <div className="flex items-center gap-2 mt-1 text-sm">
              <User className="w-4 h-4 text-gray-400" />
              {!isEditingCustomer ? (
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-orange-600">
                    {customerName || 'Walk-in Customer'}
                    {mobileNumber && <span className="text-gray-400 font-normal ml-1">({mobileNumber})</span>}
                  </span>
                  <button aria-label="Edit customer" onClick={() => setIsEditingCustomer(true)} className="text-brand hover:underline">
                    <SquarePen size={16} />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 relative">
                  <input
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="border-2 border-orange-300 rounded-md px-2 py-1 text-sm focus:border-orange-500 outline-none w-40"
                    placeholder="Mobile Number"
                    autoFocus
                  />
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="border-2 border-gray-200 rounded-md px-2 py-1 text-sm focus:border-orange-500 outline-none w-40"
                    placeholder="Customer Name"
                  />
                  {foundCustomer && (
                    <div className="absolute top-full left-0 mt-1 p-2 bg-white border-2 border-green-500 rounded-lg shadow-lg z-50 min-w-[200px]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <div>
                            <p className="font-bold text-[10px] text-green-600 uppercase">Existing Customer</p>
                            <p className="text-sm font-semibold text-gray-900">{foundCustomer.name}</p>
                          </div>
                        </div>
                        <button
                          onClick={handleSaveCustomerName}
                          className="text-xs bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                        >
                          Use This
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <button onClick={handleSaveCustomerName} className="text-green-600 hover:bg-green-50 p-1 rounded-md">
                      <Check size={16} />
                    </button>
                    <button
                      onClick={() => {
                        setCustomerName(originalCustomerNameRef.current);
                        setMobileNumber(currentOrder?.customerPhone || '');
                        setIsEditingCustomer(false);
                        setFoundCustomer(null);
                      }}
                      className="text-red-500 hover:bg-red-50 p-1 rounded-md"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-600"
          >
            <MoveLeft size={16} />
            Back
          </button>
        </div>
      </header>

      <OrderMenu cart={cart} placing={placingOrder} onSubmit={handlePlaceOrder} message={
        <div role="status" className="text-sm mb-2">
          {orderError && <span className="text-red-700">{orderError}</span>}
          {orderSuccess && <span className="text-green-700">{orderSuccess}</span>}
        </div>
      }>
            <div className="mt-8">
              <h2 className="text-lg font-semibold mb-3">Recent Walk-in Orders</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {orders
                  .filter(o => (o.table?.tableType === 'WALK_IN' || o.tableNumber?.startsWith('WALKIN')) && ['pending', 'preparing', 'served'].includes(o.status))
                  .length === 0 ? (
                  <p className="text-gray-400 col-span-full py-4 text-center bg-white rounded-xl border border-dashed">No active walk-in orders</p>
                ) : (
                  orders
                    .filter(o => (o.table?.tableType === 'WALK_IN' || o.tableNumber?.startsWith('WALKIN')) && ['pending', 'preparing', 'served'].includes(o.status))
                    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
                    .map((order) => (
                      <div key={order.id} className="bg-white p-4 rounded-xl shadow-sm border hover:shadow-md transition cursor-pointer" onClick={() => navigate('/admin/orders')}>
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-bold text-gray-800">{order.customerName || 'Walk-in'}</p>
                            <p className="text-xs text-gray-500">{new Date(order.createdAt || '').toLocaleTimeString()}</p>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${order.status === 'pending' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                            {order.status}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-gray-600">{order.items.length} items</span>
                          <span className="font-bold text-orange-600">Rs. {order.totalAmount}</span>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
      </OrderMenu>
    </div>
  );
};

export default WalkInOrder;
