import React, { useState, useEffect } from 'react';
import { 
  Bar, 
  Pie, 
  Line 
} from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { 
  getResponses, 
  deleteResponse, 
  type SurveyResponse,
  seedDemoDataIfEmpty,
  clearAllResponses
} from '../db/indexedDB';
import * as XLSX from 'xlsx';
import { 
  Download, 
  Search, 
  Filter, 
  Trash2, 
  Eye, 
  Users, 
  Heart, 
  TrendingDown, 
  Home, 
  Map, 
  Calendar,
  X,
  Plus,
  RefreshCw,
  Info
} from 'lucide-react';

const KERALA_DISTRICTS = [
  'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam', 
  'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram', 
  'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'
];


ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface AdminDashboardProps {
  onNavigateToForm: () => void;
}

export default function AdminDashboard({ onNavigateToForm }: AdminDashboardProps) {
  const [responses, setResponses] = useState<SurveyResponse[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedResponse, setSelectedResponse] = useState<SurveyResponse | null>(null);

  // Filters State
  const [filterAgeMin, setFilterAgeMin] = useState<string>('');
  const [filterAgeMax, setFilterAgeMax] = useState<string>('');
  const [filterGender, setFilterGender] = useState<string>('');
  const [filterDistrict, setFilterDistrict] = useState<string>('');
  const [filterMaritalStatus, setFilterMaritalStatus] = useState<string>('');
  const [filterIncome, setFilterIncome] = useState<string>('');
  const [filterEducation, setFilterEducation] = useState<string>('');

  // Fetch responses
  const fetchResponses = async () => {
    setLoading(true);
    try {
      // Ensure there is some data for illustration on first load
      await seedDemoDataIfEmpty();
      const data = await getResponses();
      setResponses(data.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResponses();
  }, []);

  const handleSeedMoreData = async () => {
    setLoading(true);
    localStorage.removeItem('kerala_survey_draft');
    // Save current responses count, clear and seed fresh
    const districts = [
      'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam', 
      'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram', 
      'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'
    ];
    const genders = ['Male', 'Female', 'Other'];
    const educations = ['High School', 'Higher Secondary', 'Graduate', 'Post Graduate', 'Doctorate', 'Vocational'];
    const occupations = ['Government Service', 'Private Sector', 'Self-Employed', 'Student', 'Unemployed', 'Homemaker'];
    const incomes = ['Under ₹15,000', '₹15,000 - ₹30,000', '₹30,000 - ₹50,000', '₹50,000 - ₹1,00,000', 'Above ₹1,00,000'];
    const religions = ['Hinduism', 'Christianity', 'Islam', 'Other'];
    
    // Add 10 randomized responses
    for (let i = 0; i < 10; i++) {
      const isMarried = Math.random() > 0.4;
      const age = Math.floor(Math.random() * 22) + 21; // 21 to 43
      const timestamp = new Date(Date.now() - Math.random() * 10 * 24 * 60 * 60 * 1000).toISOString();
      const delayMarriageReasons = !isMarried ? ['Career', 'Financial Issues', 'Personal Freedom'].slice(0, Math.floor(Math.random() * 2) + 1) : undefined;
      
      const res: SurveyResponse = {
        id: `RES-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`,
        timestamp,
        synced: false,
        name: Math.random() > 0.7 ? `Seeded Respondent ${responses.length + i + 1}` : undefined,
        age,
        gender: genders[Math.floor(Math.random() * genders.length)],
        district: districts[Math.floor(Math.random() * districts.length)],
        urbanRural: Math.random() > 0.5 ? 'Urban' : 'Rural',
        education: educations[Math.floor(Math.random() * educations.length)],
        occupation: occupations[Math.floor(Math.random() * occupations.length)],
        income: incomes[Math.floor(Math.random() * incomes.length)],
        religion: religions[Math.floor(Math.random() * religions.length)],
        familyType: Math.random() > 0.3 ? 'Nuclear' : 'Joint',
        maritalStatus: isMarried ? 'Married' : 'Unmarried',
        
        ageAtMarriage: isMarried ? Math.floor(Math.random() * 6) + 22 : undefined,
        marriageType: isMarried ? (Math.random() > 0.5 ? 'Love Marriage' : 'Arranged Marriage') : undefined,
        yearsMarried: isMarried ? Math.max(1, age - 25) : undefined,
        numChildren: isMarried ? Math.floor(Math.random() * 3) : undefined,
        plannedFamilySize: isMarried ? Math.floor(Math.random() * 2) + 1 : undefined,
        wantMoreChildren: isMarried ? (Math.random() > 0.5 ? 'Yes' : 'No') : undefined,
        
        wishToMarry: !isMarried ? 'Yes' : undefined,
        preferredMarriageAge: !isMarried ? 28 : undefined,
        delayMarriageReasons,

        siblingsCount: Math.floor(Math.random() * 3) + 1,
        fatherSiblingsCount: Math.floor(Math.random() * 4) + 2,
        motherSiblingsCount: Math.floor(Math.random() * 4) + 2,
        grandparentsChildrenCount: Math.floor(Math.random() * 6) + 4,
        familyPreference: Math.random() > 0.85 ? 'Large Family' : 'Small Family',

        opinions: {
          financiallyExpensive: Math.floor(Math.random() * 2) + 4,
          educationCosts: Math.floor(Math.random() * 2) + 4,
          healthcareInfluence: Math.floor(Math.random() * 3) + 3,
          housingCosts: Math.floor(Math.random() * 3) + 3,
          careerGrowthImportant: Math.floor(Math.random() * 2) + 4,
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
        healthConcernsInfluence: Math.random() > 0.8 ? 'Yes' : 'No',
        healthReasons: Math.random() > 0.8 ? ['Work-life balance', 'Mental health'] : [],
        financialConcerns: ['Cost of Living', 'Inflation', 'School Fees'],
        socialMentalReasons: ['Career goals', 'Personal freedom'],
        govSupportRatings: {
          govProvidesEnough: Math.floor(Math.random() * 3) + 1,
          betterChildcarePolicies: Math.floor(Math.random() * 2) + 4,
          moreMaternityBenefits: Math.floor(Math.random() * 2) + 4,
          morePaternityLeave: Math.floor(Math.random() * 3) + 3,
          betterEducationSubsidies: Math.floor(Math.random() * 2) + 4,
        },
        whyBirthRateDecreasing: 'Economic burden and desire for high personal standards of living.',
        whatCouldEncourageCouples: 'More government subsidies for childcare.',
        consent: true
      };
      await deleteResponse(res.id); // Guard
      const { saveResponse } = await import('../db/indexedDB');
      await saveResponse(res);
    }
    await fetchResponses();
  };

  const handleClearAll = async () => {
    setLoading(true);
    try {
      await clearAllResponses();
      await fetchResponses();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this response? This action is permanent.')) {
      try {
        await deleteResponse(id);
        fetchResponses();
        if (selectedResponse?.id === id) {
          setSelectedResponse(null);
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Filtered responses computed property
  const filteredResponses = responses.filter((res) => {
    // Search filter
    if (searchTerm.trim() !== '') {
      const s = searchTerm.toLowerCase();
      const nameMatch = res.name?.toLowerCase().includes(s);
      const districtMatch = res.district.toLowerCase().includes(s);
      const occupationMatch = res.occupation.toLowerCase().includes(s);
      const opinionMatch = res.whyBirthRateDecreasing.toLowerCase().includes(s) || res.whatCouldEncourageCouples.toLowerCase().includes(s);
      
      if (!nameMatch && !districtMatch && !occupationMatch && !opinionMatch) {
        return false;
      }
    }

    // Age filter
    if (filterAgeMin && res.age < parseInt(filterAgeMin)) return false;
    if (filterAgeMax && res.age > parseInt(filterAgeMax)) return false;

    // Gender filter
    if (filterGender && res.gender !== filterGender) return false;

    // District filter
    if (filterDistrict && res.district !== filterDistrict) return false;

    // Marital status filter
    if (filterMaritalStatus && res.maritalStatus !== filterMaritalStatus) return false;

    // Income filter
    if (filterIncome && res.income !== filterIncome) return false;

    // Education filter
    if (filterEducation && res.education !== filterEducation) return false;

    return true;
  });

  const clearAllFilters = () => {
    setFilterAgeMin('');
    setFilterAgeMax('');
    setFilterGender('');
    setFilterDistrict('');
    setFilterMaritalStatus('');
    setFilterIncome('');
    setFilterEducation('');
    setSearchTerm('');
  };

  // Metrics Calculation
  const totalCount = filteredResponses.length;
  
  const marriedResponses = filteredResponses.filter(r => r.maritalStatus === 'Married');
  
  // Average Age at Marriage
  const avgMarriageAge = marriedResponses.length > 0
    ? (marriedResponses.reduce((sum, r) => sum + (r.ageAtMarriage || 0), 0) / marriedResponses.length).toFixed(1)
    : 'N/A';

  // Average Number of Children
  const avgChildren = marriedResponses.length > 0
    ? (marriedResponses.reduce((sum, r) => sum + (r.numChildren !== undefined ? r.numChildren : 0), 0) / marriedResponses.length).toFixed(1)
    : 'N/A';

  // Urban Percentage
  const urbanCount = filteredResponses.filter(r => r.urbanRural === 'Urban').length;
  const urbanPercent = totalCount > 0 ? ((urbanCount / totalCount) * 100).toFixed(0) : '0';

  // Average Age of respondents
  const avgAge = totalCount > 0
    ? (filteredResponses.reduce((sum, r) => sum + r.age, 0) / totalCount).toFixed(1)
    : 'N/A';

  // Excel Export
  const exportToExcel = () => {
    if (filteredResponses.length === 0) {
      alert('No data available to export.');
      return;
    }

    const dataToExport = filteredResponses.map(r => ({
      'Response ID': r.id,
      'Timestamp': r.timestamp,
      'Name': r.name || 'Anonymous',
      'Age': r.age,
      'Gender': r.gender,
      'District': r.district,
      'Area Profile': r.urbanRural,
      'Education': r.education,
      'Occupation': r.occupation,
      'Income Bracket': r.income,
      'Religion': r.religion || 'Not Stated',
      'Family Type': r.familyType,
      'Marital Status': r.maritalStatus,
      'Age at Marriage': r.ageAtMarriage || '',
      'Marriage Type': r.marriageType || '',
      'Years Married': r.yearsMarried || '',
      'Number of Children': r.numChildren !== undefined ? r.numChildren : '',
      'Planned Family Size': r.plannedFamilySize || '',
      'Want More Children': r.wantMoreChildren || '',
      'Wish to Marry': r.wishToMarry || '',
      'Preferred Marriage Age': r.preferredMarriageAge || '',
      'Delay Marriage Reasons': r.delayMarriageReasons?.join(', ') || '',
      'Siblings Count': r.siblingsCount,
      'Father Siblings Count': r.fatherSiblingsCount,
      'Mother Siblings Count': r.motherSiblingsCount,
      'Grandparents Children Count': r.grandparentsChildrenCount,
      'Family Size Preference': r.familyPreference,
      
      // Opinions (Likerts)
      'Op: Financially Expensive': r.opinions.financiallyExpensive,
      'Op: Education Costs': r.opinions.educationCosts,
      'Op: Healthcare Influences': r.opinions.healthcareInfluence,
      'Op: Housing Costs': r.opinions.housingCosts,
      'Op: Career Growth Over Kids': r.opinions.careerGrowthImportant,
      'Op: Career Before Motherhood': r.opinions.womenEstablishCareer,
      'Op: Raising Kids Stressful': r.opinions.raisingChildrenStressful,
      'Op: More Than Two Kids Hard': r.opinions.moreThanTwoDifficult,
      'Op: Gov Support Insufficient': r.opinions.govSupportInsufficient,
      'Op: Modern Lifestyle Smaller Fam': r.opinions.modernLifestyleSmaller,
      'Op: Quality of Life Over Size': r.opinions.qualityOverSize,
      'Op: Environmental Concerns': r.opinions.environmentalConcerns,
      'Op: Worry Future Fin Stability': r.opinions.futureFinancialStabilityWorry,
      'Op: One Child Enough': r.opinions.oneChildEnough,
      'Op: Late Marriages': r.opinions.marriageHappeningLater,
      
      'Health Concerns Influencing': r.healthConcernsInfluence,
      'Health Reasons': r.healthReasons?.join(', ') || '',
      'Financial Concerns': r.financialConcerns.join(', '),
      'Social & Mental Factors': r.socialMentalReasons.join(', '),
      
      // Gov support (Likerts)
      'Gov: Support Enough': r.govSupportRatings.govProvidesEnough,
      'Gov: Childcare Policy Encourages': r.govSupportRatings.betterChildcarePolicies,
      'Gov: More Maternity Benefit': r.govSupportRatings.moreMaternityBenefits,
      'Gov: More Paternity Leave': r.govSupportRatings.morePaternityLeave,
      'Gov: Better Educ Subsidies': r.govSupportRatings.betterEducationSubsidies,
      
      'Opin: Why Birth Rate Declining': r.whyBirthRateDecreasing,
      'Opin: What Could Encourage': r.whatCouldEncourageCouples,
      'Suggestions': r.additionalSuggestions || '',
      'Consent': r.consent ? 'Yes' : 'No'
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Survey Responses');
    XLSX.writeFile(workbook, 'Kerala_Birth_Survey_Data.xlsx');
  };

  // CSV Export
  const exportToCSV = () => {
    if (filteredResponses.length === 0) {
      alert('No data available to export.');
      return;
    }

    const headers = [
      'Response ID', 'Timestamp', 'Name', 'Age', 'Gender', 'District', 'Area Profile', 
      'Education', 'Occupation', 'Income Bracket', 'Religion', 'Family Type', 'Marital Status',
      'Age at Marriage', 'Marriage Type', 'Number of Children', 'Planned Family Size', 
      'Want More Children', 'Delay Marriage Reasons', 'Siblings Count', 'Family Size Preference', 
      'Why Birth Rate Decreasing', 'What Could Encourage Couples'
    ];

    const csvRows = [headers.join(',')];

    for (const r of filteredResponses) {
      const row = [
        r.id,
        r.timestamp,
        `"${(r.name || 'Anonymous').replace(/"/g, '""')}"`,
        r.age,
        r.gender,
        r.district,
        r.urbanRural,
        r.education,
        r.occupation,
        r.income,
        `"${(r.religion || 'Not Stated').replace(/"/g, '""')}"`,
        r.familyType,
        r.maritalStatus,
        r.ageAtMarriage || '',
        r.marriageType || '',
        r.numChildren !== undefined ? r.numChildren : '',
        r.plannedFamilySize || '',
        r.wantMoreChildren || '',
        `"${(r.delayMarriageReasons || []).join('; ').replace(/"/g, '""')}"`,
        r.siblingsCount,
        r.familyPreference,
        `"${r.whyBirthRateDecreasing.replace(/"/g, '""')}"`,
        `"${r.whatCouldEncourageCouples.replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(','));
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'Kerala_Birth_Survey_Data.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Chart Data Preparation ---

  // 1. Gender distribution Chart (Pie)
  const genderCounts: Record<string, number> = { Male: 0, Female: 0, Other: 0 };
  filteredResponses.forEach(r => {
    if (genderCounts[r.gender] !== undefined) genderCounts[r.gender]++;
  });
  
  const genderChartData = {
    labels: Object.keys(genderCounts),
    datasets: [{
      data: Object.values(genderCounts),
      backgroundColor: ['#3b82f6', '#ec4899', '#8b5cf6'],
      borderWidth: 0
    }]
  };

  // 2. Age distribution (Bar)
  const ageBrackets = { '18-24': 0, '25-29': 0, '30-34': 0, '35-39': 0, '40+': 0 };
  filteredResponses.forEach(r => {
    if (r.age <= 24) ageBrackets['18-24']++;
    else if (r.age <= 29) ageBrackets['25-29']++;
    else if (r.age <= 34) ageBrackets['30-34']++;
    else if (r.age <= 39) ageBrackets['35-39']++;
    else ageBrackets['40+']++;
  });

  const ageChartData = {
    labels: Object.keys(ageBrackets),
    datasets: [{
      label: 'Respondents',
      data: Object.values(ageBrackets),
      backgroundColor: '#60a5fa',
      borderRadius: 6
    }]
  };

  // 3. Urban vs Rural (Pie)
  const areaCounts = { Urban: 0, Rural: 0 };
  filteredResponses.forEach(r => {
    if (r.urbanRural === 'Urban') areaCounts.Urban++;
    if (r.urbanRural === 'Rural') areaCounts.Rural++;
  });

  const areaChartData = {
    labels: ['Urban', 'Rural'],
    datasets: [{
      data: [areaCounts.Urban, areaCounts.Rural],
      backgroundColor: ['#2563eb', '#10b981'],
      borderWidth: 0
    }]
  };

  // 4. Married vs Unmarried (Pie)
  const maritalCounts = { Married: 0, Unmarried: 0, Divorced: 0, Widowed: 0 };
  filteredResponses.forEach(r => {
    if (maritalCounts[r.maritalStatus as keyof typeof maritalCounts] !== undefined) {
      maritalCounts[r.maritalStatus as keyof typeof maritalCounts]++;
    }
  });

  const maritalChartData = {
    labels: Object.keys(maritalCounts),
    datasets: [{
      data: Object.values(maritalCounts),
      backgroundColor: ['#3b82f6', '#f59e0b', '#ef4444', '#6b7280'],
      borderWidth: 0
    }]
  };

  // 5. Top Financial Reasons (Horizontal Bar)
  const financialCounts: Record<string, number> = {};
  filteredResponses.forEach(r => {
    r.financialConcerns.forEach(c => {
      financialCounts[c] = (financialCounts[c] || 0) + 1;
    });
  });
  const sortedFinancial = Object.entries(financialCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const financialChartData = {
    labels: sortedFinancial.map(x => x[0]),
    datasets: [{
      label: 'Mentions',
      data: sortedFinancial.map(x => x[1]),
      backgroundColor: '#f87171',
      borderRadius: 4
    }]
  };

  // 6. Top Social Reasons (Horizontal Bar)
  const socialCounts: Record<string, number> = {};
  filteredResponses.forEach(r => {
    r.socialMentalReasons.forEach(s => {
      socialCounts[s] = (socialCounts[s] || 0) + 1;
    });
  });
  const sortedSocial = Object.entries(socialCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const socialChartData = {
    labels: sortedSocial.map(x => x[0]),
    datasets: [{
      label: 'Mentions',
      data: sortedSocial.map(x => x[1]),
      backgroundColor: '#fbbf24',
      borderRadius: 4
    }]
  };

  // 7. Top Health Reasons (Horizontal Bar)
  const healthCounts: Record<string, number> = {};
  filteredResponses.forEach(r => {
    if (r.healthReasons) {
      r.healthReasons.forEach(h => {
        healthCounts[h] = (healthCounts[h] || 0) + 1;
      });
    }
  });
  const sortedHealth = Object.entries(healthCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const healthChartData = {
    labels: sortedHealth.map(x => x[0]),
    datasets: [{
      label: 'Mentions',
      data: sortedHealth.map(x => x[1]),
      backgroundColor: '#34d399',
      borderRadius: 4
    }]
  };

  // 8. Trend over time (Line)
  const dateCounts: Record<string, number> = {};
  filteredResponses.forEach(r => {
    const d = new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    dateCounts[d] = (dateCounts[d] || 0) + 1;
  });

  const sortedDates = Object.keys(dateCounts).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  const lineChartData = {
    labels: sortedDates,
    datasets: [{
      label: 'Submissions',
      data: sortedDates.map(d => dateCounts[d]),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.3,
      fill: true
    }]
  };

  // --- Kerala District Heat Map Density ---
  const districtCounts: Record<string, number> = {};
  const districtTotalChildren: Record<string, { sum: number, count: number }> = {};
  
  KERALA_DISTRICTS.forEach(d => {
    districtCounts[d] = 0;
    districtTotalChildren[d] = { sum: 0, count: 0 };
  });

  filteredResponses.forEach(r => {
    if (districtCounts[r.district] !== undefined) {
      districtCounts[r.district]++;
    }
    if (r.maritalStatus === 'Married' && r.numChildren !== undefined) {
      districtTotalChildren[r.district].sum += r.numChildren;
      districtTotalChildren[r.district].count++;
    }
  });

  const maxDistrictCount = Math.max(...Object.values(districtCounts), 1);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 md:py-10 space-y-6 md:space-y-8">
      
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold font-heading text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <TrendingDown className="text-blue-600 dark:text-blue-500" /> Academic Researchers' Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time analytics for birth rate decline factors in Kerala.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={onNavigateToForm}
            className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2.5 px-4 rounded-xl shadow hover:shadow-none transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} /> Fill Survey
          </button>
          
          <button
            type="button"
            onClick={handleSeedMoreData}
            className="flex-1 sm:flex-none bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} /> Add 10 Seed Records
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="flex-1 sm:flex-none bg-red-100 dark:bg-red-800 hover:bg-red-200 dark:hover:bg-red-750 text-red-700 dark:text-red-200 text-xs font-semibold py-2.5 px-4 rounded-xl border border-red-200 dark:border-red-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer ml-2"
          >
            <Trash2 size={13} /> Clear All Data
          </button>
        </div>
      </div>

      {/* Advanced Search & Filtering Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Filter className="text-blue-600" size={16} />
          <h2 className="text-sm font-bold text-slate-850 dark:text-slate-200 uppercase tracking-wider">Search & Filters</h2>
          {(filterAgeMin || filterAgeMax || filterGender || filterDistrict || filterMaritalStatus || filterIncome || filterEducation || searchTerm) && (
            <button
              onClick={clearAllFilters}
              className="ml-auto text-[11px] font-semibold text-red-500 hover:text-red-600 transition-all flex items-center gap-1 cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {/* Search Box */}
          <div className="col-span-2 relative">
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Search responses</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 text-slate-400" size={14} />
              <input
                type="text"
                placeholder="Search by keywords, occupation, comments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-800 dark:text-slate-100 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>

          {/* Age range */}
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Age Range</label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                placeholder="Min"
                value={filterAgeMin}
                onChange={(e) => setFilterAgeMin(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
              />
              <span className="text-slate-400 text-[10px]">to</span>
              <input
                type="number"
                placeholder="Max"
                value={filterAgeMax}
                onChange={(e) => setFilterAgeMax(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          {/* Gender */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Gender</label>
            <select
              value={filterGender}
              onChange={(e) => setFilterGender(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-850 dark:text-slate-200 focus:outline-none"
            >
              <option value="">All</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* District */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">District</label>
            <select
              value={filterDistrict}
              onChange={(e) => setFilterDistrict(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-850 dark:text-slate-200 focus:outline-none"
            >
              <option value="">All Districts</option>
              {KERALA_DISTRICTS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Marital Status */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Marital Status</label>
            <select
              value={filterMaritalStatus}
              onChange={(e) => setFilterMaritalStatus(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-850 dark:text-slate-200 focus:outline-none"
            >
              <option value="">All</option>
              <option value="Married">Married</option>
              <option value="Unmarried">Unmarried</option>
              <option value="Divorced">Divorced</option>
              <option value="Widowed">Widowed</option>
            </select>
          </div>

          {/* Income Bracket */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Income Level</label>
            <select
              value={filterIncome}
              onChange={(e) => setFilterIncome(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-850 dark:text-slate-200 focus:outline-none"
            >
              <option value="">All Incomes</option>
              <option value="Under ₹15,000">Under ₹15,000</option>
              <option value="₹15,000 - ₹30,000">₹15,000 - ₹30,000</option>
              <option value="₹30,000 - ₹50,000">₹30,000 - ₹50,000</option>
              <option value="₹50,000 - ₹1,00,000">₹50,000 - ₹1,00,000</option>
              <option value="Above ₹1,00,000">Above ₹1,00,000</option>
            </select>
          </div>

          {/* Education Level */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Education</label>
            <select
              value={filterEducation}
              onChange={(e) => setFilterEducation(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-850 dark:text-slate-200 focus:outline-none"
            >
              <option value="">All</option>
              <option value="High School">Below 10th / High School</option>
              <option value="Higher Secondary">Higher Secondary (12th)</option>
              <option value="Vocational">Vocational Diploma</option>
              <option value="Graduate">Bachelor Degree (Graduate)</option>
              <option value="Post Graduate">Master Degree (PG)</option>
              <option value="Doctorate">Doctorate (PhD / Prof)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4.5 rounded-2xl shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Total Responses</span>
            <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 leading-tight">{totalCount}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4.5 rounded-2xl shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
            <Heart size={20} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Avg Marriage Age</span>
            <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 leading-tight">{avgMarriageAge}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4.5 rounded-2xl shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-pink-50 dark:bg-pink-950 text-pink-600 rounded-xl flex items-center justify-center shrink-0">
            <TrendingDown size={20} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Avg Children</span>
            <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 leading-tight">{avgChildren}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4.5 rounded-2xl shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-xl flex items-center justify-center shrink-0">
            <Home size={20} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Urban Profile</span>
            <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 leading-tight">{urbanPercent}%</span>
          </div>
        </div>

        <div className="col-span-2 md:col-span-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4.5 rounded-2xl shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-violet-50 dark:bg-violet-950 text-violet-600 rounded-xl flex items-center justify-center shrink-0">
            <Calendar size={20} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Avg Respondent Age</span>
            <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 leading-tight">{avgAge}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-150 rounded-2xl">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading research statistics...</p>
        </div>
      ) : totalCount === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl">
          <Info size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-base font-semibold text-slate-700 dark:text-slate-350">No survey responses match the filters.</p>
          <button 
            onClick={clearAllFilters}
            className="text-xs text-blue-600 font-semibold mt-1"
          >
            Clear current filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Charts Panel (2 Cols on Desktop) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Chart Block 1: Demographic Overviews */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Gender Distribution Pie */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
                <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Gender Distribution</h3>
                <div className="h-48 flex items-center justify-center">
                  <Pie 
                    data={genderChartData} 
                    options={{ 
                      responsive: true, 
                      maintainAspectRatio: false, 
                      plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } } } 
                    }} 
                  />
                </div>
              </div>

              {/* Age Bracket Distribution Bar */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
                <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Age Profile</h3>
                <div className="h-48">
                  <Bar 
                    data={ageChartData} 
                    options={{ 
                      responsive: true, 
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
                    }} 
                  />
                </div>
              </div>

              {/* Urban vs Rural Pie */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
                <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Location Settings (Urban / Rural)</h3>
                <div className="h-48 flex items-center justify-center">
                  <Pie 
                    data={areaChartData} 
                    options={{ 
                      responsive: true, 
                      maintainAspectRatio: false, 
                      plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } } } 
                    }} 
                  />
                </div>
              </div>

              {/* Marital Status Pie */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
                <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Marital Profile</h3>
                <div className="h-48 flex items-center justify-center">
                  <Pie 
                    data={maritalChartData} 
                    options={{ 
                      responsive: true, 
                      maintainAspectRatio: false, 
                      plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } } } 
                    }} 
                  />
                </div>
              </div>

            </div>

            {/* Chart Block 2: Key Survey Drivers */}
            <div className="grid grid-cols-1 gap-6">
              
              {/* Timeline Trend Line Chart */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
                <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Survey Timeline Trend</h3>
                <div className="h-56">
                  <Line 
                    data={lineChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
                    }}
                  />
                </div>
              </div>

              {/* Top Financial reasons */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
                <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Top Financial Concerns</h3>
                <div className="h-56">
                  <Bar
                    data={financialChartData}
                    options={{
                      indexAxis: 'y',
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Top Social Reasons */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Top Social & Mental Factors</h3>
                  <div className="h-52">
                    <Bar
                      data={socialChartData}
                      options={{
                        indexAxis: 'y',
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
                      }}
                    />
                  </div>
                </div>

                {/* Top Health Reasons */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Top Health Concerns</h3>
                  <div className="h-52">
                    <Bar
                      data={healthChartData}
                      options={{
                        indexAxis: 'y',
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
                      }}
                    />
                  </div>
                </div>
              </div>

            </div>

          </div>

          {/* District Density Heat Map list & Map simulation sidebar (1 Col) */}
          <div className="space-y-6">
            
            {/* District list heat density */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
              <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                <Map size={14} className="text-blue-600" /> District-wise response rate
              </h3>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mb-4">
                Click a district to filter the dashboard details.
              </p>

              {/* Clickable interactive list of Kerala Districts */}
              <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                {KERALA_DISTRICTS.map((dist) => {
                  const count = districtCounts[dist] || 0;
                  const ratio = count / maxDistrictCount;
                  const isActive = filterDistrict === dist;
                  
                  // Children average
                  const childrenInfo = districtTotalChildren[dist];
                  const avgKids = childrenInfo.count > 0 ? (childrenInfo.sum / childrenInfo.count).toFixed(1) : '0';

                  // Heat color calculation
                  let barColor = 'bg-slate-200 dark:bg-slate-700';
                  if (count > 0) {
                    if (ratio > 0.6) barColor = 'bg-blue-600 dark:bg-blue-500';
                    else if (ratio > 0.3) barColor = 'bg-blue-450 dark:bg-blue-400';
                    else barColor = 'bg-blue-300 dark:bg-blue-300';
                  }

                  return (
                    <button
                      key={dist}
                      type="button"
                      onClick={() => setFilterDistrict(isActive ? '' : dist)}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all text-xs cursor-pointer ${
                        isActive
                          ? 'bg-blue-50/70 dark:bg-slate-800 border-blue-500 text-blue-800 dark:text-blue-400 ring-1 ring-blue-500'
                          : 'bg-white dark:bg-slate-900 border-slate-150 dark:border-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold text-slate-800 dark:text-slate-250">{dist}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400">Avg Children: <strong className="text-slate-600 dark:text-slate-400">{avgKids}</strong></span>
                          <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold px-1.5 py-0.5 rounded text-[10px]">{count}</span>
                        </div>
                      </div>
                      
                      {/* Density progress indicator */}
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${barColor} rounded-full transition-all`}
                          style={{ width: `${ratio * 100}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* Responses Table Block */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-5 border-b border-slate-100 dark:border-slate-800 gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-850 dark:text-slate-200 uppercase tracking-wider">Responses Dataset ({filteredResponses.length})</h2>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">List of anonymous survey submittals stored in local database.</p>
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={exportToCSV}
              className="flex-1 sm:flex-none bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold py-2 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 transition-all flex items-center justify-center gap-1 cursor-pointer"
            >
              <Download size={13} /> CSV
            </button>
            <button
              onClick={exportToExcel}
              className="flex-1 sm:flex-none bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold py-2 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 transition-all flex items-center justify-center gap-1 cursor-pointer"
            >
              <Download size={13} /> Excel
            </button>
          </div>
        </div>

        {/* Scrollable table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-850 text-slate-500 border-b border-slate-100 dark:border-slate-800 font-bold">
                <th className="py-3 px-4">Response ID</th>
                <th className="py-3 px-4">Age / Gender</th>
                <th className="py-3 px-4">District</th>
                <th className="py-3 px-4">Education</th>
                <th className="py-3 px-4">Marital Status</th>
                <th className="py-3 px-4">Children</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-slate-700 dark:text-slate-350">
              {filteredResponses.map((res) => (
                <tr 
                  key={res.id} 
                  onClick={() => setSelectedResponse(res)}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 cursor-pointer transition-all"
                >
                  <td className="py-3.5 px-4 font-mono text-[10px] text-slate-500 font-semibold">{res.id}</td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-800 dark:text-slate-250">{res.age}</span> yrs / {res.gender}
                  </td>
                  <td className="py-3.5 px-4 font-medium">{res.district} ({res.urbanRural})</td>
                  <td className="py-3.5 px-4 truncate max-w-[140px]" title={res.education}>{res.education}</td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      res.maritalStatus === 'Married' 
                        ? 'bg-blue-50 dark:bg-blue-950 text-blue-600' 
                        : 'bg-yellow-50 dark:bg-yellow-950 text-yellow-600'
                    }`}>
                      {res.maritalStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold">
                    {res.maritalStatus === 'Married' ? (res.numChildren !== undefined ? res.numChildren : 0) : '-'}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedResponse(res)}
                        className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                        title="View Details"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={(e) => handleDelete(res.id, e)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                        title="Delete Response"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- Response Details Modal Overlay --- */}
      {selectedResponse && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl animate-scaleUp">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center p-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-extrabold font-heading text-slate-850 dark:text-slate-100 text-base">Survey Data Sheet</h3>
                <span className="font-mono text-[10px] text-slate-400">ID: {selectedResponse.id} | Timestamp: {new Date(selectedResponse.timestamp).toLocaleString()}</span>
              </div>
              <button 
                onClick={() => setSelectedResponse(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-slate-750 dark:text-slate-300 text-xs">
              
              {/* Demographic block */}
              <div>
                <h4 className="font-bold text-blue-600 uppercase tracking-wider mb-2.5 text-[10px]">1. Participant Demographics</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 bg-slate-50 dark:bg-slate-850 p-4 rounded-xl">
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Name</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.name || 'Anonymous'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Age / Gender</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.age} Years / {selectedResponse.gender}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">District</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.district} ({selectedResponse.urbanRural})</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Education</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.education}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Occupation</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.occupation}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Monthly Income</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.income}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Religion</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.religion || 'Not Stated'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Family / Marital</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.familyType} Family / {selectedResponse.maritalStatus}</span>
                  </div>
                </div>
              </div>

              {/* Marriage details block */}
              <div>
                <h4 className="font-bold text-blue-600 uppercase tracking-wider mb-2.5 text-[10px]">2. Marriage / Future Marriage Details</h4>
                <div className="bg-slate-50 dark:bg-slate-850 p-4 rounded-xl">
                  {selectedResponse.maritalStatus === 'Married' ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Age at Marriage</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.ageAtMarriage} years</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Marriage Type</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.marriageType}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Years Married</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.yearsMarried} years</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Current Children</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono text-xs">{selectedResponse.numChildren}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Planned Family Size</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono text-xs">{selectedResponse.plannedFamilySize} total children</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Want More Children?</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.wantMoreChildren}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3.5">
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Wish to Marry?</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.wishToMarry}</span>
                      </div>
                      {selectedResponse.wishToMarry === 'Yes' && (
                        <>
                          <div>
                            <span className="block text-[10px] text-slate-400 uppercase font-semibold">Preferred Marriage Age</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.preferredMarriageAge} yrs</span>
                          </div>
                          <div className="col-span-2">
                            <span className="block text-[10px] text-slate-400 uppercase font-semibold">Reasons for Marriage timing/delay</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedResponse.delayMarriageReasons?.join(', ') || 'None selected'}</span>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Family Background block */}
              <div>
                <h4 className="font-bold text-blue-600 uppercase tracking-wider mb-2.5 text-[10px]">3. Family History & Background</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 bg-slate-50 dark:bg-slate-850 p-4 rounded-xl">
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Respondent's Siblings</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-250 font-mono text-xs">{selectedResponse.siblingsCount} siblings</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Father's Siblings</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-250 font-mono text-xs">{selectedResponse.fatherSiblingsCount} siblings</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Mother's Siblings</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-250 font-mono text-xs">{selectedResponse.motherSiblingsCount} siblings</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Grandparents' average kids</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-250 font-mono text-xs">{selectedResponse.grandparentsChildrenCount} children</span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Family Size Preference</span>
                    <span className="font-semibold text-slate-805 dark:text-slate-200">{selectedResponse.familyPreference}</span>
                  </div>
                </div>
              </div>

              {/* Likert opinion block */}
              <div>
                <h4 className="font-bold text-blue-600 uppercase tracking-wider mb-2.5 text-[10px]">4. Opinions on Birth Rate Decline Factors (Rating 1-5)</h4>
                <div className="bg-slate-50 dark:bg-slate-850 p-4 rounded-xl space-y-2">
                  {[
                    { l: 'financiallyExpensive', q: 'Having children is financially expensive' },
                    { l: 'educationCosts', q: 'Education costs discourage having children' },
                    { l: 'healthcareInfluence', q: 'Healthcare expenses influence family planning' },
                    { l: 'housingCosts', q: 'Housing costs affect family size' },
                    { l: 'careerGrowthImportant', q: 'Career growth is more important than having children' },
                    { l: 'womenEstablishCareer', q: 'Women should establish careers before motherhood' },
                    { l: 'raisingChildrenStressful', q: 'Raising children is stressful' },
                    { l: 'moreThanTwoDifficult', q: 'Having more than two children is difficult' },
                    { l: 'govSupportInsufficient', q: 'Government support for families is insufficient' },
                    { l: 'modernLifestyleSmaller', q: 'Modern lifestyle encourages smaller families' },
                    { l: 'qualityOverSize', q: 'People prefer quality of life over larger families' },
                    { l: 'environmentalConcerns', q: 'Environmental concerns influence family planning' },
                    { l: 'futureFinancialStabilityWorry', q: 'Worry about future financial stability' },
                    { l: 'oneChildEnough', q: 'Believe one child is enough' },
                    { l: 'marriageHappeningLater', q: 'Marriage is happening later than previous generations' }
                  ].map((o) => (
                    <div key={o.l} className="flex justify-between items-center text-[11px] py-1 border-b border-slate-100 dark:border-slate-800 last:border-0">
                      <span className="text-slate-600 dark:text-slate-450">{o.q}</span>
                      <span className="font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded text-[10px] font-mono">
                        {selectedResponse.opinions[o.l as keyof typeof selectedResponse.opinions]} / 5
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Health, Finance, Social lists */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-bold text-blue-600 uppercase tracking-wider mb-2 text-[10px]">5. Main Financial Concerns</h4>
                  <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl min-h-[70px]">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {selectedResponse.financialConcerns.join(', ') || 'No financial concerns stated'}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-blue-600 uppercase tracking-wider mb-2 text-[10px]">6. Social & Mental Factors</h4>
                  <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl min-h-[70px]">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {selectedResponse.socialMentalReasons.join(', ') || 'No social factors stated'}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-blue-600 uppercase tracking-wider mb-2 text-[10px]">7. Health Factors</h4>
                  <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl min-h-[70px]">
                    <span className="block text-[10px] text-slate-400 font-semibold mb-1">Health concerns influence decision: {selectedResponse.healthConcernsInfluence}</span>
                    {selectedResponse.healthConcernsInfluence === 'Yes' && (
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Reasons: {selectedResponse.healthReasons?.join(', ') || 'None selected'}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-blue-600 uppercase tracking-wider mb-2 text-[10px]">8. Government Support Ratings</h4>
                  <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl space-y-1 text-[10px]">
                    {[
                      { k: 'govProvidesEnough', t: 'Gov provides enough support' },
                      { k: 'betterChildcarePolicies', t: 'Childcare policies would encourage kids' },
                      { k: 'moreMaternityBenefits', t: 'More maternity benefits needed' },
                      { k: 'morePaternityLeave', t: 'More paternity leave needed' },
                      { k: 'betterEducationSubsidies', t: 'Better education subsidies would help' }
                    ].map(x => (
                      <div key={x.k} className="flex justify-between items-center py-0.5">
                        <span className="text-slate-550">{x.t}</span>
                        <span className="font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-1 rounded font-mono">
                          {selectedResponse.govSupportRatings[x.k as keyof typeof selectedResponse.govSupportRatings]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Open-ended items */}
              <div>
                <h4 className="font-bold text-blue-600 uppercase tracking-wider mb-2 text-[10px]">9. Qualitative / Open-Ended Feedback</h4>
                <div className="space-y-3.5 bg-slate-50 dark:bg-slate-850 p-4.5 rounded-xl">
                  <div>
                    <span className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Why is birth rate decreasing in Kerala?</span>
                    <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3 rounded-lg">{selectedResponse.whyBirthRateDecreasing}</p>
                  </div>
                  
                  <div>
                    <span className="block text-[10px] text-slate-400 font-bold uppercase mb-1">What could encourage young couples to have children?</span>
                    <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3 rounded-lg">{selectedResponse.whatCouldEncourageCouples}</p>
                  </div>

                  {selectedResponse.additionalSuggestions && (
                    <div>
                      <span className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Additional Suggestions</span>
                      <p className="text-slate-850 dark:text-slate-200 font-medium leading-relaxed bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3 rounded-lg">{selectedResponse.additionalSuggestions}</p>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex justify-end gap-2.5">
              <button
                onClick={() => setSelectedResponse(null)}
                className="bg-slate-200 hover:bg-slate-350 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold px-5 py-2.5 rounded-xl transition-all cursor-pointer text-xs"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
