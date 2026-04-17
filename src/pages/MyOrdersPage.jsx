import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  Clock,
  User,
  DollarSign,
  Phone,
  MapPin,
  ShoppingBag,
  AlertCircle,
  Loader,
  CheckCircle,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import OrderStatusStepper from '@/components/orders/OrderStatusStepper';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/components/ui/use-toast';
import {
  formatPrice,
  checkCancellationEligibility,
  cancelOrder,
} from '@/lib/orderTrackingService';
import { getOrderStatusLabel, getOrderStatusColors } from '@/lib/orderStatusConstants';
import { useUserOrders } from '@/hooks/useUserOrders';

const MyOrdersPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { orders, isLoading, error, refetch } = useUserOrders();
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [cancellationNotes, setCancellationNotes] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!user) {
      navigate('/track-order');
      return;
    }
  }, [user, navigate]);

  // Show error toast if there's an error
  useEffect(() => {
    if (error) {
      toast({
        title: 'خطأ',
        description: error,
        variant: 'destructive',
      });
    }
  }, [error]);

  const handleViewDetails = (order) => {
    setSelectedOrder(order);
    setShowDetails(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseDetails = () => {
    setShowDetails(false);
    setSelectedOrder(null);
  };

  const handleExpandOrder = (orderId) => {
    setExpandedOrderId(expandedOrderId === orderId ? null : orderId);
  };

  const handleOpenCancelModal = (order) => {
    setCancellingOrderId(order.id);
    setSelectedOrder(order);
    setShowCancelModal(true);
  };

  const handleCloseCancelModal = () => {
    setShowCancelModal(false);
    setCancellingOrderId(null);
    setCancellationNotes('');
    setSelectedOrder(null);
  };

  const handleConfirmCancel = async () => {
    if (!selectedOrder) return;

    setIsCancelling(true);
    try {
      const result = await cancelOrder({
        orderId: selectedOrder.id,
        cancellationReason: cancellationNotes || 'Cancelled by customer',
      });

      if (result.success) {
        toast({
          title: 'تم الإلغاء بنجاح',
          description: result.message || 'تم إلغاء طلبك بنجاح',
          variant: 'default',
        });
        handleCloseCancelModal();
        // Refresh orders list
        refetch();
      } else {
        toast({
          title: 'فشل الإلغاء',
          description: result.message || 'فشل في إلغاء الطلب',
          variant: 'destructive',
        });
      }
    } catch (err) {
      console.error('Cancellation error:', err);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء محاولة إلغاء الطلب',
        variant: 'destructive',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  if (!user) {
    return null; // Will redirect in useEffect
  }

  // Filter orders: only show orders with both order_code and customer_phone
  const validOrders = orders.filter(order =>
    order.order_code &&
    order.order_code.trim() !== '' &&
    order.customer_phone &&
    order.customer_phone.trim() !== ''
  );

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header />

      <main className="flex-1 py-12 px-4 md:px-8">
        <div className="max-w-6xl mx-auto">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-3">
              طلباتي
            </h1>
            <p className="text-lg text-gray-600">
              تابع حالة جميع طلباتك وتفاصيلها الكاملة
            </p>
          </motion.div>

          {/* Loading State */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-center items-center py-20"
            >
              <div className="text-center">
                <Loader className="w-12 h-12 animate-spin text-pink-500 mx-auto mb-4" />
                <p className="text-gray-600 font-medium">جاري تحميل طلباتك...</p>
              </div>
            </motion.div>
          )}

          {/* Alert Banner */}
          {!isLoading && validOrders.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl p-6"
            >
              <div className="flex gap-4">
                <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-lg font-bold text-green-900 mb-2">
                    شكراً لك على طلبك! ✨
                  </h3>
                  <p className="text-green-800 mb-2">
                    تم استقبال طلبك بنجاح. يمكنك متابعة حالة طلبك أدناه.
                  </p>
                  <p className="text-sm text-green-700">
                    ملاحظة: يمكنك إلغاء طلبك خلال 6 ساعات من إنشاؤه بالضغط على زر <span className="font-bold">إلغاء الطلب</span> أدناه
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Orders List */}
          {!isLoading && validOrders.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {validOrders.map((order) => (
                <motion.div
                  key={order.id}
                  layout
                  className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow"
                >
                  {/* Order Header - Always Visible */}
                  <button
                    onClick={() => handleExpandOrder(order.id)}
                    className="w-full text-left p-6 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-4 mb-2">
                          <div className="bg-pink-100 p-2 rounded-lg">
                            <Package className="w-5 h-5 text-pink-600" />
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              الطلب: {order.order_code}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {new Date(order.created_at).toLocaleDateString(
                                'ar-IQ',
                                {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                }
                              )}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        {/* Status Badge */}
                        <div className="text-right">
                          <p className="text-xs text-gray-600 mb-1">الحالة</p>
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                              getOrderStatusColors(order.order_status).badgeColor
                            }`}
                          >
                            {getOrderStatusLabel(order.order_status)}
                          </span>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <p className="text-xs text-gray-600 mb-1">الإجمالي</p>
                          <p className="text-lg font-bold text-gray-900">
                            {formatPrice(order.total_amount)}
                          </p>
                        </div>

                        {/* Expand Icon */}
                        <div className="text-gray-400">
                          {expandedOrderId === order.id ? (
                            <span className="text-xl">−</span>
                          ) : (
                            <span className="text-xl">+</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Expanded Order Details */}
                  <AnimatePresence>
                    {expandedOrderId === order.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="border-t border-gray-200 px-6 py-6 bg-gray-50"
                      >
                        {/* Status Timeline */}
                        <div className="mb-8">
                          <h4 className="text-lg font-bold text-gray-900 mb-4">
                            حالة الطلب
                          </h4>
                          <OrderStatusStepper
                            currentStatus={order.order_status}
                            showDescription={false}
                          />
                        </div>

                        {/* Order Items */}
                        {order.order_items && order.order_items.length > 0 && (
                          <div className="mb-8">
                            <h4 className="text-lg font-bold text-gray-900 mb-4">
                              المنتجات ({order.order_items.length})
                            </h4>
                            <div className="space-y-3">
                              {order.order_items.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200"
                                >
                                  <div>
                                    <p className="font-semibold text-gray-900">
                                      {item.product_name}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                      الكمية: {item.quantity}
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <p className="font-semibold text-gray-900">
                                      {formatPrice(
                                        (item.discounted_price || item.price) *
                                          item.quantity
                                      )}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Customer Info */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                          <div className="space-y-3">
                            <h4 className="font-bold text-gray-900 mb-4">
                              بيانات العميل
                            </h4>
                            <div className="flex items-start gap-3">
                              <User className="w-5 h-5 text-pink-600 flex-shrink-0 mt-1" />
                              <div>
                                <p className="text-sm text-gray-600">الاسم</p>
                                <p className="font-semibold text-gray-900">
                                  {order.customer_name}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3">
                              <Phone className="w-5 h-5 text-pink-600 flex-shrink-0 mt-1" />
                              <div>
                                <p className="text-sm text-gray-600">الهاتف</p>
                                <p className="font-semibold text-gray-900">
                                  {order.customer_phone}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3">
                              <MapPin className="w-5 h-5 text-pink-600 flex-shrink-0 mt-1" />
                              <div>
                                <p className="text-sm text-gray-600">العنوان</p>
                                <p className="font-semibold text-gray-900">
                                  {order.customer_address}
                                </p>
                                {order.customer_city && (
                                  <p className="text-sm text-gray-600">
                                    {order.customer_city}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <h4 className="font-bold text-gray-900 mb-4">
                              معلومات الطلب
                            </h4>
                            <div className="flex items-start gap-3">
                              <ShoppingBag className="w-5 h-5 text-pink-600 flex-shrink-0 mt-1" />
                              <div>
                                <p className="text-sm text-gray-600">المتجر</p>
                                <p className="font-semibold text-gray-900">
                                  {order.main_store_name}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3">
                              <Clock className="w-5 h-5 text-pink-600 flex-shrink-0 mt-1" />
                              <div>
                                <p className="text-sm text-gray-600">تاريخ الطلب</p>
                                <p className="font-semibold text-gray-900">
                                  {new Date(order.created_at).toLocaleDateString(
                                    'ar-IQ'
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3">
                              <DollarSign className="w-5 h-5 text-pink-600 flex-shrink-0 mt-1" />
                              <div>
                                <p className="text-sm text-gray-600">الإجمالي</p>
                                <p className="font-semibold text-gray-900">
                                  {formatPrice(order.total_amount)}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Customer Notes */}
                        {order.customer_notes && (
                          <div className="mb-6 p-4 bg-white rounded-lg border border-gray-200">
                            <p className="text-sm text-gray-600 mb-2">
                              ملاحظاتك
                            </p>
                            <p className="text-gray-900">{order.customer_notes}</p>
                          </div>
                        )}

                        {/* Cancel Order Button - Only if eligible */}
                        {order.order_status === 'pending' &&
                          checkCancellationEligibility(order.created_at).canCancel && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="bg-red-50 border-2 border-red-300 rounded-lg p-4 mb-4"
                            >
                              <p className="text-sm text-red-700 mb-3">
                                هذا الطلب <span className="font-bold">قابل للإلغاء</span> خلال 6 ساعات من إنشاؤه. اضغط على الزر أدناه للمتابعة.
                              </p>
                              <Button
                                onClick={() => handleOpenCancelModal(order)}
                                className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 rounded-lg transition-all flex items-center justify-center gap-2"
                              >
                                <Trash2 className="w-4 h-4" />
                                إلغاء الطلب
                              </Button>
                            </motion.div>
                          )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Empty State - No orders at all */}
          {!isLoading && orders.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <Package className="w-24 h-24 mx-auto mb-6 text-gray-300" />
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                لا توجد طلبات
              </h2>
              <p className="text-gray-600 mb-8">
                لم تقم بأي طلبات حتى الآن. ابدأ التسوق الآن!
              </p>
              <Button
                onClick={() => navigate('/products')}
                className="bg-pink-500 hover:bg-pink-600 text-white font-semibold py-3 px-8 rounded-lg transition-all"
              >
                تصفح المنتجات
              </Button>
            </motion.div>
          )}

          {/* Warning State - Orders exist but are incomplete */}
          {!isLoading && orders.length > 0 && validOrders.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <AlertCircle className="w-24 h-24 mx-auto mb-6 text-yellow-400" />
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                الطلبات غير مكتملة
              </h2>
              <p className="text-gray-600 mb-8">
                جميع طلباتك تحتاج إلى بيانات مفقودة (كود الطلب أو رقم الموبايل).
                <br />
                يرجى التواصل مع فريق الدعم لإكمال بيانات طلباتك.
              </p>
              <Button
                onClick={() => navigate('/')}
                className="bg-pink-500 hover:bg-pink-600 text-white font-semibold py-3 px-8 rounded-lg transition-all"
              >
                العودة للصفحة الرئيسية
              </Button>
            </motion.div>
          )}

          {/* Cancel Order Modal */}
          <AnimatePresence>
            {showCancelModal && selectedOrder && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="bg-white rounded-xl shadow-2xl max-w-md w-full p-8"
                >
                  <div className="text-center mb-6">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Trash2 className="w-8 h-8 text-red-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900">
                      إلغاء الطلب
                    </h3>
                  </div>

                  <p className="text-gray-700 text-center mb-4">
                    هل أنت متأكد من رغبتك في إلغاء الطلب{' '}
                    <strong>{selectedOrder.order_code}</strong>؟
                  </p>

                  <p className="text-sm text-gray-600 text-center mb-6">
                    سيتم معالجة استرجاع المبلغ خلال 3-5 أيام عمل
                  </p>

                  <textarea
                    value={cancellationNotes}
                    onChange={(e) => setCancellationNotes(e.target.value)}
                    placeholder="(اختياري) شارك السبب معنا..."
                    className="w-full border-2 border-gray-300 rounded-lg p-3 mb-6 focus:outline-none focus:border-red-500 text-right resize-none"
                    rows="3"
                  />

                  <div className="flex gap-3">
                    <Button
                      onClick={handleCloseCancelModal}
                      disabled={isCancelling}
                      className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold py-2 rounded-lg transition-all"
                    >
                      الرجوع
                    </Button>
                    <Button
                      onClick={handleConfirmCancel}
                      disabled={isCancelling}
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 rounded-lg transition-all flex items-center justify-center gap-2"
                    >
                      {isCancelling ? (
                        <>
                          <Loader className="w-4 h-4 animate-spin" />
                          جاري الإلغاء...
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-4 h-4" />
                          تأكيد الإلغاء
                        </>
                      )}
                    </Button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Detailed Order Modal */}
          <AnimatePresence>
            {showDetails && selectedOrder && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                >
                  <div className="sticky top-0 bg-gradient-to-r from-pink-50 to-rose-50 border-b border-pink-200 p-6 flex justify-between items-center">
                    <h3 className="text-2xl font-bold text-gray-900">
                      تفاصيل الطلب: {selectedOrder.order_code}
                    </h3>
                    <button
                      onClick={handleCloseDetails}
                      className="text-gray-500 hover:text-gray-700 text-2xl"
                    >
                      ×
                    </button>
                  </div>

                  <div className="p-6 space-y-8">
                    {/* Status Timeline */}
                    <div>
                      <h4 className="text-lg font-bold text-gray-900 mb-4">
                        حالة الطلب
                      </h4>
                      <OrderStatusStepper
                        currentStatus={selectedOrder.order_status}
                        showDescription={true}
                      />
                    </div>

                    {/* Order Items */}
                    {selectedOrder.order_items &&
                      selectedOrder.order_items.length > 0 && (
                        <div>
                          <h4 className="text-lg font-bold text-gray-900 mb-4">
                            المنتجات
                          </h4>
                          <div className="space-y-3">
                            {selectedOrder.order_items.map((item) => (
                              <div
                                key={item.id}
                                className="flex justify-between items-center p-4 bg-gray-50 rounded-lg"
                              >
                                <div>
                                  <p className="font-semibold text-gray-900">
                                    {item.product_name}
                                  </p>
                                  <p className="text-sm text-gray-600">
                                    الكمية: {item.quantity}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="font-semibold text-gray-900">
                                    {formatPrice(
                                      (item.discounted_price || item.price) *
                                        item.quantity
                                    )}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Summary */}
                    <div className="bg-gradient-to-r from-pink-50 to-rose-50 border-2 border-pink-200 rounded-lg p-6">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-700">الإجمالي الفرعي:</span>
                          <span className="font-semibold text-gray-900">
                            {formatPrice(selectedOrder.subtotal)}
                          </span>
                        </div>
                        {selectedOrder.discounted_price > 0 && (
                          <div className="flex justify-between text-green-600">
                            <span>الخصم:</span>
                            <span className="font-semibold">
                              -{formatPrice(selectedOrder.discounted_price)}
                            </span>
                          </div>
                        )}
                        <div className="border-t border-pink-200 pt-2 flex justify-between text-lg">
                          <span className="font-bold text-gray-900">الإجمالي:</span>
                          <span className="font-bold text-pink-600">
                            {formatPrice(selectedOrder.total_amount)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Close Button */}
                    <Button
                      onClick={handleCloseDetails}
                      className="w-full bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold py-3 rounded-lg transition-all"
                    >
                      إغلاق
                    </Button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default MyOrdersPage;
