import { useQuery } from "@tanstack/react-query";
import { useSupabase } from "@/contexts/SupabaseContext";

/**
 * Fetch skin problems and filter to only those that have at least one product
 */
export const useSkinProblemsWithProducts = (toolTitle = null) => {
  const { supabase } = useSupabase();

  return useQuery({
    queryKey: ["skin-problems-with-products", toolTitle],
    queryFn: async () => {
      if (!supabase) {
        console.warn('Supabase client not initialized');
        return [];
      }

      // First, fetch all skin problems for the tool
      let problemsQuery = supabase
        .from("skin_problems")
        .select(
          `id,
           name_ar,
           name_en,
           description,
           card_image_url,
           tool_title,
           morning_image_url,
           evening_image_url,
           special_care_image_url,
           Both_night_and_evening`
        );

      if (toolTitle) {
        problemsQuery = problemsQuery.eq("tool_title", toolTitle);
      }

      const { data: allProblems, error: problemsError } = await problemsQuery.order("name_ar", { ascending: true });

      if (problemsError) {
        console.error('Error fetching skin problems:', problemsError);
        throw problemsError;
      }

      if (!allProblems || allProblems.length === 0) {
        return [];
      }

      // Get all problem IDs
      const problemIds = allProblems.map(p => p.id);

      // Fetch all published products and check which problems they have
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("id, skin_problems")
        .eq("published", true);

      if (productsError) {
        console.error('Error fetching products:', productsError);
        throw productsError;
      }

      // Build a set of problem IDs that have at least one product
      const problemsWithProducts = new Set();

      (products || []).forEach(product => {
        if (product.skin_problems && Array.isArray(product.skin_problems)) {
          product.skin_problems.forEach(problemId => {
            if (problemIds.includes(problemId)) {
              problemsWithProducts.add(problemId);
            }
          });
        }
      });

      // Filter problems to only include those with products
      const filteredProblems = allProblems.filter(problem => 
        problemsWithProducts.has(problem.id)
      );

      return filteredProblems;
    },
    enabled: !!supabase,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });
};
