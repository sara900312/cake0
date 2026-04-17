import { useQuery } from "@tanstack/react-query";
import { useSupabase } from "@/contexts/SupabaseContext";

export const useToolCategories = () => {
  const { supabase } = useSupabase();

  return useQuery({
    queryKey: ["tool-categories"],
    queryFn: async () => {
      if (!supabase) {
        console.warn('Supabase client not initialized');
        return [];
      }

      try {
        // Fetch all skin problems to find category rows
        const { data: allSkinProblems, error: fetchError } = await supabase
          .from("skin_problems")
          .select('*')
          .order('name_ar', { ascending: true });

        if (fetchError) {
          console.error('Error fetching skin problems:', fetchError);
          throw fetchError;
        }

        // Find the category images by looking for rows with name_en like 'Hair care' or 'Skin care'
        const categoryImageMap = {};
        (allSkinProblems || []).forEach((item) => {
          const nameEn = item.name_en ? item.name_en.trim() : '';
          const nameAr = item.name_ar ? item.name_ar.trim() : '';

          console.log(`Processing: ID="${item.id}", name_en="${nameEn}", name_ar="${nameAr}", card_image_url="${item.card_image_url}"`);

          // Match Hair care row
          if (nameEn === 'Hair care' || item.id?.trim() === 'Hair care') {
            if (item.card_image_url) {
              categoryImageMap['العناية بالشعر'] = item.card_image_url;
              console.log(`✓ Found Hair care image: ${item.card_image_url}`);
            }
          }

          // Match Skin care row
          if (nameEn === 'Skin care' || item.id?.trim() === 'Skin care') {
            if (item.card_image_url) {
              categoryImageMap['العناية بالبشرة'] = item.card_image_url;
              console.log(`✓ Found Skin care image: ${item.card_image_url}`);
            }
          }
        });

        // Build unique categories - use all distinct tool_title values
        const uniqueCategories = {};
        (allSkinProblems || []).forEach((item) => {
          if (item.tool_title && !uniqueCategories[item.tool_title]) {
            // Determine which image to use based on tool_title
            let mediaUrl = null;
            if (item.tool_title === 'العناية بالشعر') {
              mediaUrl = categoryImageMap['العناية بالشعر'];
            } else if (item.tool_title === 'العناية بالبشرة') {
              mediaUrl = categoryImageMap['العناية بالبشرة'];
            }

            uniqueCategories[item.tool_title] = {
              tool_title: item.tool_title,
              tool_description: item.tool_description,
              tool_media_url: mediaUrl,
            };
          }
        });

        const categories = Object.values(uniqueCategories);
        console.log('=== Final Categories ===');
        categories.forEach(cat => {
          console.log(`Category: "${cat.tool_title}", Media: "${cat.tool_media_url}"`);
        });
        return categories;
      } catch (err) {
        console.error('Unexpected error in useToolCategories:', err);
        throw err;
      }
    },
    enabled: !!supabase,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });
};
