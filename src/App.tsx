/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Scale, 
  Thermometer, 
  Maximize, 
  Box, 
  Weight, 
  Clock, 
  Zap, 
  HardDrive, 
  Gauge, 
  Droplet, 
  Search, 
  ArrowRightLeft,
  Menu,
  X,
  Sparkles,
  History,
  ChevronRight,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CONVERSION_DATA } from './constants';
import { Unit, UnitCategory, CategoryData } from './types';
import { GoogleGenAI } from "@google/genai";

const CATEGORY_ICONS: Record<UnitCategory, React.ReactNode> = {
  'Length': <Maximize className="w-5 h-5" />,
  'Temperature': <Thermometer className="w-5 h-5" />,
  'Area': <Maximize className="w-5 h-5 rotate-45" />,
  'Volume': <Box className="w-5 h-5" />,
  'Weight': <Weight className="w-5 h-5" />,
  'Time': <Clock className="w-5 h-5" />,
  'Speed': <Gauge className="w-5 h-5" />,
  'Digital Storage': <HardDrive className="w-5 h-5" />,
  'Energy': <Zap className="w-5 h-5" />,
  'Pressure': <Scale className="w-5 h-5" />,
  'Fuel Economy': <Droplet className="w-5 h-5" />,
};

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryData>(CONVERSION_DATA[0]);
  const [fromValue, setFromValue] = useState<string>('1');
  const [fromUnit, setFromUnit] = useState<Unit>(CONVERSION_DATA[0].units[0]);
  const [toUnit, setToUnit] = useState<Unit>(CONVERSION_DATA[0].units[1]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [smartQuery, setSmartQuery] = useState('');
  const [isSmartLoading, setIsSmartLoading] = useState(false);
  const [smartResult, setSmartResult] = useState<string | null>(null);
  const [history, setHistory] = useState<{from: string, to: string, category: string}[]>([]);
  const [activeModal, setActiveModal] = useState<'about' | 'policy' | null>(null);

  // Update units when category changes
  useEffect(() => {
    setFromUnit(selectedCategory.units[0]);
    setToUnit(selectedCategory.units[1] || selectedCategory.units[0]);
  }, [selectedCategory]);

  const convert = (value: number, from: Unit, to: Unit, category: UnitCategory): number => {
    if (category === 'Temperature') {
      let baseValue: number;
      if (from.name === 'Celsius') baseValue = value;
      else if (from.name === 'Fahrenheit') baseValue = (value - 32) * (5/9);
      else if (from.name === 'Kelvin') baseValue = value - 273.15;
      else baseValue = value;

      if (to.name === 'Celsius') return baseValue;
      if (to.name === 'Fahrenheit') return (baseValue * 9/5) + 32;
      if (to.name === 'Kelvin') return baseValue + 273.15;
      return baseValue;
    }

    if (category === 'Fuel Economy') {
      if (from.name === 'Liters per 100km' && to.name === 'Liters per 100km') return value;
      
      let kmL: number;
      if (from.name === 'Liters per 100km') kmL = 100 / value;
      else kmL = value * from.factor;

      if (to.name === 'Liters per 100km') return 100 / kmL;
      return kmL / to.factor;
    }

    const baseValue = value * from.factor;
    return baseValue / to.factor;
  };

  const result = useMemo(() => {
    const val = parseFloat(fromValue);
    if (isNaN(val)) return '0';
    const converted = convert(val, fromUnit, toUnit, selectedCategory.category);
    return converted.toLocaleString(undefined, { maximumFractionDigits: 6 });
  }, [fromValue, fromUnit, toUnit, selectedCategory]);

  const handleSmartSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smartQuery.trim()) return;

    setIsSmartLoading(true);
    setSmartResult(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Convert this unit query and return ONLY the numerical result and the unit symbol. Query: "${smartQuery}". Example output: "5.2 km"`,
        config: {
          systemInstruction: "You are a precise unit conversion assistant. Provide only the final answer without explanation."
        }
      });

      setSmartResult(response.text || "Could not parse query.");
      if (response.text) {
        setHistory(prev => [{ from: smartQuery, to: response.text!, category: 'Smart' }, ...prev].slice(0, 5));
      }
    } catch (error) {
      console.error("Smart search error:", error);
      setSmartResult("Error processing request.");
    } finally {
      setIsSmartLoading(false);
    }
  };

  const swapUnits = () => {
    const temp = fromUnit;
    setFromUnit(toUnit);
    setToUnit(temp);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] font-sans text-[#1A1A1A]">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2">
              <div className="bg-indigo-600 p-1.5 rounded-lg">
                <ArrowRightLeft className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold tracking-tight">Smart Converter</h1>
            </div>
          </div>
          
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-500">
            <button onClick={() => setActiveModal(null)} className="hover:text-indigo-600 transition-colors">Home</button>
            <button onClick={() => setActiveModal('about')} className="hover:text-indigo-600 transition-colors">About</button>
            <button onClick={() => setActiveModal('policy')} className="hover:text-indigo-600 transition-colors">Policy</button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col lg:flex-row gap-8">
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gray-50">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">Categories</h2>
            </div>
            <nav className="p-2">
              {CONVERSION_DATA.map((cat) => (
                <button
                  key={cat.category}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setActiveModal(null);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    selectedCategory.category === cat.category && !activeModal
                      ? 'bg-indigo-50 text-indigo-600' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {CATEGORY_ICONS[cat.category]}
                  {cat.category}
                </button>
              ))}
            </nav>
          </div>

          <div className="mt-6 bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-4 text-gray-400">
              <History className="w-4 h-4" />
              <h2 className="text-xs font-bold uppercase tracking-wider">Recent</h2>
            </div>
            <div className="space-y-3">
              {history.length > 0 ? history.map((item, i) => (
                <div key={i} className="text-xs border-b border-gray-50 pb-2 last:border-0">
                  <div className="text-gray-400 mb-1">{item.category}</div>
                  <div className="font-medium">{item.from} → {item.to}</div>
                </div>
              )) : (
                <p className="text-xs text-gray-400 italic">No recent conversions</p>
              )}
            </div>
          </div>
        </aside>

        <AnimatePresence>
          {isSidebarOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSidebarOpen(false)}
                className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60] lg:hidden"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed inset-y-0 left-0 w-72 bg-white z-[70] lg:hidden shadow-2xl"
              >
                <div className="p-4 flex items-center justify-between border-b border-gray-100">
                  <h2 className="font-bold">Categories</h2>
                  <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="p-4 space-y-1 overflow-y-auto max-h-[calc(100vh-64px)]">
                  {CONVERSION_DATA.map((cat) => (
                    <button
                      key={cat.category}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setActiveModal(null);
                        setIsSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                        selectedCategory.category === cat.category && !activeModal
                          ? 'bg-indigo-50 text-indigo-600' 
                          : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {CATEGORY_ICONS[cat.category]}
                      {cat.category}
                    </button>
                  ))}
                </nav>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <main className="flex-1 space-y-8">
          <AnimatePresence mode="wait">
            {activeModal === 'about' ? (
              <motion.section 
                key="about"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-white rounded-3xl shadow-sm border border-gray-200 p-8 md:p-12"
              >
                <div className="max-w-3xl">
                  <h2 className="text-3xl font-bold mb-6">About Smart Converter</h2>
                  <p className="text-gray-600 text-lg leading-relaxed mb-8">
                    Smart Converter is a comprehensive online resource for unit conversions. Our mission is to provide a fast, accurate, and user-friendly tool for anyone needing to convert between different systems of measurement.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
                    <div className="space-y-4">
                      <h3 className="font-bold text-indigo-600">Our Vision</h3>
                      <p className="text-gray-500 text-sm">To be the most trusted and intuitive unit conversion platform on the web, leveraging AI to simplify complex calculations.</p>
                    </div>
                    <div className="space-y-4">
                      <h3 className="font-bold text-indigo-600">Precision First</h3>
                      <p className="text-gray-500 text-sm">We use high-precision conversion factors and specialized formulas for temperature and fuel economy to ensure scientific accuracy.</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setActiveModal(null)}
                    className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                  >
                    Back to Converter
                  </button>
                </div>
              </motion.section>
            ) : activeModal === 'policy' ? (
              <motion.section 
                key="policy"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-white rounded-3xl shadow-sm border border-gray-200 p-8 md:p-12"
              >
                <div className="max-w-3xl">
                  <h2 className="text-3xl font-bold mb-6">Privacy Policy</h2>
                  <div className="space-y-8 text-gray-600">
                    <section>
                      <h3 className="text-xl font-bold text-gray-900 mb-3">1. Data Collection</h3>
                      <p>Smart Converter does not collect any personally identifiable information (PII). We do not require account creation or registration to use our services.</p>
                    </section>
                    <section>
                      <h3 className="text-xl font-bold text-gray-900 mb-3">2. Usage of AI</h3>
                      <p>Our "Smart Search" feature uses Google's Gemini AI to process natural language queries. The queries you type are sent to the AI model to provide you with accurate conversion results. No personal data is attached to these queries.</p>
                    </section>
                    <section>
                      <h3 className="text-xl font-bold text-gray-900 mb-3">3. Local Storage</h3>
                      <p>We may use your browser's local storage to save your recent conversion history for your convenience. This data remains on your device and is not transmitted to our servers.</p>
                    </section>
                    <section>
                      <h3 className="text-xl font-bold text-gray-900 mb-3">4. Accuracy Disclaimer</h3>
                      <p>While we strive for 100% accuracy, Smart Converter is provided "as is". We are not responsible for any errors or damages resulting from the use of our conversion tools.</p>
                    </section>
                  </div>
                  <button 
                    onClick={() => setActiveModal(null)}
                    className="mt-12 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                  >
                    I Understand
                  </button>
                </div>
              </motion.section>
            ) : (
              <motion.div 
                key="main"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-8"
              >
                {/* Smart Search */}
                <section className="bg-indigo-600 rounded-3xl p-6 md:p-8 text-white shadow-xl shadow-indigo-200 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <Sparkles className="w-32 h-32" />
                  </div>
                  <div className="relative z-10">
                    <h2 className="text-2xl font-bold mb-2">Smart Conversion</h2>
                    <p className="text-indigo-100 mb-6 text-sm md:text-base">Type naturally, like "500 grams to ounces" or "32 f to c"</p>
                    <form onSubmit={handleSmartSearch} className="relative">
                      <input 
                        type="text" 
                        value={smartQuery}
                        onChange={(e) => setSmartQuery(e.target.value)}
                        placeholder="Ask anything..."
                        className="w-full bg-white/10 border border-white/20 rounded-2xl py-4 px-6 pr-14 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 transition-all backdrop-blur-md"
                      />
                      <button 
                        type="submit"
                        disabled={isSmartLoading}
                        className="absolute right-2 top-2 bottom-2 px-4 bg-white text-indigo-600 rounded-xl font-bold hover:bg-indigo-50 transition-colors disabled:opacity-50"
                      >
                        {isSmartLoading ? <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" /> : <ChevronRight className="w-5 h-5" />}
                      </button>
                    </form>
                    <AnimatePresence>
                      {smartResult && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-4 p-4 bg-white/10 rounded-2xl border border-white/20 flex items-center gap-3"
                        >
                          <div className="bg-white/20 p-2 rounded-lg">
                            <ArrowRightLeft className="w-4 h-4" />
                          </div>
                          <span className="font-mono text-lg">{smartResult}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </section>

                {/* Manual Converter */}
                <section className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6 md:p-10">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                      <div className="bg-gray-100 p-2 rounded-xl text-gray-600">
                        {CATEGORY_ICONS[selectedCategory.category]}
                      </div>
                      <h2 className="text-xl font-bold">{selectedCategory.category} Converter</h2>
                    </div>
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest bg-gray-50 px-3 py-1 rounded-full">
                      Manual Mode
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-6 items-center">
                    <div className="space-y-4">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">From</label>
                      <div className="relative">
                        <input 
                          type="number" 
                          value={fromValue}
                          onChange={(e) => setFromValue(e.target.value)}
                          className="w-full text-3xl font-bold p-6 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all"
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
                          {fromUnit.symbol}
                        </div>
                      </div>
                      <select 
                        value={fromUnit.name}
                        onChange={(e) => setFromUnit(selectedCategory.units.find(u => u.name === e.target.value)!)}
                        className="w-full p-4 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 appearance-none cursor-pointer hover:border-indigo-200 transition-colors"
                      >
                        {selectedCategory.units.map(u => (
                          <option key={u.name} value={u.name}>{u.name} ({u.symbol})</option>
                        ))}
                      </select>
                    </div>

                    <button 
                      onClick={swapUnits}
                      className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl hover:bg-indigo-100 transition-all hover:scale-110 active:scale-95 group"
                    >
                      <ArrowRightLeft className="w-6 h-6 group-hover:rotate-180 transition-transform duration-500" />
                    </button>

                    <div className="space-y-4">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">To</label>
                      <div className="relative">
                        <div className="w-full text-3xl font-bold p-6 bg-indigo-50/30 border border-indigo-100 rounded-2xl text-indigo-600 overflow-x-auto whitespace-nowrap">
                          {result}
                        </div>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-indigo-400 font-medium">
                          {toUnit.symbol}
                        </div>
                      </div>
                      <select 
                        value={toUnit.name}
                        onChange={(e) => setToUnit(selectedCategory.units.find(u => u.name === e.target.value)!)}
                        className="w-full p-4 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 appearance-none cursor-pointer hover:border-indigo-200 transition-colors"
                      >
                        {selectedCategory.units.map(u => (
                          <option key={u.name} value={u.name}>{u.name} ({u.symbol})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-10 p-6 bg-gray-50 rounded-2xl border border-gray-100 flex items-start gap-4">
                    <div className="bg-white p-2 rounded-lg shadow-sm">
                      <Info className="w-5 h-5 text-indigo-500" />
                    </div>
                    <div className="text-sm text-gray-600 leading-relaxed">
                      <p className="font-bold text-gray-900 mb-1">Conversion Formula</p>
                      {selectedCategory.category === 'Temperature' ? (
                        <p>Temperature conversions use specific formulas for Celsius, Fahrenheit, and Kelvin to ensure thermodynamic accuracy.</p>
                      ) : selectedCategory.category === 'Fuel Economy' ? (
                        <p>Fuel economy conversions handle both direct (km/L to MPG) and inverse (L/100km) relationships.</p>
                      ) : (
                        <p>1 {fromUnit.name} is equal to {(fromUnit.factor / toUnit.factor).toLocaleString(undefined, { maximumFractionDigits: 10 })} {toUnit.name}.</p>
                      )}
                    </div>
                  </div>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { title: 'Precise', desc: 'Up to 6 decimal places for scientific accuracy.', icon: <Scale className="w-5 h-5" /> },
                    { title: 'Fast', desc: 'Instant results as you type, no page reloads.', icon: <Zap className="w-5 h-5" /> },
                    { title: 'Smart', desc: 'AI-powered natural language processing.', icon: <Sparkles className="w-5 h-5" /> },
                  ].map((feature, i) => (
                    <div key={i} className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                      <div className="bg-indigo-50 text-indigo-600 w-10 h-10 rounded-xl flex items-center justify-center mb-4">
                        {feature.icon}
                      </div>
                      <h3 className="font-bold mb-2">{feature.title}</h3>
                      <p className="text-sm text-gray-500 leading-relaxed">{feature.desc}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      <footer className="bg-white border-t border-gray-200 mt-12 py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-600 p-1 rounded-lg">
                <ArrowRightLeft className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold">Smart Converter</span>
            </div>
            <div className="flex gap-8 text-sm font-medium text-gray-500">
              <button onClick={() => setActiveModal('policy')} className="hover:text-indigo-600 transition-colors">Privacy Policy</button>
              <button onClick={() => setActiveModal('about')} className="hover:text-indigo-600 transition-colors">About Us</button>
              <a href="#" className="hover:text-indigo-600 transition-colors">API</a>
            </div>
            <p className="text-sm text-gray-400">© 2026 Smart Converter. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
