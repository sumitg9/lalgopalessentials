"use client";

import * as React from "react";
import { UnitManager, UnitItem } from "@/modules/products/components/UnitManager";
import {
  listUnitsAction,
  createUnitAction,
  updateUnitAction,
  deleteUnitAction,
} from "@/modules/products/actions/unit.actions";

export default function UnitsPage() {
  const [units, setUnits] = React.useState<UnitItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const storeId = "store_delhi_01";

  const fetchUnits = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await listUnitsAction(storeId);
      setUnits(list as unknown as UnitItem[]);
    } catch (_err) {
      setUnits([]);
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  React.useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  const handleSaveUnit = async (data: { id?: string; name: string; shortName: string; decimalAllowed: boolean; isActive: boolean }) => {
    if (data.id) {
      await updateUnitAction(data.id, data as any);
    } else {
      await createUnitAction(storeId, data as any);
    }
    fetchUnits();
  };

  const handleDeleteUnit = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete unit "${name}"?`)) {
      await deleteUnitAction(id);
      fetchUnits();
    }
  };

  return (
    <UnitManager
      units={units}
      isLoading={isLoading}
      onSaveUnit={handleSaveUnit}
      onDeleteUnit={handleDeleteUnit}
    />
  );
}
