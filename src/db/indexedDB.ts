export interface SurveyResponse {
  id: string;
  timestamp: string;
  synced: boolean;
  
  // Section 1: Participant Info
  name?: string;
  age: number;
  gender: string;
  district: string;
  urbanRural: string;
  education: string;
  occupation: string;
  income: string;
  religion?: string;
  familyType: string;
  maritalStatus: string;

  // Section 2: Marriage Info
  // If Married
  ageAtMarriage?: number;
  marriageType?: string;
  yearsMarried?: number;
  numChildren?: number;
  plannedFamilySize?: number;
  wantMoreChildren?: string;
  // If Unmarried
  wishToMarry?: string;
  preferredMarriageAge?: number;
  delayMarriageReasons?: string[];

  // Section 3: Family Background
  siblingsCount: number;
  fatherSiblingsCount: number;
  motherSiblingsCount: number;
  grandparentsChildrenCount: number;
  familyPreference: string;

  // Section 4: Opinions (Likert 1-5 scale)
  opinions: {
    financiallyExpensive: number;
    educationCosts: number;
    healthcareInfluence: number;
    housingCosts: number;
    careerGrowthImportant: number;
    womenEstablishCareer: number;
    raisingChildrenStressful: number;
    moreThanTwoDifficult: number;
    govSupportInsufficient: number;
    modernLifestyleSmaller: number;
    qualityOverSize: number;
    environmentalConcerns: number;
    futureFinancialStabilityWorry: number;
    oneChildEnough: number;
    marriageHappeningLater: number;
  };

  // Section 5: Health Factors
  healthConcernsInfluence: string; // "Yes" / "No"
  healthReasons?: string[];

  // Section 6: Financial Factors
  financialConcerns: string[];

  // Section 7: Social & Mental Factors
  socialMentalReasons: string[];

  // Section 8: Government Support (Likert 1-5 scale)
  govSupportRatings: {
    govProvidesEnough: number;
    betterChildcarePolicies: number;
    moreMaternityBenefits: number;
    morePaternityLeave: number;
    betterEducationSubsidies: number;
  };

  // Section 9: Open-ended Questions
  whyBirthRateDecreasing: string;
  whatCouldEncourageCouples: string;
  additionalSuggestions?: string;

  // Consent
  consent: boolean;
}

const DB_NAME = 'KeralaBirthSurveyDB';
const DB_VERSION = 1;
const STORE_NAME = 'responses';

export function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('Failed to open local database.'));
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

export async function saveResponse(response: SurveyResponse): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(response);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to save survey response.'));
    };
  });
}

export async function clearAllResponses(): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to clear all responses.'));
    };
  });
}

export async function getResponses(): Promise<SurveyResponse[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      resolve(request.result as SurveyResponse[]);
    };

    request.onerror = () => {
      reject(new Error('Failed to fetch responses.'));
    };
  });
}

export async function deleteResponse(id: string): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to delete response.'));
    };
  });
}

export async function markAsSynced(id: string): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const response = getRequest.result as SurveyResponse;
      if (response) {
        response.synced = true;
        const putRequest = store.put(response);
        putRequest.onsuccess = () => resolve();
        putRequest.onerror = () => reject(new Error('Failed to update sync status.'));
      } else {
        resolve();
      }
    };

    getRequest.onerror = () => {
      reject(new Error('Failed to find response to update sync status.'));
    };
  });
}

export async function getUnsyncedResponses(): Promise<SurveyResponse[]> {
  const responses = await getResponses();
  return responses.filter(r => !r.synced);
}

// Generate demo seed data if DB is empty
export async function seedDemoDataIfEmpty(): Promise<void> {
  const responses = await getResponses();
  if (responses.length > 0) return;

  const districts = [
    'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam', 
    'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram', 
    'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'
  ];
  
  const genders = ['Male', 'Female', 'Other'];
  const educations = ['High School', 'Higher Secondary', 'Graduate', 'Post Graduate', 'Doctorate', 'Vocational'];
  const occupations = ['Government Service', 'Private Sector', 'Self-Employed', 'Student', 'Unemployed', 'Homemaker'];
  const incomes = ['Under ₹15,000', '₹15,000 - ₹30,000', '₹30,000 - ₹50,000', '₹50,000 - ₹1,00,000', 'Above ₹1,00,000'];
  const religions = ['Hinduism', 'Christianity', 'Islam', 'Other', 'Prefer not to say'];
  
  const demoResponsesCount = 28; // Decent size for dashboard charts
  
  for (let i = 0; i < demoResponsesCount; i++) {
    const isMarried = Math.random() > 0.35;
    const gender = genders[Math.floor(Math.random() * genders.length)];
    const age = Math.floor(Math.random() * 25) + 20; // 20 to 45
    
    let ageAtMarriage: number | undefined;
    let marriageType: string | undefined;
    let yearsMarried: number | undefined;
    let numChildren: number | undefined;
    let plannedFamilySize: number | undefined;
    let wantMoreChildren: string | undefined;
    
    let wishToMarry: string | undefined;
    let preferredMarriageAge: number | undefined;
    let delayMarriageReasons: string[] | undefined;

    if (isMarried) {
      ageAtMarriage = Math.floor(Math.random() * 8) + 21; // 21 to 29
      marriageType = Math.random() > 0.4 ? 'Arranged Marriage' : 'Love Marriage';
      yearsMarried = Math.max(1, age - ageAtMarriage);
      numChildren = Math.random() > 0.5 ? (Math.random() > 0.3 ? 1 : 2) : 0;
      plannedFamilySize = Math.random() > 0.7 ? 2 : 1;
      wantMoreChildren = numChildren >= plannedFamilySize ? 'No' : (Math.random() > 0.5 ? 'Yes' : 'Not Sure');
    } else {
      wishToMarry = Math.random() > 0.15 ? 'Yes' : 'No';
      preferredMarriageAge = Math.floor(Math.random() * 6) + 25; // 25 to 30
      delayMarriageReasons = [];
      const potentialReasons = ['Career', 'Education', 'Financial Issues', 'Lack of suitable partner', 'Personal Freedom', 'Family Reasons'];
      const numReasons = Math.floor(Math.random() * 3) + 1;
      for (let j = 0; j < numReasons; j++) {
        const reason = potentialReasons[Math.floor(Math.random() * potentialReasons.length)];
        if (!delayMarriageReasons.includes(reason)) {
          delayMarriageReasons.push(reason);
        }
      }
    }

    const healthConcernsInfluence = Math.random() > 0.75 ? 'Yes' : 'No';
    const healthReasons = healthConcernsInfluence === 'Yes' 
      ? ['Mental health', 'Work-life balance', 'Female health', 'Medical expenses'].slice(0, Math.floor(Math.random() * 2) + 1)
      : [];

    const financialConcernsList = ['Cost of Living', 'Inflation', 'School Fees', 'Job Security', 'Savings', 'College Education'];
    const financialConcerns = financialConcernsList.slice(0, Math.floor(Math.random() * 3) + 1);

    const socialMentalList = ['Career goals', 'Personal freedom', 'Fear of responsibility', 'Late marriage', 'Lifestyle choices'];
    const socialMentalReasons = socialMentalList.slice(0, Math.floor(Math.random() * 3) + 1);

    const tempResponse: SurveyResponse = {
      id: `RES-${Date.now() - i * 3600000}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date(Date.now() - i * 3600000).toISOString(),
      synced: false,
      name: Math.random() > 0.5 ? `Respondent ${i + 1}` : undefined,
      age,
      gender,
      district: districts[Math.floor(Math.random() * districts.length)],
      urbanRural: Math.random() > 0.4 ? 'Urban' : 'Rural',
      education: educations[Math.floor(Math.random() * educations.length)],
      occupation: occupations[Math.floor(Math.random() * occupations.length)],
      income: incomes[Math.floor(Math.random() * incomes.length)],
      religion: religions[Math.floor(Math.random() * religions.length)],
      familyType: Math.random() > 0.35 ? 'Nuclear' : 'Joint',
      maritalStatus: isMarried ? 'Married' : (Math.random() > 0.9 ? 'Divorced' : 'Unmarried'),
      
      // Section 2
      ageAtMarriage,
      marriageType,
      yearsMarried,
      numChildren,
      plannedFamilySize,
      wantMoreChildren,
      wishToMarry,
      preferredMarriageAge,
      delayMarriageReasons,

      // Section 3
      siblingsCount: Math.floor(Math.random() * 3) + 1,
      fatherSiblingsCount: Math.floor(Math.random() * 5) + 2,
      motherSiblingsCount: Math.floor(Math.random() * 5) + 2,
      grandparentsChildrenCount: Math.floor(Math.random() * 6) + 4,
      familyPreference: Math.random() > 0.8 ? 'Large Family' : 'Small Family',

      // Section 4: Opinions
      opinions: {
        financiallyExpensive: Math.floor(Math.random() * 2) + 4, // 4-5
        educationCosts: Math.floor(Math.random() * 2) + 4,
        healthcareInfluence: Math.floor(Math.random() * 3) + 3, // 3-5
        housingCosts: Math.floor(Math.random() * 3) + 3,
        careerGrowthImportant: Math.floor(Math.random() * 3) + 3,
        womenEstablishCareer: Math.floor(Math.random() * 2) + 4,
        raisingChildrenStressful: Math.floor(Math.random() * 3) + 3,
        moreThanTwoDifficult: Math.floor(Math.random() * 2) + 4,
        govSupportInsufficient: Math.floor(Math.random() * 2) + 4,
        modernLifestyleSmaller: Math.floor(Math.random() * 2) + 4,
        qualityOverSize: Math.floor(Math.random() * 2) + 4,
        environmentalConcerns: Math.floor(Math.random() * 3) + 2,
        futureFinancialStabilityWorry: Math.floor(Math.random() * 2) + 4,
        oneChildEnough: Math.floor(Math.random() * 3) + 2,
        marriageHappeningLater: Math.floor(Math.random() * 2) + 4,
      },

      // Section 5
      healthConcernsInfluence,
      healthReasons,

      // Section 6
      financialConcerns,

      // Section 7
      socialMentalReasons,

      // Section 8: Government support
      govSupportRatings: {
        govProvidesEnough: Math.floor(Math.random() * 3) + 1, // 1-3
        betterChildcarePolicies: Math.floor(Math.random() * 2) + 4, // 4-5
        moreMaternityBenefits: Math.floor(Math.random() * 2) + 4,
        morePaternityLeave: Math.floor(Math.random() * 3) + 3,
        betterEducationSubsidies: Math.floor(Math.random() * 2) + 4,
      },

      // Section 9
      whyBirthRateDecreasing: 'High cost of living, emphasis on career growth, and shift towards nuclear families and modern quality of life over large families.',
      whatCouldEncourageCouples: 'Subsidized education, better parental leaves, affordable daycare, and financial incentives for young parents.',
      additionalSuggestions: 'Create more child-friendly workplace policies.',
      consent: true
    };

    await saveResponse(tempResponse);
  }
}
