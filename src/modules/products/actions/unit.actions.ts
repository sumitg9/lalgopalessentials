"use server";

import { UnitService } from "../services/unit.service";
import { UnitFormValues } from "../validations/product.schema";

export async function listUnitsAction(storeId: string) {
  return await UnitService.listUnits(storeId);
}

export async function createUnitAction(storeId: string, input: UnitFormValues) {
  return await UnitService.createUnit(storeId, input);
}

export async function updateUnitAction(id: string, input: UnitFormValues) {
  return await UnitService.updateUnit(id, input);
}

export async function deleteUnitAction(id: string) {
  return await UnitService.deleteUnit(id);
}
