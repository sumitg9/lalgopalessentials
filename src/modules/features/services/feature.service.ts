import { prisma } from "@/lib/prisma";
import { resolveStoreId, resolveUserId } from "@/lib/store-resolver";
import { AuditService } from "@/services/audit.service";
import { FEATURE_CATALOG, FeatureDefinition, FeatureKey } from "../config/feature-catalog";
import { UserSession } from "@/types";
import { userHasPermission } from "@/lib/auth-guards";

export class FeatureDisabledError extends Error {
  public featureKey: string;
  public reason?: string;

  constructor(featureKey: string, reason?: string) {
    const msg = reason || `Feature "${featureKey}" is currently disabled for this store.`;
    super(msg);
    this.name = "FeatureDisabledError";
    this.featureKey = featureKey;
    this.reason = reason;
  }
}

export interface EffectiveFeatureState {
  key: string;
  definition: FeatureDefinition;
  isEnabled: boolean;
  isStoreOverridden: boolean;
  isBlockedByDependency: boolean;
  blockingDependencies: string[];
  config?: Record<string, any>;
}

export class FeatureService {
  /**
   * Evaluates if a feature is effectively enabled for a store, checking:
   * 1. System default catalog
   * 2. Store database override in `prisma.feature`
   * 3. Recursive dependency graph resolution (all dependencies must be active).
   */
  static async isFeatureEnabled(storeId: string, featureKey: string): Promise<boolean> {
    const state = await this.getEffectiveFeatureState(storeId, featureKey);
    return state.isEnabled;
  }

  /**
   * Service-level guard: Asserts that a feature is enabled.
   * Throws `FeatureDisabledError` if disabled.
   */
  static async assertFeatureEnabled(storeId: string, featureKey: string): Promise<void> {
    const state = await this.getEffectiveFeatureState(storeId, featureKey);
    if (!state.isEnabled) {
      if (state.isBlockedByDependency) {
        const depNames = state.blockingDependencies
          .map((d) => FEATURE_CATALOG[d]?.name || d)
          .join(", ");
        throw new FeatureDisabledError(
          featureKey,
          `Cannot use "${state.definition.name}". It requires the following prerequisite feature(s) to be enabled: ${depNames}.`
        );
      }
      throw new FeatureDisabledError(
        featureKey,
        `"${state.definition.name}" is currently deactivated in Store Settings.`
      );
    }
  }

  /**
   * Retrieves effective state of a single feature for a store.
   */
  static async getEffectiveFeatureState(
    storeId: string,
    featureKey: string
  ): Promise<EffectiveFeatureState> {
    const actualStoreId = await resolveStoreId(storeId);
    const def = FEATURE_CATALOG[featureKey];

    if (!def) {
      // Fallback for unlisted custom flags
      return {
        key: featureKey,
        definition: {
          key: featureKey,
          name: featureKey,
          description: "Uncatalogued feature flag",
          category: "Administration & System",
          defaultEnabled: true,
          tier: "STARTER",
          dependencies: [],
          permissions: [],
        },
        isEnabled: true,
        isStoreOverridden: false,
        isBlockedByDependency: false,
        blockingDependencies: [],
      };
    }

    // 1. Fetch store overrides from DB
    const dbFeatures = await prisma.feature.findMany({
      where: { storeId: actualStoreId },
    });

    const dbMap = new Map<string, { enabled: boolean; config?: string | null }>();
    dbFeatures.forEach((f) => dbMap.set(f.key, { enabled: f.enabled, config: f.config }));

    // Helper to evaluate direct state
    const isDirectlyEnabled = (key: string): boolean => {
      if (dbMap.has(key)) {
        return dbMap.get(key)!.enabled;
      }
      return FEATURE_CATALOG[key]?.defaultEnabled ?? true;
    };

    const isDirect = isDirectlyEnabled(featureKey);
    let parsedConfig = def.defaultConfig;
    const storeRecord = dbMap.get(featureKey);
    if (storeRecord?.config) {
      try {
        parsedConfig = JSON.parse(storeRecord.config);
      } catch (_err) {
        // Keep default
      }
    }

    // 2. Evaluate dependencies recursively
    const blockingDeps: string[] = [];
    const checkDeps = (dependencies: string[]) => {
      for (const depKey of dependencies) {
        if (!isDirectlyEnabled(depKey)) {
          blockingDeps.push(depKey);
        }
        const parentDef = FEATURE_CATALOG[depKey];
        if (parentDef && parentDef.dependencies.length > 0) {
          checkDeps(parentDef.dependencies);
        }
      }
    };

    checkDeps(def.dependencies);
    const uniqueBlockingDeps = Array.from(new Set(blockingDeps));
    const isBlocked = uniqueBlockingDeps.length > 0;
    const isEnabled = isDirect && !isBlocked;

    return {
      key: featureKey,
      definition: def,
      isEnabled,
      isStoreOverridden: dbMap.has(featureKey),
      isBlockedByDependency: isBlocked,
      blockingDependencies: uniqueBlockingDeps,
      config: parsedConfig,
    };
  }

  /**
   * Retrieves all catalog features with their effective states for a store.
   */
  static async getAllEffectiveFeatures(storeId: string): Promise<EffectiveFeatureState[]> {
    const actualStoreId = await resolveStoreId(storeId);

    const dbFeatures = await prisma.feature.findMany({
      where: { storeId: actualStoreId },
    });

    const dbMap = new Map<string, { enabled: boolean; config?: string | null }>();
    dbFeatures.forEach((f) => dbMap.set(f.key, { enabled: f.enabled, config: f.config }));

    const isDirectlyEnabled = (key: string): boolean => {
      if (dbMap.has(key)) {
        return dbMap.get(key)!.enabled;
      }
      return FEATURE_CATALOG[key]?.defaultEnabled ?? true;
    };

    return Object.values(FEATURE_CATALOG).map((def) => {
      const isDirect = isDirectlyEnabled(def.key);

      const blockingDeps: string[] = [];
      const checkDeps = (dependencies: string[]) => {
        for (const depKey of dependencies) {
          if (!isDirectlyEnabled(depKey)) {
            blockingDeps.push(depKey);
          }
          const parentDef = FEATURE_CATALOG[depKey];
          if (parentDef && parentDef.dependencies.length > 0) {
            checkDeps(parentDef.dependencies);
          }
        }
      };

      checkDeps(def.dependencies);
      const uniqueBlockingDeps = Array.from(new Set(blockingDeps));
      const isBlocked = uniqueBlockingDeps.length > 0;
      const isEnabled = isDirect && !isBlocked;

      let parsedConfig = def.defaultConfig;
      const storeRecord = dbMap.get(def.key);
      if (storeRecord?.config) {
        try {
          parsedConfig = JSON.parse(storeRecord.config);
        } catch (_err) {
          // Keep default
        }
      }

      return {
        key: def.key,
        definition: def,
        isEnabled,
        isStoreOverridden: dbMap.has(def.key),
        isBlockedByDependency: isBlocked,
        blockingDependencies: uniqueBlockingDeps,
        config: parsedConfig,
      };
    });
  }

  /**
   * Sets or overrides a feature's state for a store in the database.
   */
  static async setFeatureState(
    storeId: string,
    userId: string,
    featureKey: string,
    enabled: boolean,
    config?: Record<string, any>
  ): Promise<EffectiveFeatureState> {
    const actualStoreId = await resolveStoreId(storeId);
    const actualUserId = await resolveUserId(userId);
    const def = FEATURE_CATALOG[featureKey] || { name: featureKey, description: "" };

    const configStr = config ? JSON.stringify(config) : null;

    // Check previous value for audit logging
    const existing = await prisma.feature.findUnique({
      where: {
        storeId_key: {
          storeId: actualStoreId,
          key: featureKey,
        },
      },
    });

    const updated = await prisma.feature.upsert({
      where: {
        storeId_key: {
          storeId: actualStoreId,
          key: featureKey,
        },
      },
      create: {
        storeId: actualStoreId,
        key: featureKey,
        name: def.name,
        description: def.description,
        enabled,
        config: configStr,
      },
      update: {
        enabled,
        ...(config ? { config: configStr } : {}),
      },
    });

    // Record Security Audit Log
    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId: actualUserId,
      action: "FEATURE_TOGGLE",
      entity: "Feature",
      entityId: updated.id,
      oldValues: { key: featureKey, enabled: existing?.enabled ?? FEATURE_CATALOG[featureKey]?.defaultEnabled ?? true },
      newValues: { key: featureKey, enabled, config },
    });

    return await this.getEffectiveFeatureState(actualStoreId, featureKey);
  }

  /**
   * Toggles a feature state.
   */
  static async toggleFeature(
    storeId: string,
    userId: string,
    featureKey: string
  ): Promise<EffectiveFeatureState> {
    const current = await this.getEffectiveFeatureState(storeId, featureKey);
    return await this.setFeatureState(storeId, userId, featureKey, !current.isEnabled);
  }

  /**
   * Resets all feature overrides back to system catalog defaults.
   */
  static async resetFeaturesToDefault(storeId: string, userId: string): Promise<void> {
    const actualStoreId = await resolveStoreId(storeId);
    const actualUserId = await resolveUserId(userId);

    await prisma.feature.deleteMany({
      where: { storeId: actualStoreId },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId: actualUserId,
      action: "FEATURE_RESET_DEFAULTS",
      entity: "Feature",
      entityId: actualStoreId,
      oldValues: { reset: false },
      newValues: { reset: true },
    });
  }

  /**
   * Multi-Layer Access Guard: Evaluates both Feature Activation and User RBAC permissions.
   */
  static async canUserAccessFeature(
    user: UserSession | null | undefined,
    featureKey: string,
    storeId?: string
  ): Promise<boolean> {
    const actualStoreId = storeId || user?.storeId || "store_delhi_01";
    const isEnabled = await this.isFeatureEnabled(actualStoreId, featureKey);
    if (!isEnabled) return false;

    // Check RBAC permissions if defined
    const def = FEATURE_CATALOG[featureKey];
    if (def && def.permissions.length > 0 && user) {
      const hasAnyPermission = def.permissions.some((p) => userHasPermission(user, p));
      if (!hasAnyPermission) return false;
    }

    return true;
  }
}
