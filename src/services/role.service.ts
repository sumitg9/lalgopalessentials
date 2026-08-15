import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-guards";
import { logSecurityEvent } from "./audit.service";

export interface CreateRoleInput {
  name: string;
  description?: string;
  permissionIds?: string[];
}

export class RoleService {
  /**
   * Lists all roles with their assigned permissions.
   */
  static async listRoles() {
    await requirePermission("roles.view");

    return await prisma.role.findMany({
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
        _count: {
          select: { userRoles: true },
        },
      },
      orderBy: { name: "asc" },
    });
  }

  /**
   * Creates a new RBAC role with permission mappings.
   */
  static async createRole(input: CreateRoleInput, actingUserId?: string) {
    await requirePermission("roles.create");

    const roleName = input.name.toUpperCase().trim().replace(/\s+/g, "_");
    const existing = await prisma.role.findUnique({ where: { name: roleName } });
    if (existing) {
      throw new Error(`Role [${roleName}] already exists`);
    }

    const role = await prisma.role.create({
      data: {
        name: roleName,
        description: input.description,
      },
    });

    if (input.permissionIds && input.permissionIds.length > 0) {
      await prisma.rolePermission.createMany({
        data: input.permissionIds.map((permissionId) => ({
          roleId: role.id,
          permissionId,
        })),
      });
    }

    await logSecurityEvent({
      userId: actingUserId,
      action: "ROLE_CREATE",
      entity: "Role",
      entityId: role.id,
      newValues: { name: role.name },
    });

    return role;
  }

  /**
   * Updates an existing role's name, description, and permissions.
   */
  static async updateRole(
    roleId: string,
    input: { description?: string; permissionIds?: string[] },
    actingUserId?: string
  ) {
    await requirePermission("roles.update");

    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) throw new Error("Role not found");

    const updatedRole = await prisma.role.update({
      where: { id: roleId },
      data: { description: input.description },
    });

    if (input.permissionIds) {
      // Replace existing permission mappings
      await prisma.rolePermission.deleteMany({ where: { roleId } });
      await prisma.rolePermission.createMany({
        data: input.permissionIds.map((permissionId) => ({
          roleId,
          permissionId,
        })),
      });
    }

    await logSecurityEvent({
      userId: actingUserId,
      action: "ROLE_UPDATE",
      entity: "Role",
      entityId: roleId,
    });

    return updatedRole;
  }

  /**
   * Deletes a custom role safely, preventing dangerous deletion of system-critical roles (SUPER_ADMIN).
   */
  static async deleteRole(roleId: string, actingUserId?: string) {
    await requirePermission("roles.delete");

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: { _count: { select: { userRoles: true } } },
    });

    if (!role) throw new Error("Role not found");

    if (role.name === "SUPER_ADMIN") {
      throw new Error("DANGEROUS: Super Admin system role cannot be deleted");
    }

    if (role._count.userRoles > 0) {
      throw new Error(`Cannot delete role [${role.name}] because it is currently assigned to ${role._count.userRoles} user(s)`);
    }

    await prisma.rolePermission.deleteMany({ where: { roleId } });
    await prisma.role.delete({ where: { id: roleId } });

    await logSecurityEvent({
      userId: actingUserId,
      action: "ROLE_DELETE",
      entity: "Role",
      entityId: roleId,
      oldValues: { name: role.name },
    });

    return true;
  }
}
