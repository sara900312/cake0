import React, { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, RotateCcw, Info, AlertCircle, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { RoutineTypesInfoDialog } from "@/components/RoutineTypesInfoDialog";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ToolCategorySelector } from "@/components/recommendations/ToolCategorySelector";
import { SkinProblemsGrid } from "@/components/recommendations/SkinProblemsGrid";
import { RoutineTypeSelector } from "@/components/recommendations/RoutineTypeSelector";
import { ProductRecommendations } from "@/components/recommendations/ProductRecommendations";
import { useToolCategories } from "@/hooks/useToolCategories";
import { useSkinProblemsWithProducts } from "@/hooks/useSkinProblemsWithProducts";
import { useRoutineTypes } from "@/hooks/useRoutineTypes";
import { useRecommendedProducts } from "@/hooks/useRecommendedProducts";
import useMaintenanceStatus from "@/hooks/useMaintenanceStatus";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

const STEPS = {
  TOOL_CATEGORY: 0,
  SKIN_PROBLEMS: 1,
  ROUTINE_TYPE: 2,
  PRODUCTS: 3,
};

const RecommendationPage = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(STEPS.TOOL_CATEGORY);
  const [selectedToolCategory, setSelectedToolCategory] = useState(null);
  const [selectedProblems, setSelectedProblems] = useState([]);
  const [selectedRoutine, setSelectedRoutine] = useState(null);
  const [isRoutineInfoOpen, setIsRoutineInfoOpen] = useState(false);
  const [maintenanceBlocked, setMaintenanceBlocked] = useState(false);
  const maintenanceCheckedRef = useRef(false); // Track if we've already checked maintenance on entry
  const wasMaintenanceOnEntryRef = useRef(false); // Track if maintenance was active on entry

  // Check maintenance status for deliveries
  const maintenance = useMaintenanceStatus('deliveries');

  // Fetch data
  const { data: toolCategories = [], isLoading: loadingCategories } = useToolCategories();
  const { data: skinProblems = [], isLoading: loadingProblems } = useSkinProblemsWithProducts(
    selectedToolCategory
  );
  const { data: routineTypes = [], isLoading: loadingRoutines } = useRoutineTypes(
    selectedProblems?.[0]
  );
  const { data: products = [], isLoading: loadingProducts } = useRecommendedProducts(
    selectedProblems?.[0],
    selectedRoutine
  );

  // Get selected problem data for display
  const selectedProblemData = useMemo(() => {
    if (!selectedProblems || selectedProblems.length === 0) return null;
    return skinProblems.find((p) => p.id === selectedProblems[0]);
  }, [selectedProblems, skinProblems]);

  // Check maintenance status on first load
  useEffect(() => {
    if (!maintenance.isLoading && !maintenanceCheckedRef.current) {
      maintenanceCheckedRef.current = true;
      if (maintenance.isUnderMaintenance) {
        // Maintenance is active on entry - just show the blocked message
        wasMaintenanceOnEntryRef.current = true;
        setMaintenanceBlocked(true);
      }
    }
  }, [maintenance.isLoading, maintenance.isUnderMaintenance]);

  // If maintenance appears while user is already browsing, redirect
  useEffect(() => {
    // If maintenance wasn't active on entry BUT is now active, redirect
    if (
      maintenanceCheckedRef.current &&
      !wasMaintenanceOnEntryRef.current &&
      maintenance.isUnderMaintenance &&
      !maintenance.isLoading
    ) {
      // Maintenance just appeared while browsing
      toast({
        title: 'التوصيلات تحت الصيانة',
        description: `السبب: ${maintenance.reason || 'صيانة مجدولة'}`,
        variant: 'destructive',
      });
      // Redirect to home after 2 seconds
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
      // Maintenance has ended, redirect to home
      toast({
        title: 'انتهت فترة الصيانة',
        description: 'سيتم تحديث الصفحة الآن',
      });
      setTimeout(() => {
        navigate('/');
      }, 1000);
    }
  }, [maintenance.isUnderMaintenance, maintenance.isLoading, maintenanceBlocked, navigate]);

  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Handlers
  const handleToolCategorySelect = useCallback((toolCategory) => {
    setSelectedToolCategory(toolCategory);
    setSelectedProblems([]);
    setSelectedRoutine(null);
    setCurrentStep(STEPS.SKIN_PROBLEMS);
  }, []);

  const handleProblemSelect = useCallback((problemIds) => {
    setSelectedProblems(problemIds);
    if (problemIds && problemIds.length > 0) {
      setSelectedRoutine(null); // Reset routine when changing problem
      setCurrentStep(STEPS.ROUTINE_TYPE);
    }
  }, []);

  const handleRoutineSelect = useCallback((routine) => {
    setSelectedRoutine(routine);
    setCurrentStep(STEPS.PRODUCTS);
  }, []);

  const handleReset = useCallback(() => {
    setCurrentStep(STEPS.TOOL_CATEGORY);
    setSelectedToolCategory(null);
    setSelectedProblems([]);
    setSelectedRoutine(null);
  }, []);

  const handleBack = useCallback(() => {
    if (currentStep === STEPS.SKIN_PROBLEMS) {
      setCurrentStep(STEPS.TOOL_CATEGORY);
      setSelectedToolCategory(null);
      setSelectedProblems([]);
      setSelectedRoutine(null);
    } else if (currentStep === STEPS.ROUTINE_TYPE) {
      setCurrentStep(STEPS.SKIN_PROBLEMS);
      setSelectedRoutine(null);
    } else if (currentStep === STEPS.PRODUCTS) {
      setCurrentStep(STEPS.ROUTINE_TYPE);
      setSelectedRoutine(null);
    }
  }, [currentStep]);

  // Show maintenance block message
  if (maintenanceBlocked || maintenance.isUnderMaintenance) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-rose-50 flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-md w-full bg-white rounded-xl shadow-2xl border-2 border-orange-300 p-8 text-center"
          >
            <AlertCircle className="w-16 h-16 text-orange-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-orange-900 mb-3">
              خدمة التوصيلات تحت الصيانة
            </h1>
            <p className="text-orange-800 mb-2 text-lg font-semibold">
              {maintenance.reason || 'صيانة مجدولة'}
            </p>
            <p className="text-orange-700 text-sm mb-6">
              سيتم إعادة التوجيه إلى الصفحة الرئيسية...
            </p>
            {maintenance.formattedTime && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-6">
                <p className="text-orange-700 text-sm">
                  الوقت المتبقي: <span className="font-bold">{maintenance.formattedTime}</span>
                </p>
              </div>
            )}
            <Button
              onClick={() => navigate('/')}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3"
            >
              <Home className="w-4 h-4 mr-2" />
              العودة للصفحة الرئيسية
            </Button>
          </motion.div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-rose-50 recommendation-page-container">
      <Header />

      <AnimatePresence mode="wait">
        {currentStep === STEPS.TOOL_CATEGORY ? (
          <motion.div
            key="tool-category"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-[calc(100vh-80px)] py-12 px-4 md:px-8 lg:px-6"
          >
            <div className="max-w-7xl mx-auto">
              {/* Hero Section */}
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="text-center mb-20"
              >
                <h1
                  className="recommendation-hero-title mb-4"
                  style={{
                    textAlign: "center",
                  }}
                >
                  ✨ أداة التوصيات الذكية الخاصة بك
                </h1>
                <p className="recommendation-hero-subtitle mx-auto">
                  اختاري نوع العناية التي تبحثين عنها وسنساعدك في العثور على أفضل المنتجات المناسبة لاحتياجاتك الخاصة
                </p>
              </motion.div>

              {/* Step indicator */}
              <div className="recommendation-step-indicator mb-16">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  className="recommendation-step-bar w-12"
                />
                <span className="recommendation-step-text">
                  الخطوة 1: اختيار نوع العناية
                </span>
              </div>

              {/* Tool Category Selector */}
              <ToolCategorySelector
                categories={toolCategories}
                onSelect={handleToolCategorySelect}
                isLoading={loadingCategories}
              />
            </div>
          </motion.div>
        ) : currentStep === STEPS.SKIN_PROBLEMS ? (
          <motion.div
            key="skin-problems"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-[calc(100vh-80px)] py-12 px-4 md:px-8 lg:px-6"
          >
            <div className="max-w-7xl mx-auto">
              {/* Back Button */}
              <motion.button
                onClick={handleBack}
                whileHover={{ x: -4 }}
                className="mb-8 text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-2 transition-colors"
              >
                <ChevronRight className="h-5 w-5 rotate-180" />
                العودة للخطوة السابقة
              </motion.button>

              {/* Hero Section */}
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="text-center mb-20"
              >
                <h1 className="recommendation-hero-title mb-4">
                  <span>{selectedToolCategory === "العناية بالبشرة" ? "🌸" : "💇"}</span>
                  <span>اختاري مشكلتك</span>
                </h1>
                <p className="recommendation-hero-subtitle mx-auto">
                  {selectedToolCategory === "العناية بالبشرة"
                    ? "حددي مشكلة بشرتك الرئيسية وسنقدم لك أفضل المنتجات والروتينات المتخصصة للعناية بها بطريقة احترافية"
                    : "اختاري مشكلة شعرك وسنوفر لك حلول متكاملة تتضمن منتجات وروتينات عناية فعالة لتقوية وتنعيم شعرك"}
                </p>
              </motion.div>

              {/* Step indicator */}
              <div className="recommendation-step-indicator mb-16">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  className="recommendation-step-bar w-12"
                />
                <span className="recommendation-step-text">
                  الخطوة 2: تحديد المشكلة
                </span>
              </div>

              {/* Skin Problems Grid */}
              <SkinProblemsGrid
                problems={skinProblems}
                selectedProblems={selectedProblems}
                onSelect={handleProblemSelect}
                isLoading={loadingProblems}
                allowMultiSelect={false}
              />
            </div>
          </motion.div>
        ) : currentStep === STEPS.ROUTINE_TYPE ? (
          <motion.div
            key="routine-type"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="min-h-[calc(100vh-80px)] py-12 px-4 md:px-8 lg:px-6 border border-white"
          >
            <div className="max-w-6xl mx-auto">
              {/* Back Button */}
              <motion.button
                onClick={handleBack}
                whileHover={{ x: -4 }}
                className="mb-8 text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-2 transition-colors"
              >
                <ChevronRight className="h-5 w-5 rotate-180" />
                العودة للخطوة السابقة
              </motion.button>

              {/* Selected Problem Info */}
              <motion.div
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="recommendation-info-card mb-12"
              >
                <div className="flex flex-col md:flex-row md:items-start md:gap-6">
                  {selectedProblemData?.emoji && (
                    <span className="text-5xl md:text-6xl mb-4 md:mb-0 flex-shrink-0">
                      {selectedProblemData.emoji}
                    </span>
                  )}
                  <div className="flex-1">
                    <h2 className="recommendation-info-card-title text-2xl md:text-3xl mb-3">
                      {selectedProblemData?.name_ar || selectedProblemData?.name_en}
                    </h2>
                    {selectedProblemData?.description && (
                      <p className="recommendation-routine-content">
                        {selectedProblemData.description}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Step indicator */}
              <div className="recommendation-step-indicator mb-16">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  className="recommendation-step-bar w-12"
                />
                <span className="recommendation-step-text">
                  الخطوة 3: اختيار نوع الروتين
                </span>
              </div>

              {/* Routine Type Selector */}
              <RoutineTypeSelector
                routines={routineTypes}
                selected={selectedRoutine}
                onSelect={handleRoutineSelect}
                isLoading={loadingRoutines}
                selectedProblem={selectedProblemData}
              />

              {/* Routine Information Button */}
              {routineTypes.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex justify-center mt-12"
                >
                  <button
                    onClick={() => setIsRoutineInfoOpen(true)}
                    className="flex items-center justify-center gap-3 px-8 py-4 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
                    style={{
                      backgroundImage: 'url(https://cdn.builder.io/api/v1/image/assets%2F3c8d58e1f29a488cb17d625e65a70c2f%2F110828147d7b4c5c90410d9756a1832b)',
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'center',
                      backgroundSize: 'cover',
                      opacity: '0.76',
                      color: '#ff00ff'
                    }}
                  >
                    <Info className="w-6 h-6" style={{ color: '#ff00ff' }} />
                    <div style={{
                      color: 'rgba(255, 255, 255, 1)',
                      textShadow: '1px 0 9px rgba(0, 0, 0, 1)'
                    }}>
                      <span style={{ backgroundColor: 'rgba(255, 255, 255, 0)' }}>
                        معلومات عن أنواع الروتينات
                      </span>
                    </div>
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="products"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="min-h-[calc(100vh-80px)] py-12 px-4 md:px-8 lg:px-6"
          >
            <div className="max-w-7xl mx-auto">
              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <motion.button
                  onClick={handleBack}
                  whileHover={{ x: -4 }}
                  className="text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-2 transition-colors"
                >
                  <ChevronRight className="h-5 w-5 rotate-180" />
                  العودة للخطوة السابقة
                </motion.button>
                <Button
                  onClick={handleReset}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <RotateCcw className="h-4 w-4" />
                  ابدأ من جديد
                </Button>
              </div>

              {/* Selection Summary */}
              <motion.div
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="mb-6"
              >
                <div className="recommendation-info-card py-4 px-5">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {selectedProblemData?.emoji && (
                        <span className="text-3xl flex-shrink-0">
                          {selectedProblemData.emoji}
                        </span>
                      )}
                      <div>
                        <h2 className="text-lg md:text-xl font-bold text-gray-900">
                          {selectedProblemData?.name_ar || selectedProblemData?.name_en}
                        </h2>
                        <p className="text-pink-700 font-semibold text-xs md:text-sm">
                          روتين {selectedRoutine === "morning" ? "🌅 صباحي" : selectedRoutine === "night" ? "🌙 ليلي" : selectedRoutine === "both" ? "🌅 🌙 صباحي وليلي" : "✨ خاص"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right md:text-center flex-shrink-0">
                      <p className="text-gray-700 font-medium text-xs md:text-sm mb-0.5">
                        المنتجات المناسبة:
                      </p>
                      <p className="text-2xl md:text-3xl font-bold text-pink-600">
                        {products.length}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Products Grid */}
              <ProductRecommendations
                products={products}
                skinProblem={selectedProblemData}
                routineType={selectedRoutine}
                isLoading={loadingProducts}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Routine Types Info Modal */}
      <RoutineTypesInfoDialog
        isOpen={isRoutineInfoOpen}
        onOpenChange={setIsRoutineInfoOpen}
      />

      <Footer />
    </div>
  );
};

export default RecommendationPage;
