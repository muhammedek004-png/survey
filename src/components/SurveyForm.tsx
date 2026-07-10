import React, { useState, useEffect } from 'react';
import { 
  ClipboardCheck, 
  ChevronRight, 
  ChevronLeft, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle2, 
  Info,
  Lock
} from 'lucide-react';
import { type SurveyResponse, saveResponse } from '../db/indexedDB';
import { syncResponseToSupabase } from '../db/supabase';

// Kerala Districts List
const KERALA_DISTRICTS = [
  'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam', 
  'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram', 
  'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'
];

interface SurveyFormProps {
  onSuccess: (responseId: string) => void;
  onNavigateToDashboard: () => void;
}

// Initial state for survey
const INITIAL_FORM_STATE = {
  name: '',
  age: '',
  gender: '',
  district: '',
  urbanRural: '',
  education: '',
  occupation: '',
  income: '',
  religion: '',
  familyType: '',
  maritalStatus: '',

  // Married Info
  ageAtMarriage: '',
  marriageType: '',
  yearsMarried: '',
  numChildren: '',
  plannedFamilySize: '',
  wantMoreChildren: '',

  // Unmarried Info
  wishToMarry: '',
  preferredMarriageAge: '',
  delayMarriageReasons: [] as string[],

  // Family Background
  siblingsCount: '',
  fatherSiblingsCount: '',
  motherSiblingsCount: '',
  grandparentsChildrenCount: '',
  familyPreference: '',

  // Section 4: Opinions (1-5 default 0 representing unselected)
  opinions: {
    financiallyExpensive: 0,
    educationCosts: 0,
    healthcareInfluence: 0,
    housingCosts: 0,
    careerGrowthImportant: 0,
    womenEstablishCareer: 0,
    raisingChildrenStressful: 0,
    moreThanTwoDifficult: 0,
    govSupportInsufficient: 0,
    modernLifestyleSmaller: 0,
    qualityOverSize: 0,
    environmentalConcerns: 0,
    futureFinancialStabilityWorry: 0,
    oneChildEnough: 0,
    marriageHappeningLater: 0,
  },

  // Section 5: Health
  healthConcernsInfluence: '',
  healthReasons: [] as string[],

  // Section 6: Financial
  financialConcerns: [] as string[],

  // Section 7: Social
  socialMentalReasons: [] as string[],

  // Section 8: Government support
  govSupportRatings: {
    govProvidesEnough: 0,
    betterChildcarePolicies: 0,
    moreMaternityBenefits: 0,
    morePaternityLeave: 0,
    betterEducationSubsidies: 0,
  },

  // Section 9: Open-ended
  whyBirthRateDecreasing: '',
  whatCouldEncourageCouples: '',
  additionalSuggestions: '',

  consent: false,
};

export default function SurveyForm({ onSuccess, onNavigateToDashboard }: SurveyFormProps) {
  const [step, setStep] = useState<number>(0); // Step 0: Welcome, 1: Section 1... 10: Consent
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');

  // Load draft from localStorage on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem('kerala_survey_draft');
    if (savedDraft) {
      try {
        setFormData(JSON.parse(savedDraft));
      } catch (e) {
        console.error('Failed to parse draft survey response', e);
      }
    }
  }, []);

  // Autosave draft when formData changes
  const saveDraft = (data: typeof formData) => {
    setSaveStatus('saving');
    try {
      localStorage.setItem('kerala_survey_draft', JSON.stringify(data));
      setTimeout(() => setSaveStatus('saved'), 600);
    } catch (e) {
      setSaveStatus('error');
    }
  };

  const handleInputChange = (field: string, value: any) => {
    const updated = { ...formData, [field]: value };
    setFormData(updated);
    saveDraft(updated);
    
    // Clear validation error when field is modified
    if (errors[field]) {
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    }
  };

  const handleOpinionChange = (statement: string, value: number) => {
    const updated = {
      ...formData,
      opinions: {
        ...formData.opinions,
        [statement]: value,
      }
    };
    setFormData(updated);
    saveDraft(updated);
    if (errors[`opinion_${statement}`]) {
      const newErrors = { ...errors };
      delete newErrors[`opinion_${statement}`];
      setErrors(newErrors);
    }
  };

  const handleGovRatingChange = (statement: string, value: number) => {
    const updated = {
      ...formData,
      govSupportRatings: {
        ...formData.govSupportRatings,
        [statement]: value,
      }
    };
    setFormData(updated);
    saveDraft(updated);
    if (errors[`gov_${statement}`]) {
      const newErrors = { ...errors };
      delete newErrors[`gov_${statement}`];
      setErrors(newErrors);
    }
  };

  const handleCheckboxToggle = (field: 'delayMarriageReasons' | 'healthReasons' | 'financialConcerns' | 'socialMentalReasons', value: string) => {
    const currentList = [...formData[field]];
    const index = currentList.indexOf(value);
    if (index > -1) {
      currentList.splice(index, 1);
    } else {
      currentList.push(value);
    }
    const updated = { ...formData, [field]: currentList };
    setFormData(updated);
    saveDraft(updated);

    if (errors[field]) {
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    }
  };

  // Validate step fields
  const validateStep = (currentStep: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (!formData.age) newErrors.age = 'Age is required';
      else {
        const ageNum = parseInt(formData.age);
        if (isNaN(ageNum) || ageNum < 18 || ageNum > 110) {
          newErrors.age = 'Please enter a valid age (18 - 110)';
        }
      }
      if (!formData.gender) newErrors.gender = 'Gender is required';
      if (!formData.district) newErrors.district = 'District in Kerala is required';
      if (!formData.urbanRural) newErrors.urbanRural = 'Location setting (Urban / Rural) is required';
      if (!formData.education) newErrors.education = 'Education Level is required';
      if (!formData.occupation) newErrors.occupation = 'Occupation is required';
      if (!formData.income) newErrors.income = 'Family Income is required';
      if (!formData.familyType) newErrors.familyType = 'Family Type is required';
      if (!formData.maritalStatus) newErrors.maritalStatus = 'Marital Status is required';
    }

    if (currentStep === 2) {
      if (formData.maritalStatus === 'Married') {
        if (!formData.ageAtMarriage) newErrors.ageAtMarriage = 'Age at marriage is required';
        else {
          const marriageAge = parseInt(formData.ageAtMarriage);
          const currentAge = parseInt(formData.age);
          if (isNaN(marriageAge) || marriageAge < 15 || marriageAge > currentAge) {
            newErrors.ageAtMarriage = `Please enter a valid age (15 - current age of ${formData.age})`;
          }
        }
        if (!formData.marriageType) newErrors.marriageType = 'Type of marriage is required';
        if (!formData.yearsMarried) newErrors.yearsMarried = 'Years of marriage is required';
        if (!formData.numChildren) newErrors.numChildren = 'Number of children is required';
        if (!formData.plannedFamilySize) newErrors.plannedFamilySize = 'Planned family size is required';
        if (!formData.wantMoreChildren) newErrors.wantMoreChildren = 'Please select if you want more children';
      } else {
        // Unmarried / Divorced / Widowed
        if (!formData.wishToMarry) newErrors.wishToMarry = 'Please indicate if you wish to marry';
        if (formData.wishToMarry === 'Yes') {
          if (!formData.preferredMarriageAge) newErrors.preferredMarriageAge = 'Preferred marriage age is required';
          if (formData.delayMarriageReasons.length === 0) {
            newErrors.delayMarriageReasons = 'Please select at least one reason for marriage timing/delay';
          }
        }
      }
    }

    if (currentStep === 3) {
      if (!formData.siblingsCount) newErrors.siblingsCount = 'Number of siblings is required';
      if (!formData.fatherSiblingsCount) newErrors.fatherSiblingsCount = 'Father\'s number of siblings is required';
      if (!formData.motherSiblingsCount) newErrors.motherSiblingsCount = 'Mother\'s number of siblings is required';
      if (!formData.grandparentsChildrenCount) newErrors.grandparentsChildrenCount = 'Grandparents\' number of children is required';
      if (!formData.familyPreference) newErrors.familyPreference = 'Family preference is required';
    }

    if (currentStep === 4) {
      // Opinion likerts
      Object.entries(formData.opinions).forEach(([key, val]) => {
        if (val === 0) {
          newErrors[`opinion_${key}`] = 'Please respond to this statement';
        }
      });
    }

    if (currentStep === 5) {
      if (!formData.healthConcernsInfluence) newErrors.healthConcernsInfluence = 'This field is required';
      if (formData.healthConcernsInfluence === 'Yes' && formData.healthReasons.length === 0) {
        newErrors.healthReasons = 'Please select at least one health concern reason';
      }
    }

    if (currentStep === 6) {
      if (formData.financialConcerns.length === 0) {
        newErrors.financialConcerns = 'Please select at least one financial concern';
      }
    }

    if (currentStep === 7) {
      if (formData.socialMentalReasons.length === 0) {
        newErrors.socialMentalReasons = 'Please select at least one social / mental factor';
      }
    }

    if (currentStep === 8) {
      // Gov support likerts
      Object.entries(formData.govSupportRatings).forEach(([key, val]) => {
        if (val === 0) {
          newErrors[`gov_${key}`] = 'Please rate this statement';
        }
      });
    }

    if (currentStep === 9) {
      if (!formData.whyBirthRateDecreasing.trim()) {
        newErrors.whyBirthRateDecreasing = 'Please share your opinion on birth rate decline';
      }
      if (!formData.whatCouldEncourageCouples.trim()) {
        newErrors.whatCouldEncourageCouples = 'Please share what could encourage young couples';
      }
    }

    if (currentStep === 10) {
      if (!formData.consent) {
        newErrors.consent = 'You must give consent to submit your response';
      }
    }

    setErrors(newErrors);
    
    // Scroll to the top of the form or the first error on error
    if (Object.keys(newErrors).length > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }

    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const handleBack = () => {
    setStep(prev => prev - 1);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(10)) return;

    setIsSubmitting(true);
    const responseId = `RES-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    
    const submissionData: SurveyResponse = {
      id: responseId,
      timestamp: new Date().toISOString(),
      synced: false,
      name: formData.name.trim() || undefined,
      age: parseInt(formData.age),
      gender: formData.gender,
      district: formData.district,
      urbanRural: formData.urbanRural,
      education: formData.education,
      occupation: formData.occupation,
      income: formData.income,
      religion: formData.religion.trim() || undefined,
      familyType: formData.familyType,
      maritalStatus: formData.maritalStatus,
      
      // Married details
      ageAtMarriage: formData.maritalStatus === 'Married' ? parseInt(formData.ageAtMarriage) : undefined,
      marriageType: formData.maritalStatus === 'Married' ? formData.marriageType : undefined,
      yearsMarried: formData.maritalStatus === 'Married' ? parseInt(formData.yearsMarried) : undefined,
      numChildren: formData.maritalStatus === 'Married' ? parseInt(formData.numChildren) : undefined,
      plannedFamilySize: formData.maritalStatus === 'Married' ? parseInt(formData.plannedFamilySize) : undefined,
      wantMoreChildren: formData.maritalStatus === 'Married' ? formData.wantMoreChildren : undefined,
      
      // Unmarried details
      wishToMarry: formData.maritalStatus !== 'Married' ? formData.wishToMarry : undefined,
      preferredMarriageAge: (formData.maritalStatus !== 'Married' && formData.wishToMarry === 'Yes') ? parseInt(formData.preferredMarriageAge) : undefined,
      delayMarriageReasons: formData.maritalStatus !== 'Married' ? formData.delayMarriageReasons : undefined,

      // Family background
      siblingsCount: parseInt(formData.siblingsCount),
      fatherSiblingsCount: parseInt(formData.fatherSiblingsCount),
      motherSiblingsCount: parseInt(formData.motherSiblingsCount),
      grandparentsChildrenCount: parseInt(formData.grandparentsChildrenCount),
      familyPreference: formData.familyPreference,

      // Opinions
      opinions: formData.opinions,

      // Health factors
      healthConcernsInfluence: formData.healthConcernsInfluence,
      healthReasons: formData.healthConcernsInfluence === 'Yes' ? formData.healthReasons : undefined,

      // Financial & Social
      financialConcerns: formData.financialConcerns,
      socialMentalReasons: formData.socialMentalReasons,

      // Gov support
      govSupportRatings: formData.govSupportRatings,

      // Open-ended
      whyBirthRateDecreasing: formData.whyBirthRateDecreasing.trim(),
      whatCouldEncourageCouples: formData.whatCouldEncourageCouples.trim(),
      additionalSuggestions: formData.additionalSuggestions.trim() || undefined,

      consent: formData.consent,
    };

    try {
      // 1. Save to local IndexedDB (always succeeds, makes app offline-first)
      await saveResponse(submissionData);
      
      // 2. Try syncing to Supabase (if online and configured)
      if (navigator.onLine) {
        await syncResponseToSupabase(submissionData);
      }
      
      // Clear localStorage draft
      localStorage.removeItem('kerala_survey_draft');
      
      // Trigger success screen callback
      onSuccess(responseId);
    } catch (err) {
      console.error('Submission failed:', err);
      alert('An error occurred while saving your responses. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper to render touch-friendly bubbles for Likert scales
  const renderLikertScale = (statementKey: string, currentValue: number, onChange: (val: number) => void, isGov: boolean = false) => {
    const options = [
      { val: 1, label: 'Strongly Disagree' },
      { val: 2, label: 'Disagree' },
      { val: 3, label: 'Neutral' },
      { val: 4, label: 'Agree' },
      { val: 5, label: 'Strongly Agree' }
    ];

    const errorKey = isGov ? `gov_${statementKey}` : `opinion_${statementKey}`;

    return (
      <div className="mt-2">
        <div className="flex justify-between items-center gap-1.5 md:gap-3 py-1">
          {options.map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => onChange(opt.val)}
              className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-xl border text-center transition-all ${
                currentValue === opt.val
                  ? 'bg-blue-600 border-blue-600 text-white font-semibold shadow-md shadow-blue-100 dark:shadow-none'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
              aria-label={opt.label}
            >
              <span className="text-base md:text-lg">{opt.val}</span>
              <span className="text-[10px] hidden sm:block mt-1 font-medium leading-tight opacity-90">{opt.label}</span>
            </button>
          ))}
        </div>
        <div className="flex justify-between text-[11px] font-medium text-slate-500 mt-1.5 px-1 sm:hidden">
          <span>Strongly Disagree (1)</span>
          <span>Strongly Agree (5)</span>
        </div>
        {errors[errorKey] && (
          <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1" role="alert">
            <AlertCircle size={12} /> {errors[errorKey]}
          </p>
        )}
      </div>
    );
  };

  // Form Progress Bar
  const totalSteps = 10;
  const progressPercentage = (step / totalSteps) * 100;

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-6 md:py-10">
      
      {/* Header Info (Stays for all steps except Welcome & Consent & Thank you) */}
      {step > 0 && (
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Section {step} of {totalSteps}
            </span>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
              {saveStatus === 'saving' && (
                <>
                  <RefreshCw size={12} className="animate-spin text-blue-500" />
                  <span>Autosaving...</span>
                </>
              )}
              {saveStatus === 'saved' && (
                <>
                  <CheckCircle2 size={12} className="text-emerald-500" />
                  <span>Saved Draft</span>
                </>
              )}
            </div>
          </div>
          
          {/* Progress Indicator */}
          <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercentage}%` }}
              role="progressbar"
              aria-valuenow={step}
              aria-valuemin={0}
              aria-valuemax={totalSteps}
            />
          </div>
        </div>
      )}

      {/* Main card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl md:rounded-3xl shadow-xl shadow-slate-100/50 dark:shadow-none p-5 md:p-8">
        <form onSubmit={handleSubmit} noValidate>
          
          {/* STEP 0: Welcome Screen */}
          {step === 0 && (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <ClipboardCheck size={32} />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold font-heading text-slate-800 dark:text-slate-100 mb-3 tracking-tight">
                Factors Influencing the Decline of Birth Rate in Kerala
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed mb-6">
                This academic research survey aims to understand the social, economic, cultural, and personal factors contributing to the decline in family sizes and birth rates across Kerala.
              </p>
              
              <div className="bg-blue-50/50 dark:bg-slate-800/50 border border-blue-100 dark:border-slate-800 rounded-xl p-4 text-left space-y-3 mb-8">
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-2">
                  <Info size={16} className="text-blue-600" /> Research Survey Guidelines:
                </h3>
                <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-disc pl-4 leading-normal">
                  <li><strong>Completely Anonymous:</strong> No names or contact info are required.</li>
                  <li><strong>Confidentiality:</strong> Collected data is strictly restricted to academic analysis.</li>
                  <li><strong>Autosave Support:</strong> Fill at your own pace; details are saved locally in this device.</li>
                  <li><strong>Target Audience:</strong> General public in Kerala.</li>
                </ul>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-xl shadow-lg shadow-blue-200 dark:shadow-none hover:shadow-none flex items-center justify-center gap-2 transition-all cursor-pointer text-base"
                >
                  Start Survey <ChevronRight size={18} />
                </button>
                
                <button
                  type="button"
                  onClick={onNavigateToDashboard}
                  className="w-full bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-medium py-3 px-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-all text-sm"
                >
                  View Researchers' Dashboard
                </button>
              </div>
            </div>
          )}

          {/* STEP 1: Participant Information */}
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Section 1: Participant Information
              </h2>
              
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Anonymous"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Age <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    placeholder="Enter age"
                    value={formData.age}
                    onChange={(e) => handleInputChange('age', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.age ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  />
                  {errors.age && <p className="text-red-500 text-xs mt-1" role="alert">{errors.age}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => handleInputChange('gender', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.gender ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  {errors.gender && <p className="text-red-500 text-xs mt-1" role="alert">{errors.gender}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  District in Kerala <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.district}
                  onChange={(e) => handleInputChange('district', e.target.value)}
                  className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.district ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                >
                  <option value="">Select District</option>
                  {KERALA_DISTRICTS.map((dist) => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
                {errors.district && <p className="text-red-500 text-xs mt-1" role="alert">{errors.district}</p>}
              </div>

              <div>
                <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Area Profile <span className="text-red-500">*</span>
                </span>
                <div className="grid grid-cols-2 gap-4">
                  {['Urban', 'Rural'].map((option) => (
                    <div key={option} className="relative">
                      <input
                        type="radio"
                        id={`ur-${option}`}
                        name="urbanRural"
                        value={option}
                        checked={formData.urbanRural === option}
                        onChange={() => handleInputChange('urbanRural', option)}
                        className="sr-only"
                      />
                      <label
                        htmlFor={`ur-${option}`}
                        className={`flex justify-center items-center py-3 rounded-xl border text-sm font-medium cursor-pointer transition-all ${
                          formData.urbanRural === option
                            ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {option}
                      </label>
                    </div>
                  ))}
                </div>
                {errors.urbanRural && <p className="text-red-500 text-xs mt-1" role="alert">{errors.urbanRural}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Education Level <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.education}
                    onChange={(e) => handleInputChange('education', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.education ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  >
                    <option value="">Select Education</option>
                    <option value="High School">Below 10th / High School</option>
                    <option value="Higher Secondary">Higher Secondary (12th)</option>
                    <option value="Vocational">Vocational Diploma</option>
                    <option value="Graduate">Bachelor Degree (Graduate)</option>
                    <option value="Post Graduate">Master Degree (PG)</option>
                    <option value="Doctorate">Doctorate (PhD / Professional)</option>
                  </select>
                  {errors.education && <p className="text-red-500 text-xs mt-1" role="alert">{errors.education}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Occupation <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.occupation}
                    onChange={(e) => handleInputChange('occupation', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.occupation ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  >
                    <option value="">Select Occupation</option>
                    <option value="Government Service">Government Service</option>
                    <option value="Private Sector">Private Sector</option>
                    <option value="Self-Employed">Self-Employed / Business</option>
                    <option value="Student">Student</option>
                    <option value="Unemployed">Unemployed</option>
                    <option value="Homemaker">Homemaker</option>
                  </select>
                  {errors.occupation && <p className="text-red-500 text-xs mt-1" role="alert">{errors.occupation}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Monthly Family Income <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.income}
                  onChange={(e) => handleInputChange('income', e.target.value)}
                  className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.income ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                >
                  <option value="">Select Income Bracket</option>
                  <option value="Under ₹15,000">Under ₹15,000</option>
                  <option value="₹15,000 - ₹30,000">₹15,000 - ₹30,000</option>
                  <option value="₹30,000 - ₹50,000">₹30,000 - ₹50,000</option>
                  <option value="₹50,000 - ₹1,00,000">₹50,000 - ₹1,00,000</option>
                  <option value="Above ₹1,00,000">Above ₹1,00,000</option>
                </select>
                {errors.income && <p className="text-red-500 text-xs mt-1" role="alert">{errors.income}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Religion (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="E.g., Hinduism, Islam, Christianity"
                    value={formData.religion}
                    onChange={(e) => handleInputChange('religion', e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Family Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.familyType}
                    onChange={(e) => handleInputChange('familyType', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.familyType ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  >
                    <option value="">Select Family Type</option>
                    <option value="Nuclear">Nuclear</option>
                    <option value="Joint">Joint</option>
                  </select>
                  {errors.familyType && <p className="text-red-500 text-xs mt-1" role="alert">{errors.familyType}</p>}
                </div>
              </div>

              <div>
                <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Marital Status <span className="text-red-500">*</span>
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {['Married', 'Unmarried', 'Divorced', 'Widowed'].map((status) => (
                    <div key={status} className="relative">
                      <input
                        type="radio"
                        id={`ms-${status}`}
                        name="maritalStatus"
                        value={status}
                        checked={formData.maritalStatus === status}
                        onChange={() => handleInputChange('maritalStatus', status)}
                        className="sr-only"
                      />
                      <label
                        htmlFor={`ms-${status}`}
                        className={`flex justify-center items-center py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                          formData.maritalStatus === status
                            ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {status}
                      </label>
                    </div>
                  ))}
                </div>
                {errors.maritalStatus && <p className="text-red-500 text-xs mt-1" role="alert">{errors.maritalStatus}</p>}
              </div>

            </div>
          )}

          {/* STEP 2: Marriage Information */}
          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100 mb-2">
                Section 2: Marriage Information
              </h2>

              {formData.maritalStatus === 'Married' ? (
                // MARRIED PATH
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Age at Marriage <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        placeholder="Age"
                        value={formData.ageAtMarriage}
                        onChange={(e) => handleInputChange('ageAtMarriage', e.target.value)}
                        className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.ageAtMarriage ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                      />
                      {errors.ageAtMarriage && <p className="text-red-500 text-xs mt-1" role="alert">{errors.ageAtMarriage}</p>}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Marriage Type <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.marriageType}
                        onChange={(e) => handleInputChange('marriageType', e.target.value)}
                        className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.marriageType ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                      >
                        <option value="">Select Type</option>
                        <option value="Love Marriage">Love Marriage</option>
                        <option value="Arranged Marriage">Arranged Marriage</option>
                      </select>
                      {errors.marriageType && <p className="text-red-500 text-xs mt-1" role="alert">{errors.marriageType}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Years Married <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        placeholder="Years"
                        value={formData.yearsMarried}
                        onChange={(e) => handleInputChange('yearsMarried', e.target.value)}
                        className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.yearsMarried ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                      />
                      {errors.yearsMarried && <p className="text-red-500 text-xs mt-1" role="alert">{errors.yearsMarried}</p>}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Number of Children <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        placeholder="Count"
                        value={formData.numChildren}
                        onChange={(e) => handleInputChange('numChildren', e.target.value)}
                        className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.numChildren ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                      />
                      {errors.numChildren && <p className="text-red-500 text-xs mt-1" role="alert">{errors.numChildren}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Planned Family Size (Total Children) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      placeholder="E.g., 1, 2, 3"
                      value={formData.plannedFamilySize}
                      onChange={(e) => handleInputChange('plannedFamilySize', e.target.value)}
                      className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.plannedFamilySize ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                    />
                    {errors.plannedFamilySize && <p className="text-red-500 text-xs mt-1" role="alert">{errors.plannedFamilySize}</p>}
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Do you want more children? <span className="text-red-500">*</span>
                    </span>
                    <div className="grid grid-cols-3 gap-3">
                      {['Yes', 'No', 'Not Sure'].map((option) => (
                        <div key={option} className="relative">
                          <input
                            type="radio"
                            id={`moreChildren-${option}`}
                            name="wantMoreChildren"
                            value={option}
                            checked={formData.wantMoreChildren === option}
                            onChange={() => handleInputChange('wantMoreChildren', option)}
                            className="sr-only"
                          />
                          <label
                            htmlFor={`moreChildren-${option}`}
                            className={`flex justify-center items-center py-2.5 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${
                              formData.wantMoreChildren === option
                                ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {option}
                          </label>
                        </div>
                      ))}
                    </div>
                    {errors.wantMoreChildren && <p className="text-red-500 text-xs mt-1" role="alert">{errors.wantMoreChildren}</p>}
                  </div>
                </div>
              ) : (
                // UNMARRIED / DIVORCED / WIDOWED PATH
                <div className="space-y-4">
                  <div>
                    <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Do you wish to marry? <span className="text-red-500">*</span>
                    </span>
                    <div className="grid grid-cols-2 gap-4">
                      {['Yes', 'No'].map((option) => (
                        <div key={option} className="relative">
                          <input
                            type="radio"
                            id={`wishToMarry-${option}`}
                            name="wishToMarry"
                            value={option}
                            checked={formData.wishToMarry === option}
                            onChange={() => handleInputChange('wishToMarry', option)}
                            className="sr-only"
                          />
                          <label
                            htmlFor={`wishToMarry-${option}`}
                            className={`flex justify-center items-center py-3 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${
                              formData.wishToMarry === option
                                ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {option}
                          </label>
                        </div>
                      ))}
                    </div>
                    {errors.wishToMarry && <p className="text-red-500 text-xs mt-1" role="alert">{errors.wishToMarry}</p>}
                  </div>

                  {formData.wishToMarry === 'Yes' && (
                    <>
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Preferred Marriage Age <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          placeholder="E.g., 28"
                          value={formData.preferredMarriageAge}
                          onChange={(e) => handleInputChange('preferredMarriageAge', e.target.value)}
                          className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.preferredMarriageAge ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                        />
                        {errors.preferredMarriageAge && <p className="text-red-500 text-xs mt-1" role="alert">{errors.preferredMarriageAge}</p>}
                      </div>

                      <div>
                        <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                          Why are you delaying/scheduling marriage? (Select all that apply) <span className="text-red-500">*</span>
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {[
                            'Career',
                            'Education',
                            'Financial Issues',
                            'Lack of suitable partner',
                            'Personal Freedom',
                            'Family Reasons',
                            'Health',
                            'Other'
                          ].map((reason) => {
                            const isChecked = formData.delayMarriageReasons.includes(reason);
                            return (
                              <div key={reason} className="relative">
                                <input
                                  type="checkbox"
                                  id={`delay-${reason}`}
                                  checked={isChecked}
                                  onChange={() => handleCheckboxToggle('delayMarriageReasons', reason)}
                                  className="sr-only"
                                />
                                <label
                                  htmlFor={`delay-${reason}`}
                                  className={`flex items-center px-4 py-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                                    isChecked
                                      ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className={`w-3.5 h-3.5 mr-2 rounded flex items-center justify-center border ${isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`}>
                                    {isChecked && '✓'}
                                  </span>
                                  {reason}
                                </label>
                              </div>
                            );
                          })}
                        </div>
                        {errors.delayMarriageReasons && <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1" role="alert"><AlertCircle size={12} /> {errors.delayMarriageReasons}</p>}
                      </div>
                    </>
                  )}

                  {formData.wishToMarry === 'No' && (
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-500 dark:text-slate-400 leading-normal flex items-start gap-2.5">
                      <Info size={16} className="text-slate-400 shrink-0 mt-0.5" />
                      <span>Thank you. Since you do not wish to marry, you may skip marriage delay details. We will proceed to family background questions.</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Family Background */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100 mb-2">
                Section 3: Family Background
              </h2>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    How many siblings do you have? <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter number"
                    value={formData.siblingsCount}
                    onChange={(e) => handleInputChange('siblingsCount', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.siblingsCount ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  />
                  {errors.siblingsCount && <p className="text-red-500 text-xs mt-1" role="alert">{errors.siblingsCount}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Your Father's number of siblings <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter number"
                    value={formData.fatherSiblingsCount}
                    onChange={(e) => handleInputChange('fatherSiblingsCount', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.fatherSiblingsCount ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  />
                  {errors.fatherSiblingsCount && <p className="text-red-500 text-xs mt-1" role="alert">{errors.fatherSiblingsCount}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Your Mother's number of siblings <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter number"
                    value={formData.motherSiblingsCount}
                    onChange={(e) => handleInputChange('motherSiblingsCount', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.motherSiblingsCount ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  />
                  {errors.motherSiblingsCount && <p className="text-red-500 text-xs mt-1" role="alert">{errors.motherSiblingsCount}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Grandparents' average number of children (combined) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="E.g., 5"
                    value={formData.grandparentsChildrenCount}
                    onChange={(e) => handleInputChange('grandparentsChildrenCount', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.grandparentsChildrenCount ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  />
                  {errors.grandparentsChildrenCount && <p className="text-red-500 text-xs mt-1" role="alert">{errors.grandparentsChildrenCount}</p>}
                </div>

                <div>
                  <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Family Preference <span className="text-red-500">*</span>
                  </span>
                  <div className="grid grid-cols-2 gap-4">
                    {['Large Family', 'Small Family'].map((option) => (
                      <div key={option} className="relative">
                        <input
                          type="radio"
                          id={`pref-${option.replace(' ', '')}`}
                          name="familyPreference"
                          value={option}
                          checked={formData.familyPreference === option}
                          onChange={() => handleInputChange('familyPreference', option)}
                          className="sr-only"
                        />
                        <label
                          htmlFor={`pref-${option.replace(' ', '')}`}
                          className={`flex justify-center items-center py-3 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${
                            formData.familyPreference === option
                              ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {option}
                        </label>
                      </div>
                    ))}
                  </div>
                  {errors.familyPreference && <p className="text-red-500 text-xs mt-1" role="alert">{errors.familyPreference}</p>}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Opinions (Likert Scale) */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100">
                  Section 4: Opinions on Having Children
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Please rate your agreement with the following statements from <strong>1 (Strongly Disagree)</strong> to <strong>5 (Strongly Agree)</strong>.
                </p>
              </div>

              <div className="space-y-6 divide-y divide-slate-100 dark:divide-slate-850">
                {[
                  { key: 'financiallyExpensive', text: 'Having children is financially expensive.' },
                  { key: 'educationCosts', text: 'Education costs discourage having children.' },
                  { key: 'healthcareInfluence', text: 'Healthcare expenses influence family planning.' },
                  { key: 'housingCosts', text: 'Housing costs affect family size.' },
                  { key: 'careerGrowthImportant', text: 'Career growth is more important than having children.' },
                  { key: 'womenEstablishCareer', text: 'Women should establish careers before motherhood.' },
                  { key: 'raisingChildrenStressful', text: 'Raising children is stressful.' },
                  { key: 'moreThanTwoDifficult', text: 'Having more than two children is difficult.' },
                  { key: 'govSupportInsufficient', text: 'Government support for families is insufficient.' },
                  { key: 'modernLifestyleSmaller', text: 'Modern lifestyle encourages smaller families.' },
                  { key: 'qualityOverSize', text: 'People prefer quality of life over larger families.' },
                  { key: 'environmentalConcerns', text: 'Environmental concerns influence family planning.' },
                  { key: 'futureFinancialStabilityWorry', text: 'I worry about my future financial stability.' },
                  { key: 'oneChildEnough', text: 'I believe one child is enough.' },
                  { key: 'marriageHappeningLater', text: 'Marriage is happening later than in previous generations.' }
                ].map((item, idx) => (
                  <div key={item.key} className={idx > 0 ? "pt-5" : ""}>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                      {idx + 1}. {item.text} <span className="text-red-500">*</span>
                    </p>
                    {renderLikertScale(item.key, formData.opinions[item.key as keyof typeof formData.opinions], (val) => handleOpinionChange(item.key, val))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: Health Factors */}
          {step === 5 && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100 mb-2">
                Section 5: Health Factors
              </h2>

              <div>
                <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Are health concerns influencing your decision regarding marriage or having children? <span className="text-red-500">*</span>
                </span>
                <div className="grid grid-cols-2 gap-4">
                  {['Yes', 'No'].map((option) => (
                    <div key={option} className="relative">
                      <input
                        type="radio"
                        id={`health-${option}`}
                        name="healthConcernsInfluence"
                        value={option}
                        checked={formData.healthConcernsInfluence === option}
                        onChange={() => handleInputChange('healthConcernsInfluence', option)}
                        className="sr-only"
                      />
                      <label
                        htmlFor={`health-${option}`}
                        className={`flex justify-center items-center py-3 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${
                          formData.healthConcernsInfluence === option
                            ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {option}
                      </label>
                    </div>
                  ))}
                </div>
                {errors.healthConcernsInfluence && <p className="text-red-500 text-xs mt-1" role="alert">{errors.healthConcernsInfluence}</p>}
              </div>

              {formData.healthConcernsInfluence === 'Yes' && (
                <div className="space-y-3.5 pt-2 animate-fadeIn">
                  <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Select the main health reasons: (Select all that apply) <span className="text-red-500">*</span>
                  </span>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      'Female health',
                      'Male health',
                      'Infertility',
                      'Pregnancy complications',
                      'Mental health',
                      'Fear of childbirth',
                      'Work-life balance',
                      'Medical expenses',
                      'Other'
                    ].map((reason) => {
                      const isChecked = formData.healthReasons.includes(reason);
                      return (
                        <div key={reason} className="relative">
                          <input
                            type="checkbox"
                            id={`hr-${reason}`}
                            checked={isChecked}
                            onChange={() => handleCheckboxToggle('healthReasons', reason)}
                            className="sr-only"
                          />
                          <label
                            htmlFor={`hr-${reason}`}
                            className={`flex items-center px-4 py-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                              isChecked
                                ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <span className={`w-3.5 h-3.5 mr-2 rounded flex items-center justify-center border ${isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`}>
                              {isChecked && '✓'}
                            </span>
                            {reason}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                  {errors.healthReasons && <p className="text-red-500 text-xs mt-1 flex items-center gap-1" role="alert"><AlertCircle size={12} /> {errors.healthReasons}</p>}
                </div>
              )}
            </div>
          )}

          {/* STEP 6: Financial Factors */}
          {step === 6 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100">
                  Section 6: Financial Factors
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  What are your main financial concerns regarding marriage and having children? (Select all that apply) <span className="text-red-500">*</span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  'Childcare',
                  'School Fees',
                  'College Education',
                  'Medical Expenses',
                  'House Loan',
                  'Job Security',
                  'Inflation',
                  'Cost of Living',
                  'Savings',
                  'Other'
                ].map((concern) => {
                  const isChecked = formData.financialConcerns.includes(concern);
                  return (
                    <div key={concern} className="relative">
                      <input
                        type="checkbox"
                        id={`fin-${concern}`}
                        checked={isChecked}
                        onChange={() => handleCheckboxToggle('financialConcerns', concern)}
                        className="sr-only"
                      />
                      <label
                        htmlFor={`fin-${concern}`}
                        className={`flex items-center px-4 py-3.5 rounded-xl border text-sm font-medium cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span className={`w-4 h-4 mr-2.5 rounded flex items-center justify-center border ${isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`}>
                          {isChecked && '✓'}
                        </span>
                        {concern}
                      </label>
                    </div>
                  );
                })}
              </div>
              {errors.financialConcerns && <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1" role="alert"><AlertCircle size={12} /> {errors.financialConcerns}</p>}
            </div>
          )}

          {/* STEP 7: Social & Mental Factors */}
          {step === 7 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100">
                  Section 7: Social & Mental Factors
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  What are the reasons for delaying or avoiding children in modern society? (Select all that apply) <span className="text-red-500">*</span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  'Career goals',
                  'Travel',
                  'Personal freedom',
                  'Late marriage',
                  'Relationship instability',
                  'Population concerns',
                  'Climate change',
                  'Lack of support from family',
                  'Fear of responsibility',
                  'Lifestyle choices',
                  'Social media influence',
                  'Other'
                ].map((reason) => {
                  const isChecked = formData.socialMentalReasons.includes(reason);
                  return (
                    <div key={reason} className="relative">
                      <input
                        type="checkbox"
                        id={`soc-${reason}`}
                        checked={isChecked}
                        onChange={() => handleCheckboxToggle('socialMentalReasons', reason)}
                        className="sr-only"
                      />
                      <label
                        htmlFor={`soc-${reason}`}
                        className={`flex items-center px-4 py-3.5 rounded-xl border text-sm font-medium cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span className={`w-4 h-4 mr-2.5 rounded flex items-center justify-center border ${isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`}>
                          {isChecked && '✓'}
                        </span>
                        {reason}
                      </label>
                    </div>
                  );
                })}
              </div>
              {errors.socialMentalReasons && <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1" role="alert"><AlertCircle size={12} /> {errors.socialMentalReasons}</p>}
            </div>
          )}

          {/* STEP 8: Government Support */}
          {step === 8 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100">
                  Section 8: Government Support
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Please rate your agreement with the following statements regarding state policies from <strong>1 (Strongly Disagree)</strong> to <strong>5 (Strongly Agree)</strong>.
                </p>
              </div>

              <div className="space-y-6 divide-y divide-slate-105 dark:divide-slate-850">
                {[
                  { key: 'govProvidesEnough', text: 'Government provides enough support for parents.' },
                  { key: 'betterChildcarePolicies', text: 'Better childcare policies would encourage larger families.' },
                  { key: 'moreMaternityBenefits', text: 'More maternity benefits are needed.' },
                  { key: 'morePaternityLeave', text: 'More paternity leave is needed.' },
                  { key: 'betterEducationSubsidies', text: 'Better education subsidies would encourage childbirth.' }
                ].map((item, idx) => (
                  <div key={item.key} className={idx > 0 ? "pt-5" : ""}>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                      {idx + 1}. {item.text} <span className="text-red-500">*</span>
                    </p>
                    {renderLikertScale(item.key, formData.govSupportRatings[item.key as keyof typeof formData.govSupportRatings], (val) => handleGovRatingChange(item.key, val), true)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 9: Open-ended Questions */}
          {step === 9 && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100 mb-2">
                Section 9: Open-ended Questions
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    1. In your opinion, why is the birth rate decreasing in Kerala? <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Provide your thoughts..."
                    value={formData.whyBirthRateDecreasing}
                    onChange={(e) => handleInputChange('whyBirthRateDecreasing', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.whyBirthRateDecreasing ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  />
                  {errors.whyBirthRateDecreasing && <p className="text-red-500 text-xs mt-1" role="alert">{errors.whyBirthRateDecreasing}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    2. What could encourage young couples to have children? <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    placeholder="E.g., financial incentives, better school programs, childcare..."
                    value={formData.whatCouldEncourageCouples}
                    onChange={(e) => handleInputChange('whatCouldEncourageCouples', e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-800 border ${errors.whatCouldEncourageCouples ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'} rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100`}
                  />
                  {errors.whatCouldEncourageCouples && <p className="text-red-500 text-xs mt-1" role="alert">{errors.whatCouldEncourageCouples}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    3. Any additional suggestions? (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter suggestions here..."
                    value={formData.additionalSuggestions}
                    onChange={(e) => handleInputChange('additionalSuggestions', e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:bg-white dark:focus:bg-slate-900 transition-all text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 10: Academic Consent */}
          {step === 10 && (
            <div className="space-y-6">
              <div className="text-center py-2">
                <div className="w-14 h-14 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Lock size={28} />
                </div>
                <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-100">
                  Consent Statement
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Please review the declaration below to complete the survey.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-4">
                <p className="text-sm font-medium text-slate-750 dark:text-slate-300 leading-relaxed italic text-center">
                  "I voluntarily participate in this research survey. My responses will be used only for academic research purposes. My personal information will remain strictly confidential."
                </p>
              </div>

              <div className="relative">
                <input
                  type="checkbox"
                  id="consentCheckbox"
                  checked={formData.consent}
                  onChange={(e) => handleInputChange('consent', e.target.checked)}
                  className="sr-only"
                />
                <label
                  htmlFor="consentCheckbox"
                  className={`flex items-start p-4 rounded-xl border text-sm font-medium cursor-pointer transition-all ${
                    formData.consent
                      ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className={`w-4 h-4 mr-3 mt-0.5 rounded flex items-center justify-center border shrink-0 ${formData.consent ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`}>
                    {formData.consent && '✓'}
                  </span>
                  <span>I agree and consent to participate in this academic research survey.</span>
                </label>
                {errors.consent && <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1" role="alert"><AlertCircle size={12} /> {errors.consent}</p>}
              </div>
            </div>
          )}

          {/* Action buttons */}
          {step > 0 && (
            <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800 flex gap-3">
              <button
                type="button"
                onClick={handleBack}
                className="flex-1 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-semibold py-3.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1 transition-all cursor-pointer text-sm"
              >
                <ChevronLeft size={16} /> Back
              </button>

              {step < 10 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg shadow-blue-200 dark:shadow-none hover:shadow-none flex items-center justify-center gap-1 transition-all cursor-pointer text-sm"
                >
                  Next <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[1.5] bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-450 text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg shadow-emerald-250 dark:shadow-none hover:shadow-none flex items-center justify-center gap-1.5 transition-all cursor-pointer text-sm"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit Response
                    </>
                  )}
                </button>
              )}
            </div>
          )}

        </form>
      </div>
    </div>
  );
}
