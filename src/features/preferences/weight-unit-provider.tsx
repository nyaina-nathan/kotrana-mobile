import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { WeightUnit } from "@/lib/api";

const WEIGHT_UNIT_STORAGE_KEY = "kotrana.weight-unit";

type WeightUnitContextValue = {
  weightUnit: WeightUnit;
  setWeightUnit: (unit: WeightUnit) => void;
};

const WeightUnitContext = createContext<WeightUnitContextValue | null>(null);

function isWeightUnit(value: string | null): value is WeightUnit {
  return value === "kg" || value === "lbs";
}

export function WeightUnitProvider({ children }: { children: ReactNode }) {
  const [weightUnit, setWeightUnitState] = useState<WeightUnit>("kg");

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(WEIGHT_UNIT_STORAGE_KEY)
      .catch(() => null)
      .then((stored) => {
        if (active && isWeightUnit(stored)) {
          setWeightUnitState(stored);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const setWeightUnit = useCallback((unit: WeightUnit) => {
    setWeightUnitState(unit);
    AsyncStorage.setItem(WEIGHT_UNIT_STORAGE_KEY, unit).catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({ weightUnit, setWeightUnit }),
    [weightUnit, setWeightUnit],
  );

  return (
    <WeightUnitContext.Provider value={value}>
      {children}
    </WeightUnitContext.Provider>
  );
}

export function useWeightUnit(): WeightUnitContextValue {
  const value = useContext(WeightUnitContext);
  if (!value) {
    throw new Error("useWeightUnit must be used inside WeightUnitProvider");
  }
  return value;
}
