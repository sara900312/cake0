import React, { useState, useEffect, useTransition, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronDown, Filter, X, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import TypeFilterDrawer from '@/components/TypeFilterDrawer';
import TypeFilterPopover from '@/components/TypeFilterPopover';
import MaintenanceAlert from '@/components/MaintenanceAlert';
import { categoriesData } from '@/data/products';
import { useSupabase } from '@/contexts/SupabaseContext';
import { toast } from "@/components/ui/use-toast";
import { fetchSubcategoriesByCategory, filterProductsBySubcategories, parseSubcategoryParam, createSubcategoryParam, fetchSubcategoryIdsBySlugs } from '@/lib/subcategoryService';
import { bilingualSearchFilter, enrichProductsWithSearchAliases } from '@/lib/bilingualSearchUtils';
import useMaintenanceStatus from '@/hooks/useMaintenanceStatus';
import { useCakes } from '@/hooks/useCakes';

const ProductsPage = () => {
  const { category } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [allProducts, setAllProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [filterByAvailability, setFilterByAvailability] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [isDesktopFilterOpen, setIsDesktopFilterOpen] = useState(false);
  const [subcategories, setSubcategories] = useState([]);
  const [selectedSubcategories, setSelectedSubcategories] = useState([]);
  const [loadingSubcategories, setLoadingSubcategories] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [typeFilterDrawerOpen, setTypeFilterDrawerOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  const [selectedSeason, setSelectedSeason] = useState(null);
  const typeFilterButtonRef = useRef(null);
  const productsPerPage = 12;
  const { supabase } = useSupabase();
  const [aiSearching, setAiSearching] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [maintenanceBlocked, setMaintenanceBlocked] = useState(false);
  const maintenanceCheckedRef = useRef(false);
  const wasMaintenanceOnEntryRef = useRef(false);

  // Use new cake hook instead of fetching products
  const { cakes, isLoading: cakesLoading, error: cakesError } = useCakes({ available: true });

  // Check 'categories' section when viewing specific category, otherwise check 'products' section
  const maintenanceSection = category && category !== 'all' ? 'categories' : 'products';
  const maintenance = useMaintenanceStatus(maintenanceSection);

  // Always check categories maintenance status for filter access
  const categoriesMaintenance = useMaintenanceStatus('categories');

  // Block entire products page if categories maintenance is active OR if specific category is under maintenance
  const shouldBlockPage = categoriesMaintenance.isUnderMaintenance || maintenance.isUnderMaintenance;

  const shuffleArray = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // Handle responsive behavior for filter UI
  useEffect(() => {
    const handleResize = () => {
      const newIsDesktop = window.innerWidth >= 1024;
      if (newIsDesktop !== isDesktop) {
        setIsDesktop(newIsDesktop);
        // Close drawer/popover when switching screen sizes
        setTypeFilterDrawerOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isDesktop]);

  const listVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05, delayChildren: 0.03 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: -6 },
    show: { opacity: 1, y: 0 }
  };

  // Update loading state and products from cake data
  useEffect(() => {
    setLoading(cakesLoading);
    if (!cakesLoading) {
      // Map cakes to product format for compatibility
      const mappedCakes = cakes.map(cake => ({
        ...cake,
        id: cake.id,
        name: cake.name_en || cake.name,
        slug: cake.slug || cake.name_en?.toLowerCase().replace(/\s+/g, '-'),
        price: cake.base_price || cake.price,
        published: cake.available,
        image: cake.image,
        category: 'cakes',
        stock: cake.max_quantity || 6,
      }));
      setAllProducts(mappedCakes);
    }

    if (cakesError) {
      console.error("Error fetching cakes:", cakesError);
      toast({
        title: "خطأ في تحميل الكيكات",
        description: "لم نتمكن من تحميل الكيكات. يرجى المحاولة مرة أخرى.",
        variant: "destructive",
      });
    }
  }, [cakes, cakesLoading, cakesError]);

  // Fetch subcategories when category changes
  useEffect(() => {
    const loadSubcategories = async () => {
      // Clear previous subcategories and selection
      setSubcategories([]);
      setSelectedSubcategories([]);

      if (category && category !== 'all') {
        setLoadingSubcategories(true);
        try {
          const data = await fetchSubcategoriesByCategory(supabase, category);
          setSubcategories(data);

          // Parse subcategory parameter from URL (these are slugs)
          const subcategoryParam = searchParams.get('subcategory');
          if (subcategoryParam) {
            const slugs = parseSubcategoryParam(subcategoryParam);
            // Convert slugs to numeric IDs by fetching from database
            const ids = await fetchSubcategoryIdsBySlugs(supabase, slugs);
            setSelectedSubcategories(ids);
          }
        } catch (error) {
          console.error('Error loading subcategories:', error);
        } finally {
          setLoadingSubcategories(false);
        }
      }
    };

    loadSubcategories();
  }, [category, supabase, searchParams]);

  // Check maintenance status on first load
  useEffect(() => {
    if (!maintenance.isLoading && !categoriesMaintenance.isLoading && !maintenanceCheckedRef.current) {
      maintenanceCheckedRef.current = true;
      if (maintenance.isUnderMaintenance || categoriesMaintenance.isUnderMaintenance) {
        wasMaintenanceOnEntryRef.current = true;
        setMaintenanceBlocked(true);
      }
    }
  }, [maintenance.isLoading, maintenance.isUnderMaintenance, categoriesMaintenance.isLoading, categoriesMaintenance.isUnderMaintenance]);

  // Handle maintenance changes while user is browsing
  useEffect(() => {
    // If maintenance wasn't active on entry BUT is now active, redirect
    const isCategoriesMaintenanceActive = maintenanceCheckedRef.current && !wasMaintenanceOnEntryRef.current && categoriesMaintenance.isUnderMaintenance && !categoriesMaintenance.isLoading;
    const isCurrentMaintenanceActive = maintenanceCheckedRef.current && !wasMaintenanceOnEntryRef.current && maintenance.isUnderMaintenance && !maintenance.isLoading;

    if (isCategoriesMaintenanceActive || isCurrentMaintenanceActive) {
      const sectionLabel = isCategoriesMaintenanceActive ? 'الفئات' : (maintenanceSection === 'categories' ? `الفئة ${category}` : 'المنتجات العامة');
      const reason = isCategoriesMaintenanceActive ? categoriesMaintenance.reason : maintenance.reason;
      toast({
        title: `${sectionLabel} تحت الصيانة`,
        description: `السبب: ${reason || 'صيانة مجدولة'}`,
        variant: 'destructive',
      });
      setTimeout(() => {
        navigate('/');
      }, 2000);
    }
  }, [maintenance.isUnderMaintenance, maintenance.isLoading, categoriesMaintenance.isUnderMaintenance, categoriesMaintenance.isLoading, navigate, maintenanceSection, category, maintenance.reason, categoriesMaintenance.reason]);

  // Handle maintenance ending while user is still on the page
  useEffect(() => {
    const maintenanceEnded = maintenanceCheckedRef.current &&
      wasMaintenanceOnEntryRef.current &&
      !maintenance.isUnderMaintenance &&
      !maintenance.isLoading &&
      !categoriesMaintenance.isUnderMaintenance &&
      !categoriesMaintenance.isLoading &&
      maintenanceBlocked;

    if (maintenanceEnded) {
      // Maintenance has ended, redirect to home
      toast({
        title: 'انتهت فترة الصيانة',
        description: 'سيتم تحديث الصفحة الآن',
      });
      setTimeout(() => {
        navigate('/');
      }, 1000);
    }
  }, [maintenance.isUnderMaintenance, maintenance.isLoading, categoriesMaintenance.isUnderMaintenance, categoriesMaintenance.isLoading, maintenanceBlocked, navigate]);

  useEffect(() => {
    if (loading || aiSearching) return;

    let result = [...allProducts];
    const filterParam = searchParams.get('filter');
    const isAllView = (!category || category === 'all') && !filterParam;

    // التحقق من الفلترة بناءً على النوع أولاً
    if (filterParam === 'discounted') {
      result = result.filter(product => product.is_discounted);
    } else if (filterParam === 'featured') {
      result = result.filter(product => product.is_featured);
    }

    // تصفية حسب الفئة - التأكد من عدم عرض جميع المنتجات إلا إذا كانت الفئة 'all' صراحة
    if (category && category !== 'all') {
      result = result.filter(product => product.category === category);
    } else if (!category && !filterParam) {
      // فقط في حالة عدم وجود فئة أو فلتر، أظهر جميع المنتجات
      result = allProducts;
    }

    // Filter by season if a season is selected
    if (selectedSeason) {
      result = result.filter(product =>
        product.seasons && Array.isArray(product.seasons) && product.seasons.includes(selectedSeason)
      );
    }

    // Filter by subcategories if any are selected
    if (selectedSubcategories.length > 0) {
      result = filterProductsBySubcategories(result, selectedSubcategories);
    }

    // في صفحة "جميع المنتجات"، اعر�� النتائج ب��رتيب عشوائي ما لم يختَر المستخدم نوع فرز مختلف
    if (isAllView && sortBy === 'name' && !searchTerm && filterByAvailability === 'all' && selectedSubcategories.length === 0) {
      result = shuffleArray(result);
    }

    // Apply bilingual search filter
    if (searchTerm) {
      result = bilingualSearchFilter(result, searchTerm);
    }

    if (filterByAvailability === 'discounted') {
      result = result.filter(product => product.is_discounted);
    } else if (filterByAvailability === 'low-stock') {
      result = result.filter(product => product.stock <= 5 && product.stock > 0);
    } else if (filterByAvailability === 'out-of-stock') {
      result = result.filter(product => product.stock === 0);
    }

    if (!(isAllView && sortBy === 'name' && !searchTerm && filterByAvailability === 'all')) {
      result.sort((a, b) => {
        const priceA = a.is_discounted ? getDiscountedPrice(a.price, a.discount_percent) : a.price;
        const priceB = b.is_discounted ? getDiscountedPrice(b.price, b.discount_percent) : b.price;
        switch (sortBy) {
          case 'price-low':
            return priceA - priceB;
          case 'price-high':
            return priceB - priceA;
          case 'name':
          default:
            return (a.name || '').localeCompare(b.name || '', 'ar');
        }
      });
    }

    startTransition(() => {
      setFilteredProducts(result);
      setCurrentPage(1);
    });
  }, [category, searchParams, searchTerm, sortBy, filterByAvailability, selectedSubcategories, selectedSeason, allProducts, loading, aiSearching]);

  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const startIndex = (currentPage - 1) * productsPerPage;
  const currentProducts = filteredProducts.slice(startIndex, startIndex + productsPerPage);

  const currentCategoryInfo = categoriesData.find(cat => cat.id === category);
  const filterParam = searchParams.get('filter');

  let pageTitle = 'جميع الكيكات';
  if (filterParam === 'discounted') pageTitle = 'الكيكات المخفضة';
  else if (filterParam === 'featured') pageTitle = 'الكيكات الموصى بها';
  else if (currentCategoryInfo) pageTitle = currentCategoryInfo.name;
  else pageTitle = 'الكيكات';

  const getDiscountedPrice = (price, discountPercent) => {
    if (!price || !discountPercent) return price;
    return price - (price * discountPercent / 100);
  };

  const getPaginationPages = (current, total) => {
    const windowSize = 5;
    const pages = [];

    if (total <= windowSize + 2) {
      // If total pages fit in window, show all
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    // Always include first page
    pages.push(1);

    // Calculate window start and end
    let windowStart = Math.max(2, current - Math.floor(windowSize / 2));
    let windowEnd = Math.min(total - 1, windowStart + windowSize - 1);

    // Adjust if window is too close to end
    if (windowEnd === total - 1) {
      windowStart = Math.max(2, total - windowSize);
    }

    // Add ellipsis if there's a gap between 1 and window start
    if (windowStart > 2) {
      pages.push('...');
    }

    // Add window pages
    for (let i = windowStart; i <= windowEnd; i++) {
      pages.push(i);
    }

    // Add ellipsis if there's a gap between window end and last page
    if (windowEnd < total - 1) {
      pages.push('...');
    }

    // Always include last page
    pages.push(total);

    return pages;
  };

  const handleCategoryClick = (catId) => {
    // منع التنقل إذا كنا في نفس الفئة بالفعل
    if (catId === category || (catId === 'all' && !category)) {
      return;
    }

    setAiSearching(false);
    navigate(catId === 'all' ? '/products' : `/products/${catId}`);
  };

  const handleSubcategoryToggle = (subcategoryId) => {
    let updated = [...selectedSubcategories];
    const index = updated.indexOf(subcategoryId);

    if (index > -1) {
      // Remove if already selected
      updated.splice(index, 1);
    } else {
      // Add if not selected
      updated.push(subcategoryId);
    }

    setSelectedSubcategories(updated);

    // Update URL with selected subcategories using slugs (for readability)
    const selectedSlugs = updated.map(id => {
      const subcategory = subcategories.find(sub => sub.id === id);
      return subcategory?.slug || '';
    }).filter(slug => slug);

    const queryParam = selectedSlugs.length > 0 ? selectedSlugs.join(',') : '';
    const newSearchParams = new URLSearchParams(searchParams);

    if (queryParam) {
      newSearchParams.set('subcategory', queryParam);
    } else {
      newSearchParams.delete('subcategory');
    }

    const queryString = newSearchParams.toString();
    navigate(`/products/${category}${queryString ? '?' + queryString : ''}`);
  };

  const handleClearSubcategories = () => {
    setSelectedSubcategories([]);

    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.delete('subcategory');

    const queryString = newSearchParams.toString();
    navigate(`/products/${category}${queryString ? '?' + queryString : ''}`);
  };

  const handleApplyTypeFilter = (selectedIds) => {
    setSelectedSubcategories(selectedIds);

    const selectedSlugs = selectedIds.map(id => {
      const subcategory = subcategories.find(sub => sub.id === id);
      return subcategory?.slug || '';
    }).filter(slug => slug);

    const queryParam = selectedSlugs.length > 0 ? selectedSlugs.join(',') : '';
    const newSearchParams = new URLSearchParams(searchParams);

    if (queryParam) {
      newSearchParams.set('subcategory', queryParam);
    } else {
      newSearchParams.delete('subcategory');
    }

    const queryString = newSearchParams.toString();
    navigate(`/products/${category}${queryString ? '?' + queryString : ''}`);
  };

  const handleClearTypeFilter = () => {
    setSelectedSubcategories([]);

    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.delete('subcategory');

    const queryString = newSearchParams.toString();
    navigate(`/products/${category}${queryString ? '?' + queryString : ''}`);
  };

  // Show maintenance block message if maintenance is active
  if (maintenanceBlocked || shouldBlockPage) {
    // Determine which maintenance to show (prioritize categories maintenance)
    const activeMaintenance = categoriesMaintenance.isUnderMaintenance ? categoriesMaintenance : maintenance;
    const sectionLabel = categoriesMaintenance.isUnderMaintenance ? 'الفئات' : (maintenanceSection === 'categories' ? `الفئة ${category}` : 'المنتجات العامة');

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
              {sectionLabel} تحت الصيانة
            </h2>
            {activeMaintenance.reason && (
              <p className="text-[#5A3E55] mb-4 text-sm">
                السبب: {activeMaintenance.reason}
              </p>
            )}
            {activeMaintenance.formattedTime && (
              <div className="bg-orange-50 rounded-lg p-4 mb-6 border border-orange-200">
                <p className="text-[#5A3E55] font-semibold text-sm">
                  الوقت المتبقي: {activeMaintenance.formattedTime}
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

      <div className="container mx-auto px-4 py-8 bg-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-[#FF2F92] mb-4">{pageTitle}</h1>
          {!loading && (
            <p className="text-[#1A1A1A] font-medium">
              عرض {filteredProducts.length} كيكة
            </p>
          )}
          {(loading || aiSearching) && <p className="text-[#5A3E55]/70">جاري تحميل الكيكات...</p>}
        </motion.div>

        <MaintenanceAlert
          isUnderMaintenance={maintenance.isUnderMaintenance && !maintenanceBlocked}
          reason={maintenance.reason}
          formattedTime={maintenance.formattedTime}
          sectionName={maintenanceSection === 'categories' ? category : 'المنتجات العامة'}
        />

        <div className="mb-2 hidden md:flex items-center gap-2">
          {categoriesData.filter(c => c.id === 'all').map(cat => (
            <Button
              key={cat.id}
              variant={!category && cat.id === 'all' && !filterParam ? "default" : "outline"}
              className={`${(!category && cat.id === 'all' && !filterParam) ? "gradient-bg text-white font-bold rounded-full" : "border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 rounded-full font-semibold"}`}
              onClick={() => handleCategoryClick(cat.id)}
            >
              {cat.name}
            </Button>
          ))}
          <Button
            variant="outline"
            className="border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 flex items-center gap-2 font-semibold rounded-full"
            onClick={() => {
              if (categoriesMaintenance.isUnderMaintenance) {
                toast({
                  title: "الفئات تحت الصيانة",
                  description: categoriesMaintenance.reason || "الفئات غير متاحة حالياً بسبب الصيانة",
                  variant: "destructive",
                });
                return;
              }
              setIsDesktopFilterOpen(v => !v);
            }}
            disabled={categoriesMaintenance.isUnderMaintenance}
          >
            <Filter className="h-4 w-4" />
            <span>فلترة الفئات</span>
            <ChevronDown className={`h-4 w-4 transition-transform text-[#FF2F92] ${isDesktopFilterOpen ? 'rotate-180' : ''}`} />
          </Button>
        </div>
        <AnimatePresence>
          {isDesktopFilterOpen && !categoriesMaintenance.isUnderMaintenance && (
            <motion.div
              initial={{ opacity: 0, scaleY: 0.95 }}
              animate={{ opacity: 1, scaleY: 1 }}
              exit={{ opacity: 0, scaleY: 0.95 }}
              className="hidden md:block mt-2 mb-6 origin-top overflow-hidden"
            >
              <motion.div
                variants={listVariants}
                initial="hidden"
                animate="show"
                exit="hidden"
                className="flex flex-wrap gap-2"
                style={{ willChange: 'transform' }}
              >
                {categoriesData.filter(c => c.id !== 'all').map((cat) => (
                  <motion.div key={cat.id} variants={itemVariants}>
                    <Button
                      variant={category === cat.id ? "default" : "outline"}
                      className={`${category === cat.id ? "gradient-bg text-white font-bold rounded-full" : "border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 rounded-full font-semibold"}`}
                      onClick={() => handleCategoryClick(cat.id)}
                    >
                      {cat.name}
                    </Button>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>


        <div className="grid lg:grid-cols-4 gap-4 mb-6">
          <div className="lg:col-span-2 relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#FF2F92]/50 h-5 w-5" />
            <input
              type="text"
              placeholder="البحث عن الكيكات..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-4 pr-12 py-3 rounded-lg bg-pink-100/20 border border-[#FF2F92]/30 text-[#5A3E55] placeholder-[#5A3E55]/50 focus:outline-none focus:ring-2 focus:ring-[#FF2F92] font-medium"
            />
          </div>

          <div className="relative">
            <select
              value={filterByAvailability}
              onChange={(e) => setFilterByAvailability(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-pink-100/20 border border-[#FF2F92]/30 text-[#5A3E55] focus:outline-none focus:ring-2 focus:ring-[#FF2F92] appearance-none font-medium"
            >
              <option value="all">كل حالات التوفر</option>
              <option value="discounted">المنتجات المخفضة</option>
              <option value="low-stock">مخزون قليل (1-5)</option>
              <option value="out-of-stock">نفد المخزون</option>
            </select>
            <ChevronDown className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#FF2F92]/50 h-5 w-5 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-pink-100/20 border border-[#FF2F92]/30 text-[#5A3E55] focus:outline-none focus:ring-2 focus:ring-[#FF2F92] appearance-none font-medium"
            >
              <option value="name">ترتيب حسب الاسم</option>
              <option value="price-low">السعر: من الأقل للأعلى</option>
              <option value="price-high">السعر: من الأعلى للأقل</option>
            </select>
            <ChevronDown className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#FF2F92]/50 h-5 w-5 pointer-events-none" />
          </div>
        </div>

        {/* Type Filter - Mobile (Bottom Sheet) & Desktop (Popover) */}
        {category && category !== 'all' && (
          <>
            {/* Filter Button - Visible when a category is selected */}
            <div className="type-filter-button-wrapper mb-6 relative">
              <Button
                ref={typeFilterButtonRef}
                onClick={() => {
                  if (maintenance.isUnderMaintenance) {
                    toast({
                      title: "الفئة تحت الصيانة",
                      description: maintenance.reason || "هذه الفئة غير متاحة حالياً بسبب الصيانة",
                      variant: "destructive",
                    });
                    return;
                  }
                  setTypeFilterDrawerOpen(!typeFilterDrawerOpen);
                }}
                disabled={maintenance.isUnderMaintenance}
                variant="outline"
                className="w-full md:w-auto border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 hover:shadow-md flex items-center gap-2 font-semibold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Filter className="h-4 w-4" />
                <span>تصفية حسب النوع</span>
                <ChevronDown
                  className={`h-4 w-4 type-filter-button-arrow transition-transform duration-200 ${
                    typeFilterDrawerOpen ? 'open' : ''
                  }`}
                />
                {(selectedSubcategories.length > 0 || selectedSeason) && (
                  <span className="ml-2 px-2 py-1 bg-[#FF2F92]/20 text-[#FF2F92] rounded text-xs font-bold">
                    {selectedSubcategories.length + (selectedSeason ? 1 : 0)}
                  </span>
                )}
              </Button>

              {/* Desktop: Popover */}
              {isDesktop && !maintenance.isUnderMaintenance && (
                <TypeFilterPopover
                  isOpen={typeFilterDrawerOpen}
                  onClose={() => setTypeFilterDrawerOpen(false)}
                  subcategories={subcategories}
                  selectedSubcategories={selectedSubcategories}
                  onApply={handleApplyTypeFilter}
                  onClear={handleClearTypeFilter}
                  loading={loadingSubcategories}
                  buttonRef={typeFilterButtonRef}
                  isPerfumesCategory={category === 'perfumes'}
                  selectedSeason={selectedSeason}
                  onSeasonChange={setSelectedSeason}
                />
              )}
            </div>

            {/* Mobile: Bottom Sheet Drawer */}
            {!isDesktop && !maintenance.isUnderMaintenance && (
              <TypeFilterDrawer
                isOpen={typeFilterDrawerOpen}
                onClose={() => setTypeFilterDrawerOpen(false)}
                subcategories={subcategories}
                selectedSubcategories={selectedSubcategories}
                onApply={handleApplyTypeFilter}
                onClear={handleClearTypeFilter}
                loading={loadingSubcategories}
                isPerfumesCategory={category === 'perfumes'}
                selectedSeason={selectedSeason}
                onSeasonChange={setSelectedSeason}
              />
            )}
          </>
        )}

        <div className="md:hidden mb-4 relative">
          <div className="flex gap-2 mb-2">
            {categoriesData.filter(c => c.id === 'all').map(cat => (
              <Button
                key={cat.id}
                variant={!category && cat.id === 'all' && !filterParam ? "default" : "outline"}
                className={`${(!category && cat.id === 'all' && !filterParam) ? "gradient-bg text-white font-bold rounded-full" : "border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 rounded-full font-semibold"} flex-1`}
                onClick={() => handleCategoryClick(cat.id)}
              >
                {cat.name}
              </Button>
            ))}
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1 py-1">
            {categoriesData.filter(c => c.id !== 'all').map(cat => (
              <Button
                key={cat.id}
                variant={category === cat.id ? "default" : "outline"}
                className={`${category === cat.id ? "gradient-bg text-white font-bold rounded-full" : "border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 rounded-full font-semibold"} shrink-0 whitespace-nowrap`}
                onClick={() => handleCategoryClick(cat.id)}
              >
                {cat.name}
              </Button>
            ))}
          </div>
        </div>
        
        <div className="mb-8">
          {loading || aiSearching ? (
              <div className="text-center py-16 text-[#5A3E55]/70 font-medium">{aiSearching ? 'جاري البحث بذكاء...' : 'جاري تحميل الكيكات...'}</div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-[#1A1A1A] text-lg font-medium">
                لم يتم العثور على كيكات مطابقة لبحثك أو الفلترة المختارة.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {currentProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          )}
        </div>

        {!loading && !aiSearching && totalPages > 1 && (
          <div className="flex justify-center items-center gap-2 flex-wrap">
            {/* Previous Button */}
            <Button
              disabled={currentPage === 1}
              variant="outline"
              className="border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 rounded-full font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(currentPage - 1)}
            >
              السابق
            </Button>

            {/* Dynamic Window Pagination */}
            {getPaginationPages(currentPage, totalPages).map((page, idx) => (
              page === '...' ? (
                <span key={`ellipsis-${idx}`} className="text-[#5A3E55] px-2 font-semibold">
                  ...
                </span>
              ) : (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  className={`${
                    currentPage === page
                      ? "gradient-bg text-white font-bold rounded-full w-9 h-9 p-0 flex items-center justify-center"
                      : "border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 rounded-full font-semibold w-9 h-9 p-0 flex items-center justify-center"
                  }`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </Button>
              )
            ))}

            {/* Next Button */}
            <Button
              disabled={currentPage === totalPages}
              variant="outline"
              className="border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 rounded-full font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(currentPage + 1)}
            >
              التالي
            </Button>
          </div>
        )}

      </div>

      <Footer />
    </div>
  );
};

export default ProductsPage;
