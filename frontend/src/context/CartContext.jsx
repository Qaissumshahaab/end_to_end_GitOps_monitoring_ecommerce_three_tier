import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

export const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Normalize cart items from various API response shapes
  const normalizeCart = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.items)) return data.items;
    if (data.cart && Array.isArray(data.cart.items)) return data.cart.items;
    if (data.cart && Array.isArray(data.cart)) return data.cart;
    return [];
  };

  const getCart = async () => {
    if (!user) {
      setCartItems([]);
      return;
    }
    setLoading(true);
    try {
      const data = await api.get('/cart');
      const items = normalizeCart(data);
      setCartItems(items);
    } catch (error) {
      console.error('Error fetching cart:', error);
      // Don't show toast on 404 or initial empty cart
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch cart when user logs in or changes
  useEffect(() => {
    if (user) {
      getCart();
    } else {
      setCartItems([]);
    }
  }, [user]);

  const addToCart = async (productId, quantity = 1) => {
    if (!user) {
      toast.error('Please login to add items to your cart');
      return false;
    }
    setLoading(true);
    try {
      const data = await api.post('/cart', { productId, quantity });
      toast.success('Item added to cart!');
      await getCart();
      return data;
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast.error(error.message || 'Failed to add item to cart');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    if (quantity <= 0) {
      return removeFromCart(itemId);
    }
    try {
      await api.put(`/cart/${itemId}`, { quantity });
      // Optimistically or refetch
      setCartItems((prevItems) =>
        prevItems.map((item) =>
          item._id === itemId || item.id === itemId || (item.product && (item.product._id === itemId || item.product.id === itemId))
            ? { ...item, quantity }
            : item
        )
      );
      await getCart();
    } catch (error) {
      console.error('Error updating quantity:', error);
      toast.error(error.message || 'Failed to update quantity');
      getCart(); // rollback
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      await api.delete(`/cart/${itemId}`);
      setCartItems((prevItems) =>
        prevItems.filter(
          (item) =>
            item._id !== itemId &&
            item.id !== itemId &&
            item.product?._id !== itemId &&
            item.product?.id !== itemId
        )
      );
      toast.success('Item removed from cart');
      await getCart();
    } catch (error) {
      console.error('Error removing item from cart:', error);
      toast.error(error.message || 'Failed to remove item');
      getCart();
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart');
      setCartItems([]);
    } catch (error) {
      console.error('Error clearing cart:', error);
      setCartItems([]);
    }
  };

  // Computed values
  const cartCount = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + (Number(item.quantity) || 1), 0);
  }, [cartItems]);

  const cartTotal = useMemo(() => {
    return cartItems.reduce((acc, item) => {
      const price =
        item.product && typeof item.product.price === 'number'
          ? item.product.price
          : typeof item.price === 'number'
          ? item.price
          : 0;
      const qty = Number(item.quantity) || 1;
      return acc + price * qty;
    }, 0);
  }, [cartItems]);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        loading,
        cartCount,
        cartTotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        getCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export default CartContext;
