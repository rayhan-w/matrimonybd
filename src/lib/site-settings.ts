export interface FaqEntry {
  q_en: string;
  a_en: string;
  q_bn: string;
  a_bn: string;
}

export interface SiteSettings {
  brand_name_en: string;
  brand_name_bn: string;
  brand_tagline_en: string;
  brand_tagline_bn: string;
  logo_url: string;
  primary_color: string;
  primary_dark_color: string;

  hero_badge_en: string;
  hero_badge_bn: string;
  hero_title_prefix_en: string;
  hero_title_highlight_en: string;
  hero_title_suffix_en: string;
  hero_title_prefix_bn: string;
  hero_title_highlight_bn: string;
  hero_title_suffix_bn: string;
  hero_subtitle_en: string;
  hero_subtitle_bn: string;
  hero_cta_create_en: string;
  hero_cta_create_bn: string;
  hero_cta_browse_en: string;
  hero_cta_browse_bn: string;

  stat_1_title: string;
  stat_1_sub_en: string;
  stat_1_sub_bn: string;
  stat_2_title: string;
  stat_2_sub_en: string;
  stat_2_sub_bn: string;
  stat_3_title: string;
  stat_3_sub_en: string;
  stat_3_sub_bn: string;

  footer_about_en: string;
  footer_about_bn: string;
  office_address_en: string;
  office_address_bn: string;
  helpline: string;
  support_email: string;
  copyright_text: string;
  facebook_url: string;
  youtube_url: string;
  instagram_url: string;

  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  seo_og_image: string;
  seo_canonical_url: string;
  seo_google_verification: string;
  seo_robots_index: string;

  faqs: FaqEntry[];
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brand_name_en: "Marital Bond",
  brand_name_bn: "ম্যারিটাল বন্ড",
  brand_tagline_en: "Verified Matchmaking BD",
  brand_tagline_bn: "বিশ্বস্ত ম্যাচমেকিং প্ল্যাটফর্ম",
  logo_url: "/logo.jpg",
  primary_color: "#FF4D8D",
  primary_dark_color: "#E63977",

  hero_badge_en: "Bangladesh's Trusted Verification-First Matrimony",
  hero_badge_bn: "বাংলাদেশের বিশ্বস্ত ভেরিফায়েড ম্যাট্রিমনি প্ল্যাটফর্ম",
  hero_title_prefix_en: "Find Your",
  hero_title_highlight_en: "Suitable Life Partner",
  hero_title_suffix_en: "with Confidence & Privacy",
  hero_title_prefix_bn: "পছন্দের",
  hero_title_highlight_bn: "যোগ্য জীবনসঙ্গী",
  hero_title_suffix_bn: "খুঁজুন সম্পূর্ণ নিরাপত্তায়",
  hero_subtitle_en:
    "Connect directly with verified brides, grooms, and families across Bangladesh. Protected photos, NID & Face verification, and transparent matchmaking packages.",
  hero_subtitle_bn:
    "বাংলাদেশ ও প্রবাসের ভেরিফায়েড পাত্র-পাত্রী এবং পরিবারের সাথে সরাসরি যোগাযোগ করুন। ছবি সুরক্ষা, এনআইডি ও ফেস ভেরিফিকেশন এবং সহজ প্যাকেজ সুবিধা।",
  hero_cta_create_en: "Create Free Biodata",
  hero_cta_create_bn: "ফ্রি বায়োডাটা তৈরি করুন",
  hero_cta_browse_en: "Browse Verified Profiles",
  hero_cta_browse_bn: "ভেরিফায়েড প্রোফাইল দেখুন",

  stat_1_title: "NID + Face",
  stat_1_sub_en: "Face & NID Verified",
  stat_1_sub_bn: "ফেস ও এনআইডি ভেরিফায়েড",
  stat_2_title: "64 Districts",
  stat_2_sub_en: "Trusted by Families",
  stat_2_sub_bn: "পরিবারগুলোর আস্থা",
  stat_3_title: "Privacy First",
  stat_3_sub_en: "100% Contact Privacy",
  stat_3_sub_bn: "১০০% নম্বর প্রাইভেসি",

  footer_about_en:
    "Marital Bond is a verification-first Bangladeshi matchmaking platform connecting families safely and respectfully.",
  footer_about_bn:
    "ম্যারিটাল বন্ড একটি নিরাপদ ও ভেরিফায়েড বাংলাদেশি ম্যাট্রিমনি প্ল্যাটফর্ম, যা পরিবারগুলোকে সম্মানের সাথে যুক্ত করে।",
  office_address_en: "Bhimbazar, Gazipur Sadar, Gazipur",
  office_address_bn: "ভীমবাজার, গাজীপুর সদর, গাজীপুর",
  helpline: "01711704004",
  support_email: "hr11704004@gmail.com",
  copyright_text: "All rights reserved.",
  facebook_url: "",
  youtube_url: "",
  instagram_url: "",

  seo_title: "Marital Bond — পাত্র/পাত্রীর সাথে সরাসরি যোগাযোগের বিশ্বস্ত মাধ্যম",
  seo_description:
    "Bangladesh's trusted verification-first matrimonial & matchmaking platform with NID & phone call verification, protected photos, and transparent packages.",
  seo_keywords:
    "Marital Bond, maritalbond, Bangladesh matrimony, verified biodata, Muslim matrimony Bangladesh, Hindu matrimony Bangladesh, bride groom BD",
  seo_og_image: "",
  seo_canonical_url: "https://matrimonybd.vercel.app",
  seo_google_verification: "",
  seo_robots_index: "index,follow",

  faqs: [
    {
      q_en: "Can parents or guardians manage a biodata on behalf of their son or daughter?",
      a_en: "Yes. During registration you can select Self, Parents, Guardian, or Sibling as the profile manager.",
      q_bn: "বাবা-মা বা অভিভাবক কি সন্তানের হয়ে বায়োডাটা পরিচালনা করতে পারবেন?",
      a_bn: "হ্যাঁ, রেজিস্ট্রেশনের সময় আপনি Self, Parents, Guardian বা Sibling নির্বাচন করতে পারবেন।",
    },
    {
      q_en: "How does contact privacy work?",
      a_en: "Phone numbers and emails are always hidden on public biodatas. Only members who unlock your contact or have an accepted mutual interest can view them.",
      q_bn: "ফোন নম্বর ও ছবির প্রাইভেসি কীভাবে কাজ করে?",
      a_bn: "পাবলিক বায়োডাটায় ফোন নম্বর ও ইমেইল সবসময় গোপন থাকে। শুধুমাত্র কন্টাক্ট আনলক করলে অথবা ইন্টারেস্ট অ্যাকসেপ্ট হলে তা দেখা যায়।",
    },
    {
      q_en: "What is the difference between Interests and Contacts?",
      a_en: "Sending an Interest lets the other person know you want to connect. Unlocking a Contact immediately reveals their guardian/direct phone number and email.",
      q_bn: "ইন্টারেস্ট এবং কন্টাক্টের মধ্যে পার্থক্য কী?",
      a_bn: "ইন্টারেস্ট পাঠালে অপর পক্ষ আপনার প্রস্তাব দেখতে পান। আর কন্টাক্ট আনলক করলে সরাসরি ফোন নম্বর ও ইমেইল সাথে সাথে দেখা যায়।",
    },
    {
      q_en: "How do Face and NID verification work?",
      a_en: "From your Dashboard Verification Center, you can submit your phone verification, NID number, and selfie verification to earn trust badges.",
      q_bn: "ফেস ও এনআইডি ভেরিফিকেশন কীভাবে করবো?",
      a_bn: "ড্যাশবোর্ডের ভেরিফিকেশন সেন্টার থেকে ফোন, এনআইডি নম্বর এবং সেলফি ভেরিফিকেশন জমা দিলেই ব্যাজ যুক্ত হয়ে যাবে।",
    },
  ],
};
