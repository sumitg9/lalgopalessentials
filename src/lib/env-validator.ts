export interface EnvironmentValidationResult {
  isValid: boolean;
  missingVariables: string[];
  warnings: string[];
  nodeEnv: string;
}

/**
 * Validates the runtime environment variables safely without printing secrets.
 */
export function validateEnvironment(): EnvironmentValidationResult {
  const requiredServerVars = [
    "DATABASE_URL",
    "NEXTAUTH_SECRET",
  ];

  const optionalRecommendedVars = [
    "NEXTAUTH_URL",
    "NEXT_PUBLIC_APP_NAME",
  ];

  const missingVariables: string[] = [];
  const warnings: string[] = [];

  for (const v of requiredServerVars) {
    if (!process.env[v] || process.env[v]?.trim() === "") {
      missingVariables.push(v);
    }
  }

  for (const v of optionalRecommendedVars) {
    if (!process.env[v] || process.env[v]?.trim() === "") {
      warnings.push(`Recommended variable "${v}" is not set.`);
    }
  }

  // Check if NEXTAUTH_SECRET is using default placeholder in production
  if (process.env.NODE_ENV === "production") {
    if (process.env.NEXTAUTH_SECRET?.includes("development") || process.env.NEXTAUTH_SECRET === "super-secret-development-key-change-in-production-123456") {
      warnings.push("NEXTAUTH_SECRET is set to the default development value. Ensure a strong 32+ character random secret is used in production.");
    }
  }

  return {
    isValid: missingVariables.length === 0,
    missingVariables,
    warnings,
    nodeEnv: process.env.NODE_ENV || "development",
  };
}
