import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Star, Zap, Shield, Info, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import AnimatedHeroTitle from "@/components/AnimatedHeroTitle";
import { PopupHero } from "@/components/popup/PopupHero";
import { RoutineTypesInfoDialog } from "@/components/RoutineTypesInfoDialog";
import MaintenanceAlert from "@/components/MaintenanceAlert";
import { useSupabase } from "@/contexts/SupabaseContext";
import { toast } from "@/components/ui/use-toast";
import useMaintenanceStatus from "@/hooks/useMaintenanceStatus";

const HomePage = () => {
  const navigate = useNavigate();
  const [popularProducts, setPopularProducts] = useState([]);
  const [homepageImages, setHomepageImages] = useState({
    banner: null,
    categories: [],
  });
  const [loading, setLoading] = useState(true);
  const [isRoutineInfoOpen, setIsRoutineInfoOpen] = useState(false);
  const [maintenanceBlocked, setMaintenanceBlocked] = useState(false);
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const maintenanceCheckedRef = useRef(false);
  const wasMaintenanceOnEntryRef = useRef(false);
  const { supabase } = useSupabase();

  // Maintenance status for each section
  const maintenanceProducts = useMaintenanceStatus('products');
  const maintenanceCategories = useMaintenanceStatus('categories');
  const maintenancePopularProducts = useMaintenanceStatus('popular_products');

  // Use products maintenance for full page blocking (general products)
  const maintenance = maintenanceProducts;

  // Helper function to check if URL is a video file
  const isVideoFile = (url) => {
    if (!url) return false;
    const videoExtensions = ['.webm', '.mp4', '.ogg', '.avi', '.mov'];
    return videoExtensions.some(ext => url.toLowerCase().includes(ext));
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!supabase) {
        console.warn('Supabase client not initialized - homepage will show without remote data');
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const [productsResponse, imagesResponse] = await Promise.all([
          supabase
            .from("products")
            .select("id, *")
            .eq("is_popular", true)
            .limit(10),
          supabase
            .from("homepage_images")
            .select("*")
            .eq("is_active", true)
            .order("display_order", { ascending: true }),
        ]);

        if (productsResponse.error) throw productsResponse.error;
        if (imagesResponse.error) throw imagesResponse.error;

        setPopularProducts(productsResponse.data || []);

        const banner = imagesResponse.data.find((img) => img.type === "banner");
        const categories = imagesResponse.data.filter(
          (img) => img.type === "category",
        );

        setHomepageImages({
          banner: banner || null,
          categories: categories || [],
        });
      } catch (error) {
        const isNetworkError = error?.message?.includes('Failed to fetch') ||
                               error?.message?.includes('NetworkError') ||
                               error?.message?.includes('offline');

        if (isNetworkError) {
          console.debug("Network error - unable to fetch homepage data, showing page with defaults");
          // Don't show error toast for network errors - just use defaults
        } else {
          console.error("Error fetching data:", error?.message || error);
          toast({
            title: "خطأ في تحميل البيانات",
            description: "لم نتمكن من تحميل البيانات. يرجى المحاولة مرة أخرى.",
            variant: "destructive",
          });
        }
        // Continue rendering page even if data fetch fails
        // popularProducts and homepageImages will remain as empty arrays
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [supabase]);

  // Check maintenance status on first load
  useEffect(() => {
    if (!maintenance.isLoading && !maintenanceCheckedRef.current) {
      maintenanceCheckedRef.current = true;
      if (maintenance.isUnderMaintenance) {
        wasMaintenanceOnEntryRef.current = true;
        setMaintenanceBlocked(true);
      }
    }
  }, [maintenance.isLoading, maintenance.isUnderMaintenance]);

  // Handle maintenance changes while user is browsing
  useEffect(() => {
    if (
      maintenanceCheckedRef.current &&
      !wasMaintenanceOnEntryRef.current &&
      maintenance.isUnderMaintenance &&
      !maintenance.isLoading
    ) {
      toast({
        title: 'قسم المنتجات تحت الصيانة',
        description: `السبب: ${maintenance.reason || 'صيانة مجدولة'}`,
        variant: 'destructive',
      });
      setTimeout(() => {
        navigate('/');
      }, 2000);
    }
  }, [maintenance.isUnderMaintenance, maintenance.isLoading, navigate, maintenance.reason]);

  // Handle maintenance ending while user is still on the page
  useEffect(() => {
    if (
      maintenanceCheckedRef.current &&
      wasMaintenanceOnEntryRef.current &&
      !maintenance.isUnderMaintenance &&
      !maintenance.isLoading &&
      maintenanceBlocked
    ) {
      toast({
        title: 'انتهت فترة الصيانة',
        description: 'سيتم تحديث الصفحة الآن',
      });
      setTimeout(() => {
        navigate('/');
      }, 1000);
    }
  }, [maintenance.isUnderMaintenance, maintenance.isLoading, maintenanceBlocked, navigate]);

  // Show maintenance block message if maintenance is active
  if (maintenanceBlocked || maintenance.isUnderMaintenance) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-rose-50 flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center"
          >
            <div className="mb-4">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🔧</span>
              </div>
            </div>
            <h2 className="text-2xl font-bold text-[#FF2F92] mb-2">
              المنتجات العامة تحت الصيانة
            </h2>
            {maintenance.reason && (
              <p className="text-[#5A3E55] mb-4 text-sm">
                السبب: {maintenance.reason}
              </p>
            )}
            {maintenance.formattedTime && (
              <div className="bg-orange-50 rounded-lg p-4 mb-6 border border-orange-200">
                <p className="text-[#5A3E55] font-semibold text-sm">
                  الوقت المتبقي: {maintenance.formattedTime}
                </p>
              </div>
            )}
            <p className="text-[#5A3E55]/70 text-sm mb-6">
              نعتذر عن الإزعاج. سيتم افتتاح القسم قريباً
            </p>
            <Button
              onClick={() => navigate('/')}
              className="w-full bg-gradient-to-r from-[#FF2F92] to-[#FF1493] text-white font-semibold rounded-lg flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              العودة للصفحة الرئيسية
            </Button>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <PopupHero />

      {maintenance.isUnderMaintenance && !maintenanceBlocked && (
        <div className="container mx-auto px-4 mt-4">
          <MaintenanceAlert
            isUnderMaintenance={maintenance.isUnderMaintenance}
            reason={maintenance.reason}
            formattedTime={maintenance.formattedTime}
            sectionName="المنتجات العامة"
          />
        </div>
      )}

      <section className="relative overflow-hidden py-20 lg:pb-20 pb-8 bg-white">
        <div className="absolute inset-0 bg-white" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="flex flex-col text-center lg:text-right"
            >
              <h2 className="text-xl text-[#1A1A1A] mb-1">مرحباً بكم في</h2>
              <div className="text-4xl lg:text-6xl font-bold mb-6">
                <AnimatedHeroTitle />
              </div>
              <div className="text-xl text-[#1A1A1A]" style={{ margin: "0 auto 32px 0" }}>
                <p>
                  <strong>
                    اكتشفي أحدث منتجات العناية والجمال من أشهر الماركات،
                    بجودة عالية وأسعار تنافسية في العراق.
                  </strong>
                </p>
              </div>
              <Link to="/products">
                <Button className="gradient-bg hover:opacity-90 text-white text-lg px-8 py-3 neon-glow" style={{ boxShadow: 'rgba(255, 47, 146, 0.4) 0px 0px 20px 0px' }}>
                  <div style={{ color: 'rgba(255, 255, 255, 1)' }}>
                    عرض المنتجات
                  </div>
                  <ArrowLeft className="mr-2 h-5 w-5" strokeWidth={2} style={{ color: 'rgba(255, 255, 255, 1)' }} />
                </Button>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative overflow-hidden flex justify-center items-center lg:order-last order-last mt-8 lg:mt-0"
            >
              {!loading && homepageImages.banner ? (
                isVideoFile(homepageImages.banner.image_url) ? (
                  <video
                    className="w-full max-w-[400px] lg:max-w-[800px] h-auto lg:h-[600px] object-contain rounded-2xl block"
                    autoPlay
                    muted
                    loop
                    playsInline
                    crossOrigin="anonymous"
                    onContextMenu={(e) => e.preventDefault()}
                    style={{
                      userSelect: 'none',
                      WebkitTouchCallout: 'none',
                    }}
                    preload="auto"
                  >
                    <source src={homepageImages.banner.image_url} type="video/webm" />
                    <source src={homepageImages.banner.image_url} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                ) : (
                  <img
                    className="w-full max-w-[400px] lg:max-w-[800px] h-auto lg:h-[600px] object-contain rounded-2xl block"
                    src={homepageImages.banner.image_url}
                    alt={homepageImages.banner.alt_text}
                    crossOrigin="anonymous"
                    onContextMenu={(e) => e.preventDefault()}
                    style={{ userSelect: 'none' }}
                  />
                )
              ) : null}
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16 -mt-8 lg:-mt-5">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-right mb-12"
          >
            <h2 className="text-3xl font-bold text-[#1A1A1A] mb-4">المجموعات</h2>
            <div className="h-1 w-full bg-gradient-to-l from-pink-400/50 via-rose-300/50 to-transparent"></div>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                id: "all-products",
                title: "عرض جميع المنتجات",
                link: "/products",
                icon: <Star className="h-6 w-6" strokeWidth={2} />,
              },
              {
                id: "discounted",
                title: "الخصومات",
                link: "/products?filter=discounted",
                icon: <Zap className="h-6 w-6" strokeWidth={2} />,
              },
              {
                id: "featured",
                title: "الكمية المحدودة",
                link: "/products?filter=featured",
                icon: <Shield className="h-6 w-6" strokeWidth={2} />,
              },
            ].map((collection, index) => {
              const categoryImage = homepageImages.categories[index];
              const isMaintenance = maintenanceCategories.isUnderMaintenance;

              return (
                <motion.div
                  key={collection.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="relative group overflow-hidden rounded-2xl hover-lift cursor-pointer"
                >
                  {!loading && categoryImage ? (
                    isVideoFile(categoryImage.image_url) ? (
                      <video
                        className="w-full h-64 object-cover"
                        autoPlay
                        muted
                        loop
                        playsInline
                        crossOrigin="anonymous"
                        onContextMenu={(e) => e.preventDefault()}
                        style={{
                          userSelect: 'none',
                          WebkitTouchCallout: 'none',
                        }}
                        preload="metadata"
                      >
                        <source src={categoryImage.image_url} type="video/webm" />
                        <source src={categoryImage.image_url} type="video/mp4" />
                        Your browser does not support the video tag.
                      </video>
                    ) : (
                      <img
                        className="w-full h-64 object-cover"
                        src={categoryImage.image_url}
                        alt={categoryImage.alt_text}
                        crossOrigin="anonymous"
                        style={{ userSelect: 'none' }}
                      />
                    )
                  ) : (
                    <div className="w-full h-64 bg-gray-200 animate-pulse" />
                  )}
                  <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/70 to-transparent">
                    <div className="flex items-center gap-2 mb-2 text-white">
                      {React.cloneElement(collection.icon, { strokeWidth: 2 })}
                      <h3 className="text-xl font-bold neon-pink-text">{collection.title}</h3>
                    </div>
                    <Button
                      onClick={() => {
                        if (isMaintenance) {
                          setMaintenanceModalOpen(true);
                          return;
                        }
                        navigate(collection.link);
                      }}
                      className="gradient-bg hover:opacity-90"
                      style={{ color: 'rgba(255, 255, 255, 1)' }}
                    >
                      <div style={{ color: 'rgba(255, 255, 255, 1)' }}>
                        عرض المجموعة
                      </div>
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4 space-y-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-3xl glass-effect p-8 lg:p-16 text-center"
          >
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: 'url(https://cdn.builder.io/api/v1/image/assets%2Fd48f0e73245d4d43a464beabc7f02d35%2F81fefc8251454eef884ad6c559d317ce)',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
                backgroundSize: 'cover',
              }}
            />
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0"
              animate={{
                x: ['-100%', '100%'],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
            <div className="relative z-10">
              <motion.h2
                className="text-3xl lg:text-5xl font-bold mb-6"
                style={{ color: 'rgba(255, 255, 255, 1)', textShadow: '1px 1px 3px rgba(255, 255, 255, 1)' }}
                initial={{ opacity: 0, y: -20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
              >
                ابحث عن المنتج الذي يناسبك
              </motion.h2>
              <motion.p
                className="text-xl mb-8"
                style={{ color: 'rgba(255, 255, 255, 1)', textShadow: '1px 1px 3px rgba(248, 248, 248, 1)' }}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                اكتشفي المنتجات المثالية لاحتياجاتك باستخدام أداة التوصيات الذكية
              </motion.p>
              <motion.div
                whileHover={{ scale: 1.08, y: -4 }}
                whileTap={{ scale: 0.95 }}
                className="inline-block"
              >
                <Button
                  onClick={() => navigate('/recommendations')}
                  className="text-lg px-8 py-3 relative overflow-hidden"
                  style={{
                    backgroundImage: 'linear-gradient(135deg, rgb(255, 47, 146) 0%, rgb(255, 107, 179) 100%)',
                    color: 'rgba(255, 255, 255, 1)',
                    textShadow: '1px 1px 3px rgba(255, 0, 0, 1)',
                  }}
                >
                  <motion.span
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0)', textShadow: '1px 1px 3px rgba(255, 255, 255, 1)' }}
                    animate={{
                      letterSpacing: ['0px', '2px', '0px'],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  >
                    البحث الذكي
                  </motion.span>
                </Button>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-[#1A1A1A] mb-4">
              المنتجات الشائعة
            </h2>
            <p className="text-[#1A1A1A]/60">أكثر المنتجات طلباً من عملائنا</p>
          </motion.div>

          {loading ? (
            <p className="text-center text-[#1A1A1A]/60">
              جاري تحميل المنتجات الشائعة...
            </p>
          ) : popularProducts.length > 0 ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                {popularProducts.slice(0, 5).map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    disabled={maintenancePopularProducts.isUnderMaintenance}
                  />
                ))}
              </div>

              {popularProducts.length > 5 && (
                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  {popularProducts.slice(5, 10).map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      index={index + 5}
                      disabled={maintenancePopularProducts.isUnderMaintenance}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-center text-[#1A1A1A]/60">
              لا توجد منتجات شائعة حالياً.
            </p>
          )}
        </div>
      </section>

      <Footer />

      <RoutineTypesInfoDialog
        isOpen={isRoutineInfoOpen}
        onOpenChange={setIsRoutineInfoOpen}
      />

      {/* Categories Maintenance Modal */}
      {maintenanceModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setMaintenanceModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl p-8 max-w-md mx-4"
          >
            <div className="text-center">
              <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-5xl">🔧</span>
              </div>
              <h2 className="text-2xl font-bold text-[#FF2F92] mb-4">
                الفئات تحت الصيانة
              </h2>
              {maintenanceCategories.reason && (
                <p className="text-[#5A3E55] mb-4">
                  السبب: {maintenanceCategories.reason}
                </p>
              )}
              {maintenanceCategories.formattedTime && (
                <div className="bg-orange-50 rounded-lg p-4 mb-6 border border-orange-200">
                  <p className="text-[#5A3E55] font-semibold">
                    الوقت المتبقي: {maintenanceCategories.formattedTime}
                  </p>
                </div>
              )}
              <p className="text-[#5A3E55]/70 text-sm mb-6">
                نعتذر عن الإزعاج. سيتم افتتاح الفئات قريباً
              </p>
              <Button
                onClick={() => setMaintenanceModalOpen(false)}
                className="w-full bg-gradient-to-r from-[#FF2F92] to-[#FF1493] text-white font-semibold rounded-lg"
              >
                حسناً
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default HomePage;
