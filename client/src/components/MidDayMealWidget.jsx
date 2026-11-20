import React, { useState } from 'react';
import { Utensils, Wheat, Droplet, Carrot, IndianRupee, Printer, CheckCircle, ChefHat } from 'lucide-react';
import { translations } from '../locales/i18n';

export function MidDayMealWidget({
  presentCount,
  classSection,
  date,
  isUpperPrimary = false,
  lang
}) {
  const t = translations[lang];
  const [cookAcknowledged, setCookAcknowledged] = useState(false);

  // Government MDM Norms:
  // Primary (Classes 1-5): 100g grain, 20g pulses, 50g veggies, 5g oil, ₹5.45 cooking cost
  // Upper Primary (Classes 6-8): 150g grain, 30g pulses, 75g veggies, 7.5g oil, ₹8.17 cooking cost
  const grainPerChild = isUpperPrimary ? 150 : 100; // grams
  const pulsePerChild = isUpperPrimary ? 30 : 20;   // grams
  const vegPerChild = isUpperPrimary ? 75 : 50;     // grams
  const oilPerChild = isUpperPrimary ? 7.5 : 5;     // grams
  const costPerChild = isUpperPrimary ? 8.17 : 5.45; // INR

  const totalGrainKg = +((presentCount * grainPerChild) / 1000).toFixed(2);
  const totalPulseKg = +((presentCount * pulsePerChild) / 1000).toFixed(2);
  const totalVegKg = +((presentCount * vegPerChild) / 1000).toFixed(2);
  const totalOilLiters = +((presentCount * oilPerChild) / 1000).toFixed(2);
  const totalCost = +(presentCount * costPerChild).toFixed(2);

  const handlePrintMDMToken = () => {
    window.print();
  };

  return (
    <div className="bg-amber-50/70 border border-amber-200/90 rounded-2xl p-5 mb-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-amber-200">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-amber-500 text-white shadow-xs">
            <Utensils className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-amber-950 text-base flex items-center gap-2">
              <span>{t.mdmTitle}</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                Auto-Calculated
              </span>
            </h3>
            <p className="text-xs text-amber-800">
              {t.mdmDescription}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <span className="text-xs font-semibold text-amber-900 bg-amber-100 px-3 py-1 rounded-lg border border-amber-300">
            Beneficiaries Today: <span className="text-sm font-black text-amber-950">{presentCount}</span> Children
          </span>
          <button
            onClick={handlePrintMDMToken}
            className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition-colors flex items-center space-x-1 shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Kitchen Slip</span>
          </button>
        </div>
      </div>

      {/* 5 Ration Pillars */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-4">

        {/* Grains */}
        <div className="bg-white rounded-xl p-3 border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between text-amber-800 mb-1">
            <span className="text-xs font-semibold">{t.riceWheat}</span>
            <Wheat className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            {totalGrainKg} <span className="text-xs font-semibold text-slate-500">kg</span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {grainPerChild}g / student
          </span>
        </div>

        {/* Pulses / Dal */}
        <div className="bg-white rounded-xl p-3 border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between text-amber-800 mb-1">
            <span className="text-xs font-semibold">{t.pulses}</span>
            <span className="text-xs">🥣</span>
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            {totalPulseKg} <span className="text-xs font-semibold text-slate-500">kg</span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {pulsePerChild}g / student
          </span>
        </div>

        {/* Edible Oil */}
        <div className="bg-white rounded-xl p-3 border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between text-amber-800 mb-1">
            <span className="text-xs font-semibold">{t.edibleOil}</span>
            <Droplet className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            {totalOilLiters} <span className="text-xs font-semibold text-slate-500">L</span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {oilPerChild}g / student
          </span>
        </div>

        {/* Vegetables */}
        <div className="bg-white rounded-xl p-3 border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between text-amber-800 mb-1">
            <span className="text-xs font-semibold">{t.vegetables}</span>
            <Carrot className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            {totalVegKg} <span className="text-xs font-semibold text-slate-500">kg</span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {vegPerChild}g / student
          </span>
        </div>

        {/* Cooking Cost */}
        <div className="bg-white rounded-xl p-3 border border-amber-200 shadow-2xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-amber-800 mb-1">
            <span className="text-xs font-semibold">{t.cookingCost}</span>
            <IndianRupee className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-xl font-extrabold text-amber-900">
            ₹{totalCost}
          </div>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            ₹{costPerChild} / student
          </span>
        </div>

      </div>

      {/* Cook Handover Acknowledgment */}
      <div className="mt-4 pt-3 border-t border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <label className="flex items-center space-x-2 cursor-pointer font-medium text-amber-900">
          <input
            type="checkbox"
            checked={cookAcknowledged}
            onChange={(e) => setCookAcknowledged(e.target.checked)}
            className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
          />
          <span className="flex items-center gap-1.5">
            <ChefHat className="w-4 h-4 text-amber-700" />
            <span>Ration handed over to Cook-cum-Helper (श्रीमती रोशनी बाई)</span>
          </span>
        </label>

        <span className="text-amber-700 font-medium italic">
          {t.perChildRate}
        </span>
      </div>
    </div>
  );
}
