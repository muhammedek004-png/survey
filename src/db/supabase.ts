import { createClient } from '@supabase/supabase-js';
import { type SurveyResponse, markAsSynced } from './indexedDB';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  '';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';


// Initialize client only if variables are provided
export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

export async function syncResponseToSupabase(response: SurveyResponse): Promise<boolean> {
  if (!supabase) {
    console.log('Supabase is not configured. Saved response locally to IndexedDB:', response.id);
    return false;
  }

  try {
    const { error } = await supabase
      .from('survey_responses')
      .upsert({
        id: response.id,
        timestamp: response.timestamp,
        name: response.name || null,
        age: response.age,
        gender: response.gender,
        district: response.district,
        urban_rural: response.urbanRural,
        education: response.education,
        occupation: response.occupation,
        income: response.income,
        religion: response.religion || null,
        family_type: response.familyType,
        marital_status: response.maritalStatus,
        
        // Married details
        age_at_marriage: response.ageAtMarriage || null,
        marriage_type: response.marriageType || null,
        years_married: response.yearsMarried || null,
        num_children: response.numChildren !== undefined ? response.numChildren : null,
        planned_family_size: response.plannedFamilySize || null,
        want_more_children: response.wantMoreChildren || null,
        
        // Unmarried details
        wish_to_marry: response.wishToMarry || null,
        preferred_marriage_age: response.preferredMarriageAge || null,
        delay_marriage_reasons: response.delayMarriageReasons || null,
        
        // Family background
        siblings_count: response.siblingsCount,
        father_siblings_count: response.fatherSiblingsCount,
        mother_siblings_count: response.motherSiblingsCount,
        grandparents_children_count: response.grandparentsChildrenCount,
        family_preference: response.familyPreference,
        
        // Opinions
        opinions: response.opinions,
        
        // Health factors
        health_concerns_influence: response.healthConcernsInfluence,
        health_reasons: response.healthReasons || null,
        
        // Financial & Social
        financial_concerns: response.financialConcerns,
        social_mental_reasons: response.socialMentalReasons,
        
        // Government support ratings
        gov_support_ratings: response.govSupportRatings,
        
        // Open ended questions
        why_birth_rate_decreasing: response.whyBirthRateDecreasing,
        what_could_encourage_couples: response.whatCouldEncourageCouples,
        additional_suggestions: response.additionalSuggestions || null,
        
        consent: response.consent
      });

    if (error) {
      console.error('Supabase synchronization error:', error.message);
      return false;
    }

    // Success, mark it as synced in the local IndexedDB
    await markAsSynced(response.id);
    console.log('Successfully synced response to Supabase:', response.id);
    return true;
  } catch (err) {
    console.error('Network error during Supabase sync:', err);
    return false;
  }
}

// Sync all unsynced responses
export async function syncAllUnsynced(unsyncedResponses: SurveyResponse[]): Promise<number> {
  if (!supabase || unsyncedResponses.length === 0) return 0;
  
  let successCount = 0;
  for (const res of unsyncedResponses) {
    const success = await syncResponseToSupabase(res);
    if (success) successCount++;
  }
  return successCount;
}
