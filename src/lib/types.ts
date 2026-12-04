export type Language = "en" | "bn";

export interface CountryRecord {
  id: number;
  name_en: string;
  name_bn: string;
  code: string;
  dial_code: string;
  phone_placeholder: string;
  divisions: string[];
  districts: string[];
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export type PartnerType = "Channel Partner" | "Divisional Partner" | "Branch Partner";

export interface PartnerRecord {
  id: number;
  partner_code: string;
  name: string;
  partner_type: PartnerType;
  phone: string;
  email: string;
  country: string;
  division: string;
  district: string;
  thana: string;
  is_active: boolean;
  assigned_count?: number;
  created_at: string;
}

export interface PackageRecord {
  id: number;
  slug: string;
  name_en: string;
  name_bn: string;
  duration_days: number;
  price_bdt: number;
  interests_quota: number;
  contacts_quota: number;
  badge_en: string | null;
  badge_bn: string | null;
  features_en: string[];
  features_bn: string[];
  is_popular: boolean;
}

export interface UserPublic {
  id: number;
  email: string;
  phone: string;
  role: string;
  active_package_id: number | null;
  package_name_en?: string | null;
  package_name_bn?: string | null;
  package_expires_at: string | null;
  interests_remaining: number;
  contacts_remaining: number;
  created_at: string;
}

export interface ProfileRecord {
  id: number;
  user_id: number;
  biodata_code: string;
  full_name: string;
  gender: "Groom" | "Bride";
  managed_by: "Self" | "Parents" | "Guardian" | "Sibling";
  date_of_birth: string;
  age: number;
  marital_status: "Never Married" | "Divorced" | "Widowed";
  height: string;
  religion: string;
  sect_caste: string;
  mother_tongue: string;
  country: string;
  division: string;
  district: string;
  thana: string;
  current_city: string;
  hometown: string;
  education_level: string;
  education_detail: string;
  profession: string;
  company_org: string;
  monthly_income: string;
  family_type: string;
  father_occupation: string;
  mother_occupation: string;
  siblings: string;
  about_me: string;
  partner_expectations: string;
  partner_age_min: number;
  partner_age_max: number;
  partner_districts: string;
  avatar_variant: string;
  photo_url: string | null;
  photo_privacy: "public" | "protected";
  phone_verified: boolean;
  nid_verified: boolean;
  face_verified: boolean;
  is_featured: boolean;
  is_suspended?: boolean;
  assigned_partner_id?: number | null;
  assigned_partner?: PartnerRecord | null;
  last_active_at: string;
  created_at: string;
  // Computed per viewer when returned by API
  is_shortlisted?: boolean;
  interest_status?: "pending" | "accepted" | "declined" | null;
  contact_unlocked?: boolean;
  contact_phone?: string | null;
  contact_email?: string | null;
}

export interface InterestItem {
  id: number;
  sender_user_id: number;
  receiver_profile_id: number;
  status: "pending" | "accepted" | "declined";
  note: string;
  created_at: string;
  updated_at: string;
  profile: ProfileRecord;
}

export interface MessageItem {
  id: number;
  sender_user_id: number;
  receiver_user_id: number;
  body: string;
  created_at: string;
}

export const BD_DIVISIONS = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
] as const;

export const BD_DISTRICTS = [
  "Dhaka",
  "Gazipur",
  "Narayanganj",
  "Chattogram",
  "Cox's Bazar",
  "Cumilla",
  "Sylhet",
  "Moulvibazar",
  "Rajshahi",
  "Bogura",
  "Khulna",
  "Jashore",
  "Barishal",
  "Rangpur",
  "Dinajpur",
  "Mymensingh",
  "Tangail",
  "Noakhali",
] as const;

export const BD_THANAS: Record<string, string[]> = {
  Dhaka: [
    "Dhanmondi",
    "Gulshan",
    "Banani",
    "Uttara",
    "Mirpur",
    "Mohammadpur",
    "Motijheel",
    "Badda",
    "Rampura",
    "Khilgaon",
    "Savar",
    "Keraniganj",
  ],
  Gazipur: ["Gazipur Sadar", "Tongi", "Sreepur", "Kaliakair", "Kapasia"],
  Narayanganj: ["Narayanganj Sadar", "Fatullah", "Siddhirganj", "Sonargaon", "Rupganj"],
  Chattogram: ["Kotwali", "Panchlaish", "Khulshi", "Halishahar", "Pahartali", "Patenga", "Agrabad"],
  "Cox's Bazar": ["Cox's Bazar Sadar", "Teknaf", "Ukhiya", "Chakaria", "Ramu"],
  Cumilla: ["Cumilla Sadar", "Daudkandi", "Chandina", "Laksam", "Chauddagram"],
  Sylhet: ["Sylhet Sadar", "Zindabazar", "Beanibazar", "Golapganj", "Biswanath"],
  Moulvibazar: ["Moulvibazar Sadar", "Sreemangal", "Kulaura", "Barlekha"],
  Rajshahi: ["Boalia", "Rajpara", "Motihar", "Shah Makhdum", "Paba"],
  Bogura: ["Bogura Sadar", "Sherpur", "Shibganj", "Dupchanchia"],
  Khulna: ["Khulna Sadar", "Sonadanga", "Khalishpur", "Daulatpur"],
  Jashore: ["Jashore Sadar", "Benapole", "Jhikargachha", "Abhaynagar"],
  Barishal: ["Barishal Sadar", "Bakerganj", "Banaripara", "Mehendiganj"],
  Rangpur: ["Rangpur Sadar", "Mithapukur", "Pirganj", "Badarganj"],
  Dinajpur: ["Dinajpur Sadar", "Birganj", "Parbatipur", "Fulbari"],
  Mymensingh: ["Mymensingh Sadar", "Trishal", "Bhaluka", "Muktagachha"],
  Tangail: ["Tangail Sadar", "Mirzapur", "Madhupur", "Sakhipur"],
  Noakhali: ["Noakhali Sadar", "Begumganj", "Companiganj", "Chatkhil"],
};

export const RELIGIONS = ["Islam", "Hinduism", "Buddhism", "Christianity"] as const;

export const MARITAL_STATUSES = ["Never Married", "Divorced", "Widowed"] as const;

export const EDUCATION_LEVELS = [
  "SSC / HSC",
  "Bachelor's / Honors",
  "MBBS / Engineering",
  "Master's / MBA",
  "PhD / Postdoc",
] as const;
