"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, check, str, UserError, type ActionResult } from "@/lib/admin/action";

export async function setCustomerStatus(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db, user }) => {
    const id = z.uuid().parse(fd.get("id"));
    const status = z.enum(["active", "suspended"]).parse(fd.get("status"));
    if (id === user.id) throw new UserError("You can't suspend your own account.");
    // Staff accounts are managed by the owner through the provisioning script, not here.
    const { data: role } = await db.from("user_roles").select("role").eq("user_id", id).maybeSingle();
    if (role) throw new UserError("This is a staff account. Change staff access with the provisioning script.");
    // The guard_profile_status trigger also checks that the caller is an admin.
    check(await db.from("profiles").update({ status }).eq("id", id));
    revalidatePath("/admin/customers");
    return { ok: true, message: status === "suspended" ? "Customer suspended." : "Customer reactivated." };
  });
}

export async function resolveEnquiry(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("staff", async ({ db }) => {
    const status = str(fd, "status") === "new" ? "new" : "resolved";
    check(await db.from("contact_enquiries").update({ status }).eq("id", z.uuid().parse(fd.get("id"))));
    revalidatePath("/admin/customers");
  });
}
