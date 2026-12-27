import { createContext, useContext, useState } from 'react'

const translations = {
  en: {
    dashboard: 'Dashboard',
    products: 'Products',
    inventory: 'Inventory',
    sales: 'Sales / POS',
    reports: 'Reports',
    suppliers: 'Suppliers',
    branches: 'Branches',
    activity: 'Activity',
    settings: 'Settings',
    aiChat: 'AI Assistant',
    logout: 'Logout',
    login: 'Login',
    register: 'Register',
    welcome: 'Welcome back',
    totalProducts: 'Total Products',
    salesToday: 'Sales Today',
    lowStock: 'Low Stock',
    monthlyRevenue: 'Monthly Revenue',
    addProduct: 'Add Product',
    search: 'Search...',
    save: 'Save',
    cancel: 'Cancel',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    language: 'Language',
  },
  bn: {
    dashboard: 'ড্যাশবোর্ড',
    products: 'পণ্য',
    inventory: 'ইনভেন্টরি',
    sales: 'বিক্রয় / POS',
    reports: 'রিপোর্ট',
    suppliers: 'সরবরাহকারী',
    branches: 'শাখা',
    activity: 'কার্যক্রম',
    settings: 'সেটিংস',
    aiChat: 'এআই সহায়ক',
    logout: 'লগআউট',
    login: 'লগইন',
    register: 'নিবন্ধন',
    welcome: 'স্বাগতম',
    totalProducts: 'মোট পণ্য',
    salesToday: 'আজকের বিক্রয়',
    lowStock: 'কম স্টক',
    monthlyRevenue: 'মাসিক আয়',
    addProduct: 'পণ্য যোগ করুন',
    search: 'অনুসন্ধান...',
    save: 'সংরক্ষণ',
    cancel: 'বাতিল',
    darkMode: 'ডার্ক মোড',
    lightMode: 'লাইট মোড',
    language: 'ভাষা',
  }
}

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('veltory_lang') || 'en')

  const t = (key) => translations[lang]?.[key] || key

  const toggleLang = () => {
    const next = lang === 'en' ? 'bn' : 'en'
    setLang(next)
    localStorage.setItem('veltory_lang', next)
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  )
}

export const useLanguage = () => useContext(LanguageContext)
