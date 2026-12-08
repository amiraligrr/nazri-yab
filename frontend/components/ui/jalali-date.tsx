"use client";

import { useEffect, useState } from "react";
import { JALALI_MONTHS, clampJalaliDay, daysInJalaliMonth, isoToJalali, jalaliToIso, todayJalali } from "@/lib/jalali";

export function JalaliDateInput({
  value,
  onChange,
  minYear,
  maxYear,
  id,
}: {
  value: string;
  onChange: (iso: string) => void;
  minYear?: number;
  maxYear?: number;
  id?: string;
}) {
  const parsed = isoToJalali(value) ?? todayJalali();
  const [jy, setJy] = useState(parsed.jy);
  const [jm, setJm] = useState(parsed.jm);
  const [jd, setJd] = useState(parsed.jd);

  useEffect(() => {
    const next = isoToJalali(value);
    if (next) {
      setJy(next.jy);
      setJm(next.jm);
      setJd(next.jd);
    }
  }, [value]);

  function emit(year: number, month: number, day: number) {
    const safeDay = clampJalaliDay(year, month, day);
    setJy(year);
    setJm(month);
    setJd(safeDay);
    onChange(jalaliToIso(year, month, safeDay));
  }

  const startYear = minYear ?? new Date().getFullYear() - 621 - 1;
  const endYear = maxYear ?? startYear + 4;
  const years = Array.from({ length: Math.max(1, endYear - startYear + 1) }, (_, index) => startYear + index);
  const days = Array.from({ length: daysInJalaliMonth(jy, jm) }, (_, index) => index + 1);

  return (
    <div className="grid grid-cols-[1.2fr_1fr_0.8fr] gap-2" id={id}>
      <select
        aria-label="روز"
        className="input-base h-12"
        value={jd}
        onChange={(event) => emit(jy, jm, Number(event.target.value))}
      >
        {days.map((day) => (
          <option key={day} value={day}>
            {day}
          </option>
        ))}
      </select>
      <select
        aria-label="ماه"
        className="input-base h-12"
        value={jm}
        onChange={(event) => emit(jy, Number(event.target.value), jd)}
      >
        {JALALI_MONTHS.map((month, index) => (
          <option key={month} value={index + 1}>
            {month}
          </option>
        ))}
      </select>
      <select
        aria-label="سال"
        className="input-base h-12"
        value={jy}
        onChange={(event) => emit(Number(event.target.value), jm, jd)}
      >
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </div>
  );
}
