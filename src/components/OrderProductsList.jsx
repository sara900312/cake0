import React from 'react';
import { motion } from 'framer-motion';
import { Package } from 'lucide-react';
import { formatPrice } from '@/lib/orderTrackingService';

export const OrderProductsList = ({ items = [], subtotal, deliveryCost, total, compact = false }) => {
  // Ensure items is an array
  const itemsList = Array.isArray(items) ? items : [];

  if (!itemsList || itemsList.length === 0) {
    return compact ? null : (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center py-8"
      >
        <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
        <p className="text-gray-500 text-lg">لا توجد منتجات لعرضها</p>
      </motion.div>
    );
  }

  if (compact) {
    return (
      <div className="space-y-2">
        {itemsList.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-3 text-sm bg-white/50 px-3 py-2 rounded-lg"
          >
            {item.main_image_url && (
              <img
                src={item.main_image_url}
                alt={item.product_name}
                className="w-12 h-12 object-cover rounded flex-shrink-0"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">
                {item.product_name}
              </p>
            </div>
            <div className="flex items-center gap-4 text-right flex-shrink-0">
              <span className="text-gray-700 font-semibold">
                ×{item.quantity}
              </span>
              <span className="text-pink-600 font-bold min-w-24 text-right">
                {formatPrice((item.discounted_price || item.price) * item.quantity)}
              </span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 mb-6">
        <Package className="w-6 h-6 text-pink-600" />
        <h3 className="text-2xl font-bold text-gray-900">
          المنتجات المطلوبة
        </h3>
        <span className="ml-auto bg-pink-100 text-pink-700 px-3 py-1 rounded-full text-sm font-semibold">
          {itemsList.length} منتج
        </span>
      </div>

      <div className="space-y-3">
        {itemsList.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="border-2 border-gray-200 rounded-lg p-4 hover:border-pink-300 hover:shadow-lg transition-all duration-300"
          >
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              {/* Product Image */}
              {item.main_image_url && (
                <div className="flex-shrink-0">
                  <img
                    src={item.main_image_url}
                    alt={item.product_name}
                    className="w-24 h-24 md:w-28 md:h-28 object-cover rounded-lg border-2 border-gray-200"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
              )}

              {/* Product Info */}
              <div className="flex-1">
                <div className="flex items-start gap-3">
                  <div className="bg-pink-100 text-pink-600 rounded-full w-8 h-8 flex items-center justify-center font-bold text-sm flex-shrink-0">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-lg font-bold text-gray-900 mb-1">
                      {item.product_name}
                    </p>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">الكمية:</span>
                        <span className="font-semibold text-gray-900 bg-gray-100 px-2 py-1 rounded">
                          ×{item.quantity}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Price Section */}
              <div className="md:text-left bg-pink-50 rounded-lg p-4 md:p-3 md:bg-transparent">
                <div className="text-sm text-gray-600 mb-1">السعر الإجمالي</div>
                <div className="text-2xl md:text-xl font-bold text-pink-600">
                  {formatPrice(
                    (item.discounted_price || item.price) * item.quantity
                  )}
                </div>
                {item.discounted_price && item.discounted_price < item.price && (
                  <div className="text-xs text-gray-600 mt-1">
                    <span className="line-through">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Summary Section */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mt-6 bg-gradient-to-r from-pink-50 to-rose-50 border-2 border-pink-200 rounded-lg p-6"
      >
        <div className="space-y-3">
          {subtotal && (
            <div className="flex justify-between items-center">
              <span className="text-gray-700 font-medium">المجموع الجزئي:</span>
              <span className="text-gray-900 font-semibold">
                {formatPrice(subtotal)}
              </span>
            </div>
          )}
          {deliveryCost && deliveryCost > 0 && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-700 font-medium">تكلفة التوصيل:</span>
              <span className="text-gray-900 font-semibold">
                {formatPrice(deliveryCost)}
              </span>
            </div>
          )}
          {total && (
            <div className="border-t-2 border-pink-200 pt-3 flex justify-between items-center">
              <span className="text-lg font-bold text-gray-900">الإجمالي:</span>
              <span className="text-2xl font-bold text-pink-600">
                {formatPrice(total)}
              </span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default OrderProductsList;
